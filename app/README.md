# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## S3 storage (server side)

The Hono server can store generated CM scripts in S3 (`scripts/cm/<ids>.json`). It is off unless `S3_BUCKET_NAME` is set. Region comes from `S3_REGION`, then `AWS_REGION`, then `ap-northeast-1`. Writes are best effort and never fail an API response. No route lets a guest pick a key or upload bytes. `server/storage.mjs` also has `putScreenshot` and `presignScreenshotGet`, which are not wired to any route yet. The bucket template and owner steps are in `infra/`. The variable name that the Amplify s3 integration injects is unverified, so map it to `S3_BUCKET_NAME`.

## Folktale programs (server side)

Program entries of kind `folktale` are public domain works from Aozora Bunko, translated and narrated by AI. A job runs in the folktale generator Lambda (`infra/folktale-generator.yml`, `generator/`). The app never handles media bytes: the Lambda writes to S3 and the browser loads media from short-lived presigned URLs.

Routes (all need the guest bearer token, like the other `/api` routes). They answer 503 unless `FOLKTALE_LAMBDA_NAME` and `S3_BUCKET_NAME` are set:

| Route | What it does |
|---|---|
| `POST /api/folktales/:workId/jobs` | Starts a job with an async Lambda invoke (`InvocationType: Event`, payload `{ workId, jobId }`). Answers 202, or 200 when the manifest exists or a fresh job runs, or 429 (one start per work per 5 minutes, 6 per hour). |
| `GET /api/folktales/:workId/status` | Reads `job.json`, or the validated `manifest.json` when the tale is ready. |
| `GET /api/folktales/:workId/media?part=1&type=video` | Presigned GET (15 minutes) for `video`, `audio` or `captions` of one part. |
| `GET /api/folktales/:workId/review` | Read-only view for the owner: job, work, Japanese and English chunks with coverage, characters, parts, keys and manifest. No presigned URL in the body. `media?type=art&name=<slug>` signs character art. |

Owner review page: open `/?view=folktale-review` (optional `&work=628`). It is a separate lazy chunk, shows an empty state until a job has run, and loads media only through the routes above.

`workId` must be in the allow-list in `server/folktales.mjs` (same works as `ALLOWED_WORKS` in `generator/src/aozora.mjs`; a test compares them). A guest never sends a key: the server reads the manifest, validates it, and signs only a key that the manifest lists for that part, under `programs/folktales/`, with fixed file names. Setting variables: `FOLKTALE_LAMBDA_NAME` (function name), optional `FOLKTALE_LAMBDA_REGION` (default `S3_REGION`, `AWS_REGION`, then `ap-northeast-1`). The app role needs `lambda:InvokeFunction` on that one function and S3 read on `programs/folktales/*` (the `infra/folktale-generator.yml` outputs show the policy). The routes are untested against real AWS.

`shared/programs.json` has **no folktale entry yet**, because an entry must not list media that does not exist. After a job succeeds, the owner downloads `programs/folktales/<work id>/manifest.json` and runs, from `app/`:

```
node scripts/add-folktale-program.mjs path/to/manifest.json --dry-run
node scripts/add-folktale-program.mjs path/to/manifest.json
```

The script validates the manifest (keys, credits, parts of at most 960 seconds, 3 or more characters, pinned work) and adds or replaces the entry, and names Aozora Bunko in the `note`. Each part airs as its own program with a credit line: author, death year, Aozora Bunko, "Translated and narrated by AI". `scripts/check-embeds.mjs` only checks video entries, so folktales are skipped there.

## A/B test

The app has two designs. `?ui=a` or `?ui=b` (any case) forces one and remembers it in `localStorage` (`kbs.ab.variant`). Without the parameter a visitor gets a stable 50/50 assignment from a random anonymous id (`kbs.ab.id`, 16 hex characters, unrelated to the guest account). The footer has a "View: A | B" switch (`Design A`, `Design B` buttons). The choice is stored in `kbs.ab.variant`, so a reload keeps it. A is the classic page. B is a city-simulation look in Kiro purple (dark violet panels, an isometric city map with named districts, the station tower with its signboard, a label strip for the seven service racks, top indicator bar, build menu, zoom and minimap, hover cards, news ticker) loaded as a separate lazy chunk, so A visitors never download it. In B the building cutaway keeps A's light interiors, framed by dark Kiro surfaces; the On-air dock, info sheet and footer are re-themed to dark with light text by CSS scoped to B. On a phone the city keeps a legible width and starts centred on the station (the minimap shows the whole town), Kiros and racks have invisible 44 px tap areas, and the build menu sits below the map. Both designs show the same data and run the same actions.

Each page load sends a few events to `POST /api/ab` (needs the guest bearer token): `exposure`, `kiro_click`, `building_open`, `panel_open`, `drill_run`, `switch_variant` and `time_bucket` (10, 30, 60, 180 seconds, visible tab only). The server writes one log line per event and keeps no table:

```
{"kbs":"ab","v":1,"t":"2025-01-01T00:00:00.000Z","anon":"0123456789abcdef","variant":"b","event":"kiro_click","detail":"producer","vw":"l"}
```

`detail` (at most 40 characters of `a-z0-9_:-`), `tbucket` and `vw` (`s`, `m`, `l` by viewport width) are optional or enum values. No IP address, user agent or email is logged by this line.

Export the server logs as text, then run the report on a file or stdin:

```
node scripts/ab-report.mjs logs.txt
cat logs.txt | node scripts/ab-report.mjs
```

It dedupes visitors by anon id and prints, per variant, visitors, exposures, the share of visitors with each action and each time bucket, and a two-proportion z-test p-value. With fewer than 100 visitors in a variant it prints a warning: treat small samples as noise, and do not test many metrics and pick the one that looks good.

Sample output (synthetic data, 3 visitors per variant, so the warning appears):

```
$ node scripts/ab-report.mjs sample.ndjson
A/B report (visitors deduped by anon id)
unique visitors: A=3 B=3
exposures:       A=3 B=3

metric          A               B               p (z-test)
kiro_click      1 (33.3%)       1 (33.3%)       1.0000
drill_run       0 (0.0%)        1 (33.3%)       0.2733
panel_open      0 (0.0%)        0 (0.0%)        n/a
building_open   0 (0.0%)        1 (33.3%)       0.2733
reached 10s     1 (33.3%)       1 (33.3%)       1.0000
reached 30s     0 (0.0%)        0 (0.0%)        n/a
reached 60s     0 (0.0%)        0 (0.0%)        n/a
reached 180s    0 (0.0%)        0 (0.0%)        n/a

WARNING: fewer than 100 visitors in a variant (A=3, B=3). Differences are not reliable.
```

Significance caveat: the p-value is a two-proportion z-test per metric with no correction for testing several metrics. Visitors are anonymous ids, so one person on two devices counts twice. Do not stop the test the first time a p-value dips under 0.05; fix the sample size beforehand (for example 100 or more visitors per variant) and look once.
