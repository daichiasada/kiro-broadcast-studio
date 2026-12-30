-- Folktale programs (Refs #197): works, text chunks (Japanese and English, full-text search) and generator jobs.
-- Forward-only and additive: no existing table or column changes, so the previous app version keeps working.
-- Reads: authenticated users see published works and their chunks, and only their own jobs.
-- Writes: only the job runner role (the standalone generator Lambda, infra/folktale-generator.yml). Never anon.
-- Full-text search uses the 'simple' config: it does not split Japanese into words, so Japanese search matches
-- whole runs of characters. No vector column, no extension.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'folktale_runner') then
    create role folktale_runner nologin;
  end if;
end
$$;

create table public.folktale_works (
  id                bigint generated always as identity primary key,
  aozora_id         text not null unique check (aozora_id ~ '^[0-9]{1,8}$'),
  title             text not null check (char_length(title) between 1 and 200),
  title_en          text check (char_length(title_en) <= 200),
  author            text not null check (char_length(author) between 1 and 200),
  author_death_year integer not null check (author_death_year between 1000 and 3000),
  copyright_field   text not null check (copyright_field in ('なし','not-listed')),
  card_url          text not null check (card_url ~ '^https://www\.aozora\.gr\.jp/cards/[0-9]{1,8}/card[0-9]{1,8}\.html$'),
  genre             text check (char_length(genre) <= 100),
  summary           text check (char_length(summary) <= 2000),
  status            text not null default 'draft' check (status in ('draft','published')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.folktale_chunks (
  id        bigint generated always as identity primary key,
  work_id   bigint not null references public.folktale_works(id) on delete cascade,
  position  integer not null check (position >= 0),
  ja_text   text not null check (char_length(ja_text) between 1 and 2000),
  en_text   text check (char_length(en_text) <= 8000),
  tsv       tsvector generated always as (to_tsvector('simple', ja_text || ' ' || coalesce(en_text, ''))) stored,
  unique (work_id, position)
);

create table public.folktale_jobs (
  id           uuid primary key default gen_random_uuid(),
  aozora_id    text not null check (aozora_id ~ '^[0-9]{1,8}$'),
  work_id      bigint references public.folktale_works(id) on delete cascade,
  requested_by text references auth."user"(id) on delete set null,
  stage        text not null default 'fetch' check (stage in ('fetch','chunk','metadata','translate','speech','parts','render','manifest','done')),
  state        text not null default 'queued' check (state in ('queued','running','succeeded','failed')),
  part_done    integer not null default 0 check (part_done >= 0),
  part_total   integer check (part_total is null or part_total >= 0),
  error        text check (char_length(error) <= 300),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  finished_at  timestamptz
);

create index folktale_chunks_tsv_idx on public.folktale_chunks using gin (tsv);
create index folktale_jobs_requested_by_idx on public.folktale_jobs (requested_by, created_at desc);
create index folktale_jobs_work_idx on public.folktale_jobs (aozora_id, created_at desc);

alter table public.folktale_works enable row level security;
alter table public.folktale_chunks enable row level security;
alter table public.folktale_jobs enable row level security;

create policy folktale_works_select on public.folktale_works for select to authenticated using (status = 'published');
create policy folktale_chunks_select on public.folktale_chunks for select to authenticated
  using (exists (select 1 from public.folktale_works w where w.id = work_id and w.status = 'published'));
create policy folktale_jobs_select on public.folktale_jobs for select to authenticated using ((select auth.uid()) = requested_by);

create policy folktale_works_runner on public.folktale_works for all to folktale_runner using (true) with check (true);
create policy folktale_chunks_runner on public.folktale_chunks for all to folktale_runner using (true) with check (true);
create policy folktale_jobs_runner on public.folktale_jobs for all to folktale_runner using (true) with check (true);

grant select on public.folktale_works to authenticated;
grant select on public.folktale_chunks to authenticated;
grant select on public.folktale_jobs to authenticated;
grant select, insert, update, delete on public.folktale_works to folktale_runner;
grant select, insert, update, delete on public.folktale_chunks to folktale_runner;
grant select, insert, update, delete on public.folktale_jobs to folktale_runner;
