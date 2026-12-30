# generator

Folktale program generator (Refs #197). Pure ESM modules; the AWS SDK and `@remotion/renderer` are only needed by `lambda-deps.mjs` (the Lambda), not by the tests. Every AWS client (S3, Bedrock, Polly) and its command class is injected, so tests use mocks and one real Aozora fixture (Niimi Nankichi, "Gon the Fox", work 628, author died 1943).

| Module | Job |
|---|---|
| `aozora.mjs` | Pinned work allow-list, card parsing, license gate (copyright field, life plus 70 years), Shift_JIS text, notation clean-up |
| `chunk.mjs` | Sentence chunks, coverage check, keyword search that mirrors the Postgres FTS use |
| `model.mjs`, `metadata.mjs` | Nova 2 Lite (`jp.amazon.nova-2-lite-v1:0`) through Converse; genre, summary, 3+ characters |
| `translate.mjs` | JA to EN per batch, full-coverage validation, retries with backoff |
| `parts.mjs` | Parts of 900 s or less at chunk boundaries (Part 1/2, 前編/後編) |
| `speech.mjs` | Polly pieces of 2,800 characters or less, mp3 join, real duration, VTT captions |
| `characters.mjs` | Kiro-style SVG characters from the app's `kiroGhost.ts`, validated against `brand.md` |
| `manifest.mjs`, `keys.mjs`, `s3.mjs` | `folktale` manifest, key rules, reader and writer limited to `programs/folktales/` |
| `scenes.mjs` | Narration timing to caption cues (`.vtt` and burned captions share them) and scenes for the Remotion composition |
| `store.mjs` | Job state and text index: PostgreSQL through an injected `execute`, `job.json` in S3 as fallback |
| `handler.mjs` | Lambda handler: staged, resumable, self-invoking, keys-only result, full-coverage gate before the manifest |
| `render.mjs` | Remotion render through injected `renderMedia`, then two-pass loudnorm (-24 LUFS, TP -2, LRA 7) |
| `lambda-deps.mjs`, `Dockerfile` | Real AWS clients and the container image (neither run in the cloud workspace) |
| `scripts/measure-render.mjs` | Measures one real render (time, memory, /tmp) on the machine it runs on |

The composition is `media/src/folktale/` (id `Folktale`). The migration is `migrations/20261230120000_create_folktale_tables.sql`; `app/scripts/folktale-migration-check.py` runs it on a local PostgreSQL.

Only text of a work pinned in `ALLOWED_WORKS` can reach a model (AGENTS.md exception, R1.5). Add a work only after reading its card.

```
cd generator && npm test
```

**CI:** `.github/workflows/ci.yml` does not run this yet. `.github/` is a gated path, so the step is left for the owner to add: `run: cd generator && npm test` (Node 22 or newer; no `npm ci` needed).
