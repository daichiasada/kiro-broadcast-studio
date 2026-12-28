---
name: add-migration
description: Add or change a database table, column or constraint in kiro-broadcast-studio safely (Amplify Gen 3 PostgreSQL 17 with row-level security). Use for any schema change, new event type, or new state value.
---
# Add a migration

From `app/`.

1. `aws amplifygen3 local migration create --description "<what>"` and edit the new file in `migrations/`.
2. Forward only, and safe for the previous app version: add nullable columns or columns with defaults; widen check constraints by drop + add; never drop a column the running app reads.
3. New table template: `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`, `alter table ... enable row level security`, one policy per action `to authenticated using ((select auth.uid()) = owner_id)` (and `with check` for insert/update), `grant ... to authenticated`. Never grant to `anon`.
4. Mirror it for Git deployments: `npm run migrations:sync`, and commit BOTH `app/migrations/` and `migrations/` (repo root). Amplify's Git deployments read the root copy; `npm run check` fails when they differ.
5. Apply locally: `aws amplifygen3 local migration apply`.
6. Prove isolation: `AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local node scripts/rls-check.mjs` must print `RLS OK`.
7. Update the TypeScript side (types, `isKiroState` and so on) and the design.md data model, then run the verify-locally skill.
Event types are a check constraint on `public.events.type`: adding one needs a migration.
