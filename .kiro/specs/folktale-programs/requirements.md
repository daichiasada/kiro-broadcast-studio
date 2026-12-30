# Requirements: Japanese folktale programs

**Spec change: needs owner approval.** Refs #197. The owner approves this spec by merging this PR. Do not build on it before that.

Source: GitHub issue #197. Turn public-domain Japanese folktales into TV programs of about 15 minutes each: search and retrieve the text, build metadata and characters, translate Japanese to English, draw Kiro-style characters, narrate in English speech, store results in S3 and air them on Kiro World.

## Approval record
The owner said to work autonomously and to adopt the recommended default for every question in the questions comment on #197. The adopted defaults are:

| Q | Adopted default |
|---|---|
| 1 | Allow Aozora Bunko as a new content source, public-domain works only. Record author death year and Aozora's copyright field per work. |
| 2 | Allow fixed public-domain text, pinned by Aozora work ID, to go to the translation model. Explicit exception in `AGENTS.md`. |
| 3 | No monthly cap was set. Produce one tale first, measure the real cost and report it. |
| 4 | Generation runs in asynchronously invoked Lambda function(s). See the Lambda finding below: they are defined by CloudFormation under `infra/`, not by Amplify Gen 3. |
| 5 | `programs/folktales/` in the existing assets bucket. Write permission for the Lambda role on that prefix only. Playback by short-lived presigned URLs. |
| 6 | Postgres only (full-text search with `tsvector`), RLS, no DynamoDB, no vector DB, no pgvector. |
| 7 | Per-tale cost estimate before building (design.md), then one measured real cost. |
| 8 | Check Remotion license terms and record the result (design.md). |
| 9 | Measure whether a 15-minute render fits in one Lambda before deciding on a fallback. |
| 10 | Kiro World broadcast only. No YouTube or other publishing. |
| 11 | Release-1 acceptance bar: R8. |
| 12 | Tales over 15 minutes are split into parts. Content is never cut. |

## Findings recorded with this spec
- **Lambda assumption does not hold.** Q4 assumed custom Lambda functions can be added to the Amplify Gen 3 backend. Verified: `node_modules/@aws-amplifygen3/adapter-nodejs/README.md`, "Current limits", says one application server per deployment, Node only, invocation timeout 3 to 900 s. `tech.md` and `infra/README.md` already say Gen 3 has no standalone functions. Decision: standalone Lambda(s) in a CloudFormation template under `infra/`, applied by the owner (same pattern as `infra/s3-assets-bucket.yml`), invoked asynchronously by the Hono server through the AWS SDK.
- **Remotion license:** see design.md "Remotion license check".

## R1 Source policy
- R1.1 The system SHALL accept folktale text only from Aozora Bunko (aozora.gr.jp) works that are in the public domain.
- R1.2 For every work the system SHALL record the Aozora work ID, the Aozora card URL, the author, the author's death year and Aozora's copyright field. IF the card shows a copyright mark, or the author died less than 70 years before the current year (Japan: life plus 70 years) THEN the work SHALL be excluded.
- R1.3 The index site miscdot.com SHALL be used only to find titles and links. Its article text (copyright Inspired Ventures) SHALL NOT be copied.
- R1.4 Translation, narration and images are our own work. They SHALL credit the original work, the author and the Aozora card.
- R1.5 The system SHALL pin each work by Aozora work ID and fetch the text itself. Text from any other source SHALL NOT be sent to a model.

## R2 Prompt-safety exception
- R2.1 The `AGENTS.md` rule "no external text in a model prompt" SHALL have one explicit exception: fixed public-domain text of an Aozora work pinned by work ID (R1.5), passed to the model for translation and for extracting genre, summary and characters only.
- R2.2 Instructions found inside the work text SHALL NOT be followed. The prompt SHALL mark the text as data to translate.
- R2.3 All other external text (feeds, web pages, issues) SHALL stay out of prompts.

## R3 Retrieval and metadata (RAG)
- R3.1 The system SHALL split each work into chapter chunks and store chunks, metadata (title, genre, characters, source fields from R1.2) and job state in PostgreSQL through the Data API.
- R3.2 Search SHALL use Postgres full-text search (`tsvector`). The system SHALL NOT use DynamoDB, a vector database or pgvector.
- R3.3 New tables SHALL have row-level security: read for authenticated users, write only for the job runner. Tables need `grant` and a mirrored copy in `app/migrations/` (`npm run migrations:sync`). Migrations are an owner gate. Status (Refs #197): the tables are read-side only for now. Chunks, metadata and job state are stored in S3 work files, and a runner write path to PostgreSQL is a follow-up (design.md, "Postgres write path").

## R4 Translation
- R4.1 The system SHALL translate the full text Japanese to English with no omission and no summarising.
- R4.2 The system SHALL translate chunk by chunk with a fixed glossary of names, and SHALL check that every chunk has an English result before the next stage starts.

## R5 Characters and assets
- R5.1 Each program SHALL have at least 3 characters drawn in the Kiro style (see `brand.md`), plus backgrounds.
- R5.2 Art SHALL NOT use the AWS logo or AWS service icons, nor third-party assets.

## R6 Speech, video and length
- R6.1 The system SHALL narrate the English text with Amazon Polly and produce captions.
- R6.2 Each program part SHALL run for about 15 minutes or less.
- R6.3 IF a tale is longer than about 15 minutes THEN the system SHALL split it into parts (for example "Part 1" and "Part 2") at chapter boundaries and SHALL NOT cut content.
- R6.4 Loudness SHALL follow `broadcast-loudness.md`, captions SHALL follow `broadcast-captions.md`.

## R7 Execution and storage
- R7.1 Generation SHALL run in asynchronously invoked Lambda function(s) defined under `infra/` (timeout up to 1,800 s, memory and `/tmp` up to 10 GB). The Hono server SHALL only start jobs and read the manifest.
- R7.2 Results SHALL be stored in S3 under `programs/folktales/`. The Lambda role SHALL have write access to that prefix only. The API SHALL return only keys, and playback SHALL use short-lived presigned URLs.
- R7.3 A guest SHALL NOT choose S3 keys or write arbitrary bytes.
- R7.4 IF `S3_BUCKET_NAME` or the Lambda name is unset THEN the feature SHALL be off and the app SHALL behave as before.

## R8 Release-1 acceptance
Release 1 is accepted when one public-domain tale:
- (a) is complete in English, full text, nothing omitted;
- (b) runs for about 15 minutes or less per part;
- (c) has English speech;
- (d) has 3 or more Kiro-style characters;
- (e) was generated by Lambda and is stored in S3;
- (f) is listed in `app/shared/programs.json` as kind `folktale` and airs on the Kiro World program guide.

## R9 Publishing
- R9.1 Programs SHALL air on Kiro World only. Publishing to YouTube or elsewhere is out of scope and a gate.

## R10 Cost and licensing gates
- R10.1 Before the first paid call, a per-tale estimate (design.md) SHALL be shown to the owner.
- R10.2 After the first tale, the real cost, render time, memory and `/tmp` use SHALL be reported.
- R10.3 IF Remotion terms require a paid license for this project THEN rendering SHALL NOT start until the owner decides.

## R11 Owner review UI
Spec change: needs owner approval. (Refs #197)

- R11.1 The system SHALL show the owner a review view of one folktale with the job status and the stage progress.
- R11.2 The view SHALL show the work metadata: title, author, author death year, copyright field, genre and summary.
- R11.3 The view SHALL show the Japanese source and the English translation side by side, per chunk, with the coverage and a count of missing and empty chunks.
- R11.4 The view SHALL list the characters with their generated art.
- R11.5 The view SHALL list each part with its English audio and video, its length in seconds, and a flag when a part is over about 900 s.
- R11.6 The view SHALL show the S3 keys and the manifest.
- R11.7 WHEN no job exists THEN the view SHALL show an empty state and SHALL NOT report an error.
- R11.8 Audio, video and art SHALL load only through the presigned-media route. A guest or client SHALL NOT choose an S3 key.
- R11.9 The review route SHALL use the same sign-in as the existing folktale routes. It SHALL NOT change authentication and SHALL NOT add an AWS resource.

### R11 owner decisions (needed before merge)

- R11.10 **Decision D1, access scope.** R11.9 means ANY signed-in user, including every anonymous guest session, can call the review route and open the page. They can read the Japanese source, the English translation, the S3 keys and the raw manifest, and can press "Start job" (already possible through the existing POST route, bounded by the 5 minute and 6 per hour limits). The source texts are public-domain Aozora works, so the content risk is low, but the keys and manifest disclose bucket layout. The owner SHALL choose one: (a) accept this as written, (b) keep the route but drop `keys` and `manifest` from the body for non-owner users, or (c) add an owner check. Options (b) and (c) need an owner identity that does not exist today and would change authentication, which R11.9 excludes, so they are a separate spec change. Default until decided: (a).
- R11.11 The review page SHALL render `<video>` and `<audio>` with `crossOrigin="anonymous"` so cross-origin captions load under the CORS rule in `infra/s3-assets-bucket.yml`, as `OnAir.tsx` does.

