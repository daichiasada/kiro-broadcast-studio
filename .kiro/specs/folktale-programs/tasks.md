# Tasks: Japanese folktale programs

**Spec change: needs owner approval.** Refs #197. The owner told us to proceed with the recommended defaults. Slices after the spec wait for the owner's merge of this PR. Branch: `factory/197-japanese-folktales`.

- [ ] 1. Spec (this PR)
  - [x] 1.1 requirements.md, design.md, tasks.md (R1 to R10)
  - [x] 1.2 README Content policy, `product.md` content policy, `AGENTS.md` Never-rule exception, `tech.md` Lambda and Remotion notes
- [ ] 2. Infrastructure and data (owner gates: new AWS resources, migrations, cost)
  - [x] 2.1 `infra/folktale-generator.yml`: Lambda(s), role limited to `programs/folktales/*`, bilingual `infra/README.md` section (R7.1, R7.2)
  - [ ] 2.2 Verify the S3/Bedrock variable names; record in design.md (the Postgres write path is a follow-up, see design.md "Postgres write path")
  - [x] 2.3 Migration for `folktale_*` tables with RLS and `grant`, `npm run migrations:sync`, extend `rls-check.mjs` (R3)
  - [ ] 2.4 Server: start job (async invoke), read manifest, presigned URLs, feature off when unset (R7)
- [ ] 3. Pipeline
  - [ ] 3.1 Fetch and index one Aozora work by ID, with the R1.2 exclusion check and unit tests
  - [ ] 3.2 Translation with validation and glossary (R2, R4)
  - [ ] 3.3 Characters and art (R5)
  - [ ] 3.4 Polly speech, captions, loudness (R6)
  - [x] 3.5 Remotion composition, part splitting
  - [ ] 3.6 Render-fit measurement on a short tale and a 15-minute tale; report time, memory, `/tmp` (design.md plan)
- [ ] 4. Release 1 (R8)
  - [ ] 4.1 Generate one tale; report real cost against the estimate (R10.2)
  - [ ] 4.2 `programs.json` entry of kind `folktale`, guide playback, `check-embeds.mjs` support
  - [ ] 4.3 Owner confirms Remotion license status (R10.3)
- [ ] 5. Owner review UI (R11). Spec change: needs owner approval (Refs #197)
  - [x] 5.1 Server: `review` route, narrow read allow-list, `media` type `art`, tests (R11.1 to R11.9)
  - [x] 5.2 Client: review page, presigned media only, accessibility checks
