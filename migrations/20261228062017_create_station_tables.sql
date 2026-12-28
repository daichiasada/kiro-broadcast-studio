-- Kiro Broadcast Studio: per-guest station state. RLS isolates each user.

create table public.kiros (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  slug       text not null,
  room       text not null,
  state      text not null default 'idle' check (state in ('idle','move','work','alert')),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create table public.events (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  type       text not null check (type in ('add_cm_slot','gateway_spike')),
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.kiro_logs (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  event_id   bigint references public.events(id) on delete cascade,
  kiro_slug  text not null,
  message    text not null check (char_length(message) <= 300),
  source     text not null check (source in ('bedrock','fallback')),
  created_at timestamptz not null default now()
);

create index kiros_owner_idx on public.kiros (owner_id);
create index events_owner_idx on public.events (owner_id, created_at desc);
create index kiro_logs_owner_idx on public.kiro_logs (owner_id, created_at desc);

alter table public.kiros enable row level security;
alter table public.events enable row level security;
alter table public.kiro_logs enable row level security;

create policy kiros_select on public.kiros for select to authenticated using ((select auth.uid()) = owner_id);
create policy kiros_insert on public.kiros for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy kiros_update on public.kiros for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy kiros_delete on public.kiros for delete to authenticated using ((select auth.uid()) = owner_id);

create policy events_select on public.events for select to authenticated using ((select auth.uid()) = owner_id);
create policy events_insert on public.events for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy events_delete on public.events for delete to authenticated using ((select auth.uid()) = owner_id);

create policy logs_select on public.kiro_logs for select to authenticated using ((select auth.uid()) = owner_id);
create policy logs_insert on public.kiro_logs for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy logs_delete on public.kiro_logs for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.kiros to authenticated;
grant select, insert, delete on public.events to authenticated;
grant select, insert, delete on public.kiro_logs to authenticated;
