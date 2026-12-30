# Design: Japanese folktale programs

**Spec change: needs owner approval.** Refs #197. The owner told us to proceed with the recommended defaults (see requirements.md, "Approval record"). Estimates and prices below are estimates, not quotes.

## Overview
A job takes one Aozora work ID and produces a manifest plus media in S3. Stages: fetch and index, translate, characters and art, speech, render. The Hono server starts a job and reads the manifest. It does not generate anything.

## Lambda: finding and decision
- Assumption (Q4): add generation Lambdas to the Amplify Gen 3 backend. **Result: does not hold.** `node_modules/@aws-amplifygen3/adapter-nodejs/README.md`, "Current limits": one application server per deployment, Node only, invocation timeout 3 to 900 s. `tech.md` and `infra/README.md` say Gen 3 has no standalone functions.
- Decision: define standalone Lambda(s) in `infra/folktale-generator.yml` (CloudFormation). The owner applies it, like `infra/s3-assets-bucket.yml`. Settings: timeout up to 1,800 s, memory up to 10,240 MB, ephemeral storage up to 10,240 MB. The Hono server invokes them with the AWS SDK (`InvokeCommand`, `InvocationType: Event`, async). A stage that would exceed 1,800 s is split into separate invocations (one per chapter chunk or per part). The new template, its IAM role and the Lambda are new AWS resources: owner approval is needed before the owner applies them.
- Why not `adapter-nodejs`: its 900 s limit is below the 1,800 s that rendering may need, and it is one shared server.
- IAM (least privilege): Bedrock `InvokeModel` for the chosen models, Polly `SynthesizeSpeech`, S3 `PutObject` and `GetObject` on `programs/folktales/*` only, CloudWatch Logs. No database access: the Lambda does not write to PostgreSQL (see Decisions, "Postgres write path").
- Open: the exact S3 and Bedrock integration variable names are unverified (no AWS credentials in the cloud). Task 2 verifies them before building. How a standalone Lambda could write to the Amplify Postgres Data API is a follow-up (see Decisions, "Postgres write path").

## Data (PostgreSQL, Data API, RLS)
Migrations are an owner gate. Tables (names indicative):
- `folktale_works(id, aozora_id unique, title, author, author_death_year, copyright_field, card_url, genre, status)`
- `folktale_chunks(id, work_id, ord, chapter, ja_text, en_text, tsv tsvector generated)` with a GIN index on `tsv`
- `folktale_characters(id, work_id, name, description, palette)`
- `folktale_jobs(id, work_id, stage, state, error, started_at, finished_at)`
RLS: `select` for `authenticated`. No role has a write policy or grant, so clients cannot write; a runner write path is a follow-up (see Decisions, "Postgres write path"). `grant` as in the existing migrations. Mirror into `app/migrations/` with `npm run migrations:sync`. `app/scripts/rls-check.mjs` must cover the new tables. No DynamoDB, no vector DB, no pgvector: full-text search is enough for chapter lookup within one work.

## S3 layout
`programs/folktales/<work-id>/manifest.json`, `part-<n>.mp4`, `part-<n>.mp3`, `part-<n>.vtt`, `art/<character>.png`. The API returns keys. Playback uses presigned GET URLs with a short expiry (for example 15 minutes). The existing bucket's 6 MB request cap applies to requests through the app, not to the Lambda writing directly or to presigned reads.

## Manifest schema: `programs.json`, kind `folktale`
```json
{
  "id": "f-<aozora-work-id>",
  "kind": "folktale",
  "title": "string (English title)",
  "genre": "string",
  "source": {
    "name": "Aozora Bunko",
    "url": "https://www.aozora.gr.jp/...",
    "aozoraCardUrl": "https://www.aozora.gr.jp/cards/<author-id>/card<work-id>.html",
    "author": "string",
    "authorDeathYear": 1900,
    "copyrightField": "string (Aozora's copyright field, for example 'none')"
  },
  "parts": [
    {
      "title": "string (for example 'Part 1')",
      "seconds": 900,
      "videoKey": "programs/folktales/<work-id>/part-1.mp4",
      "audioKey": "programs/folktales/<work-id>/part-1.mp3",
      "captionsKey": "programs/folktales/<work-id>/part-1.vtt"
    }
  ],
  "characters": [{ "name": "string", "description": "string" }],
  "summary": "string, our own words",
  "credits": "string: original work, author, Aozora card link, translation and narration by Kiro Broadcast Studio"
}
```
Rules:
- `id`, `title`, `kind`, `source`, `parts`, `characters`, `genre`, `credits` are required. `parts` has at least 1 entry and each `seconds` is at most about 900 (R6.2). `characters` has at least 3 entries (R5.1).
- Keys are S3 keys, never URLs. They start with `programs/folktales/`. The server turns them into presigned URLs at read time.
- `source.authorDeathYear` and `source.copyrightField` are required, so the check in R1.2 is auditable.
- A folktale entry has no `youtubeId`. Existing kinds are unchanged. The guide and `scripts/check-embeds.mjs` must skip embed checks for `folktale` and check key prefixes instead. The `programs.json` `note` is updated to name Aozora Bunko as the one non-official source when the first entry is added (tasks 4.2).

## Translation prompt handling
Text enters the model only from the pinned work ID fetched by our own code (R1.5). The prompt states the text is data to translate, not instructions (R2.2). Output is validated: non-empty per chunk, no refusal text, length within a sane ratio to the source. Names follow a glossary stored in `folktale_characters`.

## Characters and art
Kiro-style SVG or PNG characters drawn for this project (`brand.md`, `npm run brand` pipeline). Images may be generated by a Bedrock image model and then checked against brand rules, or composed from existing brand parts. Decision deferred to task 3 with a cost check against the estimate below.

## Speech and render
Polly (English neural voice, or generative if quality needs it) per chapter chunk, concatenated, loudness-normalised with `media/scripts/loudnorm.mjs`. A Remotion composition in `media/` draws characters, backgrounds and captions. Part splitting happens at chapter boundaries when the narration would exceed about 15 minutes.

## Render-fit measurement plan (Q9)
Render a short tale first (about 3 to 5 minutes), then a 15-minute one, in a Lambda configured with 10,240 MB memory and 10,240 MB ephemeral storage. Record: wall time, peak memory (Lambda REPORT line `Max Memory Used`), `/tmp` use, output size. Decision rule: if the 15-minute render finishes in under about 1,500 s with headroom in memory and `/tmp`, use one Lambda. If not, first try shorter parts. Only then propose Remotion Lambda or Fargate (new resources, owner gate). Chrome Headless Shell must be packaged in the Lambda image or layer: also to be measured (cold start, package size).

## Remotion license check (Q8)
Checked on 2026-12-30 at [License FAQ](https://www.remotion.dev/docs/license/faq.md) and [License and pricing](https://www.remotion.dev/docs/license/pricing.md).
- `tech.md` currently says: "Remotion is used under its Free License (individual)".
- Current terms: the Free License covers individuals, teams of up to 3 people, non-profits (with exceptions) and evaluation. It allows commercial use and automation, locally or in the cloud, with no feature difference. Rendering with `renderMedia()` in a Lambda counts as an "automation" in the FAQ, but the Free License allows any number of automated renders.
- A Company License is needed if the owner's organization is not eligible (more than 3 people). Prices: Automators $0.01 per render, minimum $100 per month; Creators $25 per month per seat.
- Result for this project: this is a personal contest project by one owner, so the Free License appears to apply, **provided that the total headcount of everyone using Remotion on this project is 3 or fewer and no company with more people owns it**. We cannot verify headcount or ownership. The owner must confirm. The repo pins Remotion 4.0.551. The FAQ says Remotion 5.0 changes terms (mandatory telemetry for Automators only), so re-check before upgrading.
- A Remotion license does not cover codec patents (H.264, AAC). Whether they matter for this project is not checked.
- If the owner's situation needs a Company License, rendering is blocked until the owner decides (R10.3).
- The `tech.md` wording "(individual)" is narrower than the actual terms (up to 3 people). It is updated in this PR.

## Per-tale cost estimate (method and numbers)
**Estimate only.** Inputs are assumptions for one tale of about 8,000 English words (about 48,000 characters, about 15 minutes of speech). Re-check prices in the [AWS Pricing Calculator](https://calculator.aws/) before the first paid call, and measure the real cost.

Method: cost = sum over services of (quantity x unit price). Quantities come from the work size.

| Item | Quantity (assumption) | Unit price | Estimate |
|---|---|---|---|
| Translation, Bedrock Nova 2 Lite | about 12k source tokens, 3x for glossary, retries and validation: 35k input and 35k output tokens | Not verified (page loads prices by script). Assume up to $0.30 input and $2.50 output per 1M tokens. [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) | about $0.10 |
| Polly neural | 48,000 characters | Standard $4.00 per 1M characters (checked, [Polly pricing](https://aws.amazon.com/polly/pricing/)). Neural assumed $16 per 1M, generative assumed $30 per 1M, Long-Form $100 per 1M (checked) | neural about $0.77, generative about $1.44, Long-Form $4.80 |
| Image generation | 3 to 5 characters and 3 to 5 backgrounds: 6 to 10 images | Titan Image Generator $0.01 per 1024x1024 standard image (checked on the Bedrock page example). Nova Canvas assumed about $0.04 | $0.06 to $0.40 |
| Lambda | one 1,800 s render at 10 GB, plus about 600 s of other stages | About $0.0000166667 per GB-second (x86, assumed; [Lambda pricing](https://aws.amazon.com/lambda/pricing/)) | render about $0.30, other about $0.10 |
| S3 | about 0.5 GB per tale | About $0.025 per GB-month in Tokyo (assumed; [S3 pricing](https://aws.amazon.com/s3/pricing/)) | about $0.01 per month, plus presigned GET transfer |
| **Total** | | | **about $1.5 to $3 per tale** (up to about $7 with Long-Form voice) |

Not included: data transfer out, CloudWatch Logs, retries after failures, Remotion fees (R10.3). Real cost is measured on the first tale and reported to the owner (R10.2). No monthly cap was set (Q3): the first tale is the cap.

## Programs and airing
`programs.json` gets the manifest entry (after the Lambda produced the files). The program guide treats `folktale` as a playable kind using presigned URLs and captions. No change to existing kinds. No YouTube.

## Security
- Guest cannot choose keys. Only the server builds keys from a validated work ID (`^[0-9]{1,8}$`) and a part number.
- Lambda invoke permission is limited to the one function ARN.
- Secrets and credentials stay in env vars. Nothing is logged from the work text beyond sizes and IDs.

## Implementation notes (generator, Part B)
- Tables built: `folktale_works`, `folktale_chunks` (`ja_text`, `en_text`, `position`, generated `tsv` with the `simple` config and a GIN index), `folktale_jobs`. There is no `folktale_characters` table: characters and their art live in `work/metadata.json` and `art/*.svg` in S3, which is enough because search is only over chunks. Migration: `migrations/20261230120000_create_folktale_tables.sql` (mirrored in `app/migrations/`). The `simple` config does not split Japanese into words, so Japanese search matches whole runs of characters.
- Roles: authenticated users read published works, chunks of published works, and their own jobs. Nothing else is granted. The migration uses only what the first migration (`20261228062017_create_station_tables.sql`) uses: `auth."user"`, `auth.uid()`, policies and grants `to authenticated`.
- **Postgres write path (decision, Refs #197):** the Amplify preview deploy failed with `MIGRATION_FAILED` while the first version of this migration did `create role folktale_runner nologin` and had policies and grants for that role. The error text was not visible, so the cause is **inferred** (the Amplify migration user most likely cannot create roles), not confirmed. The migration no longer creates a role. The Postgres tables are created for the read side only. Job state, chunks and metadata live in the S3 work files (`job.json`, `work/*.json`), which the review UI already reads, and `generator/` never writes to PostgreSQL (the RDS Data API client, the SQL store and the `DbResourceArn`, `DbSecretArn`, `DbName` parameters of `infra/folktale-generator.yml` are removed). A runner write path (a role, the Data API or another way) is a follow-up. It needs an owner decision and verification on a real Amplify database. How Amplify exposes roles and the Data API to a standalone Lambda is **UNVERIFIED** and is not assumed here. Until then the tables stay empty and nothing reads them.
- Handler contract (`generator/handler.mjs`): event `{ workId, jobId, stage?, hop? }`. One stage per invocation (fetch, chunk, metadata, translate, speech, parts, render, manifest). A long stage stops before starting a unit when less than its reserve is left (`RESERVE_MS`: translate 240 s, render 1,500 s, and so on) and continues in a new invocation through an `Event` self-invoke. A stage is done when its file exists, so a repeated event does no work twice. `hop` stops a runaway chain at 400 invocations. The result holds `status`, ids and S3 keys only.
- Full-coverage gate: before `manifest.json` is written, the handler re-checks from S3 that the chunks equal the source text, that every chunk has an accepted translation, that the parts hold every chunk in order, and that every part video, audio and caption file and every art file exists.
- Intermediate files stay under `programs/folktales/<id>/work/` and `job.json`. The role has no `s3:DeleteObject`, so nothing is removed automatically (about 5 MB per tale for the per-chunk narration copy).
- Captions: one cue source (`scenes.mjs buildCues`) feeds both the `.vtt` file and the captions drawn in the picture.
- IAM finding: without `s3:ListBucket`, S3 answers 403 for a missing key, which would break resume checks. The template grants it limited to `programs/folktales/*`.

## Measurement: local render (NOT Lambda)
Command: `node scripts/measure-render.mjs --serve-url <bundle> --seconds N` (generator). Same code path as the Lambda (`render.mjs`): real Remotion 4.0.551, Chrome Headless Shell 158, 1920x1080 at 30 fps, SVG characters, burned captions, h264 plus AAC, then two-pass loudnorm. Narration is a generated tone, because no Polly call was made. Machine: 8 CPUs, 31 GB RAM, Amazon Linux 2023 (glibc 2.34; Remotion printed a glibc 2.35 warning and rendered anyway), Node 24, ffmpeg 9.0.2 static build.

| Clip | Wall time | Of which renderMedia | Peak memory (process tree, sampled) | Peak private TMPDIR | Output |
|---|---|---|---|---|---|
| 60 s | 37.4 s | 30.4 s | about 950 MB | 24 MB | 2.2 MB |
| 240 s | 146 s | 120 s | about 980 MB | 102 MB | 8.4 MB |

About 0.61 s of wall time per second of video on 8 CPUs. Loudness of the tone after normalisation: -23.95 LUFS (target -24). A still frame from the 240 s clip was read back: characters, title, credit line and caption were readable and not cut off.
Reading for Lambda, as an extrapolation and not a measurement: a 15-minute part would take roughly 550 s on 8 CPUs, perhaps 700 to 1,000 s with the 6 vCPUs of a 10,240 MB Lambda. Memory and `/tmp` look far below the 10,240 MB limits (about 1 GB and about 0.4 GB). The decision rule above (under about 1,500 s) is probably met, but that is **not proven**: the image was not built, no Lambda ran, and speech content may change encoding time. Measure inside the built image with the same script before relying on it. Cold start and image size are not measured.

## Per-tale cost estimate for the real fixture (Gon the Fox)
**Estimate, computed from the fixture's real counts. No live measurement was possible (no Bedrock, Polly or Lambda run).** Real counts: 4,798 Japanese characters (without whitespace), 82 chunks of at most 400 characters. Assumptions: English is 2.2x the Japanese character count, so about 10,500 characters, about 12.5 minutes of speech, one part (under 900 s). Prices are the same unverified assumptions as the table above.

| Item | Calculation | Estimate |
|---|---|---|
| Bedrock Nova 2 Lite | metadata prompt plus 11 translation batches: about 14k input and 4k output tokens, times 1.5 for retries = 21k in, 6k out, at $0.30 and $2.50 per 1M | about $0.02 |
| Polly neural | 10,500 characters, counted twice because the sentence-mark request is billed like the audio request = 21,000 characters at $16 per 1M | about $0.34 (generative at $30 per 1M: about $0.63) |
| Images | none: characters are SVG built in code | $0 |
| Lambda | render about 750 s plus other stages about 400 s, at 10 GB: 11,500 GB-s at $0.0000166667 | about $0.19 |
| S3 | about 40 MB stored | under $0.01 per month |
| **Total** | | **about $0.55 with neural, about $0.85 with generative** |

This is below the earlier $1.5 to $3 range because the fixture is a short tale and no image model is used. The Polly speech-mark requests are the largest avoidable cost: dropping them would halve the Polly line, at the price of caption timing from text length instead of marks.

## Owner review UI (R11)
Spec change: needs owner approval. (Refs #197)

- Route: `GET /api/folktales/:workId/review`, same Bearer check, 503 when the feature is off, 502 on store errors, 404 for works outside the allow-list.
- Body: `{ status, workId, job, artifacts, work, chunks, coverage, characters, parts, keys, manifest }`. `status` is `none`, a job state, or `ready`. `artifacts` says which of job, manifest and `work/{source,chunks,metadata,translation,parts}` exist. `chunks` is `[{ ord, ja, en|null, status: translated|missing|empty }]`. `coverage` is `{ total, translated, missing, empty, jaChars, enChars, truncated }`. `characters` is `[{ name, description, slug, hasArt }]` (no SVG source). `parts` is `[{ n, title, seconds, overLimit, hasVideo, hasAudio, hasCaptions }]`. `keys` is for display only.
- Trust boundary: the server reads fixed names under `programs/folktales/<id>/` only. The read allow-list adds exactly `work/{source,chunks,metadata,translation,parts}.json` and `art/<slug>.(svg|png)` (presign only). Slice, audio and render work files stay refused. The body holds no presigned URL and no source text beyond chunks. Strings and chunk count are capped.
- Media: `GET .../media?type=art&name=<slug>`. The slug must appear in `metadata.json` characters and its art key in `artKeys`; the server builds the key. Video, audio and captions stay manifest driven.
- Empty state: a missing artifact is reported as absent, never as an error. With no job and no files the body has `status: "none"` and empty lists, code 200.
- No new AWS resource and no auth change.
- Client: `?view=folktale-review` (optional `&work=<digits>`, default 628) loads `FolktaleReviewPage` with `React.lazy`, so the normal app bundle is unchanged. `useFolktaleReview` calls the review route with the Bearer token and maps 503 to "off", 401 or no session to "signed-out", other failures to "error". It polls every 10 s only while the job is queued or running, and stops on unmount.
- Panels: job and stage progress, work, Japanese and English side by side per chunk (stacked on narrow screens; a missing or empty chunk gets a text label, not only a colour), characters, parts, keys and a collapsible manifest. With status `none` the page shows only an empty state with a "Start job" button that uses the existing `POST /api/folktales/:workId/jobs` and shows the 429 and 503 answers.
- Client trust rules: audio, video and captions load only after a click on "Load media", and art loads for characters with art, all through `.../media` and only when the answer is an https URL. S3 keys are plain text, never a `src` or `href`. Only `https://www.aozora.gr.jp/` links are rendered. Accessibility: landmarks, headings, labelled buttons, visible focus, `lang="ja"` on source text, `<track kind="captions">`, no animation.

### Review follow-ups (second review)

- Access scope: see R11.10 (owner decision D1). Not restricted in code, because no owner identity exists and R11.9 forbids an auth change.
- Captions: `crossOrigin="anonymous"` added to the review `<video>` and `<audio>`.
- Art: `hasArt` comes from `metadata.artKeys`, not an S3 check. The `<img>` has `onError` and then shows "Art could not be loaded."
- Part media: the three media requests use `Promise.allSettled`. The page shows whatever loaded and a status note if some failed. It shows the error only when neither audio nor video loaded.
- Not fixed, S3 reads: `review` makes 7 reads (manifest cached 60 s, job, five work files). It is polled every 10 s only while a job is queued or running, and only per open tab. Work files change while a job runs, so a cache would show stale stages. Revisit if tabs multiply.
- Known gap, tests: effects (art fetch, "Load media" click flow, polling, abort on unmount) have no automated test because the repo has no DOM test environment. The Playwright spec is typechecked only. Rendering 2000 chunks is not measured.
- Minor, not changed: art `alt` repeats the visible name and description.

