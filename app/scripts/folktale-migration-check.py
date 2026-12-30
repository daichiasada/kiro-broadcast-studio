"""Applies all migrations to a throw-away local PostgreSQL and checks the folktale RLS, grants and full-text search.
The folktale tables are read-only for clients: there is no write role (a runner write path is a follow-up).

This is NOT the Amplify database. It stubs what Amplify provides (roles authenticated and anon, auth."user", auth.uid())
so the SQL, the generated tsvector, the GIN index and the policies run without an Amplify backend.
The real check is scripts/rls-check.mjs against an Amplify backend (owner gate).

Needs a running PostgreSQL (not as root) and psql on PATH (or PSQL=/path/to/psql):
  PGHOST=/path/to/socket-dir PGUSER=postgres python3 scripts/folktale-migration-check.py
"""
import glob
import os
import re
import subprocess
import sys
import uuid

here = os.path.dirname(os.path.abspath(__file__))
files = sorted(glob.glob(os.path.join(here, '..', 'migrations', '*.sql')))
PSQL = os.environ.get('PSQL', 'psql')

STUB = """
create schema auth;
create table auth."user" (id text primary key);
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
end $$;
create function auth.uid() returns text language sql stable as $$ select nullif(current_setting('app.uid', true), '') $$;
grant usage on schema auth, public to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
"""

failures = []


def check(name, ok):
    print(('ok   ' if ok else 'FAIL ') + name)
    if not ok:
        failures.append(name)


def psql(sql, dbname):
    """Runs SQL on stdin. Raises on any SQL error. Returns stdout."""
    r = subprocess.run([PSQL, '-X', '-v', 'ON_ERROR_STOP=1', '-d', dbname, '-f', '-'], input=sql, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip())
    return r.stdout


def main(db):
    run = lambda sql: psql(sql, db)
    print(run('select version()').splitlines()[2].strip())
    run(STUB)
    for f in files:
        run(open(f, encoding='utf-8').read())
        print('applied', os.path.basename(f))

    run("insert into auth.\"user\" values ('u1'),('u2')")
    run("insert into public.folktale_works (aozora_id,title,author,author_death_year,copyright_field,card_url,status) values "
        "('628','ごん狐','新美 南吉',1943,'not-listed','https://www.aozora.gr.jp/cards/000121/card628.html','published'),"
        "('999','draft work','x',1900,'なし','https://www.aozora.gr.jp/cards/000001/card999.html','draft')")
    run("insert into public.folktale_chunks (work_id,position,ja_text,en_text) select id,0,'ごん狐は一人ぼっちの小狐でした。','Gon the fox was a lonely little fox.' from public.folktale_works where aozora_id='628'")
    run("insert into public.folktale_chunks (work_id,position,ja_text) select id,0,'下書き' from public.folktale_works where aozora_id='999'")
    run("insert into public.folktale_jobs (aozora_id,requested_by) values ('628','u1'),('628','u2')")

    def as_role(role, uid, sql):
        return run(f"begin; set local role {role}; set local app.uid = '{uid}'; {sql}; rollback;")

    def count(role, uid, table):
        return int(re.search(r'^\s*(\d+)\s*$', as_role(role, uid, f'select count(*) from public.{table}'), re.M).group(1))

    check('authenticated sees only the published work', count('authenticated', 'u1', 'folktale_works') == 1)
    check('authenticated sees only chunks of published works', count('authenticated', 'u1', 'folktale_chunks') == 1)
    check('authenticated sees only own job (u1)', count('authenticated', 'u1', 'folktale_jobs') == 1)
    check('authenticated sees only own job (u2)', count('authenticated', 'u2', 'folktale_jobs') == 1)
    check('authenticated with no uid sees no job', count('authenticated', '', 'folktale_jobs') == 0)
    for t in ('folktale_works', 'folktale_chunks', 'folktale_jobs'):
        try:
            as_role('anon', '', f'select count(*) from public.{t}')
            check(f'anon cannot read {t}', False)
        except RuntimeError:
            check(f'anon cannot read {t}', True)

    # Writes by authenticated: either a permission error, or zero rows changed. Never a change.
    for sql, name in [
        ("insert into public.folktale_works (aozora_id,title,author,author_death_year,copyright_field,card_url) values ('1','t','a',1900,'なし','https://www.aozora.gr.jp/cards/1/card1.html')", 'authenticated cannot insert work'),
        ("update public.folktale_works set title='x'", 'authenticated cannot update work'),
        ("delete from public.folktale_chunks", 'authenticated cannot delete chunk'),
        ("update public.folktale_jobs set state='failed'", 'authenticated cannot update job'),
        ("insert into public.folktale_jobs (aozora_id,requested_by) values ('628','u1')", 'authenticated cannot insert job'),
    ]:
        try:
            out = as_role('authenticated', 'u1', sql)
            check(name, bool(re.search(r'^(UPDATE|DELETE) 0$', out, re.M)))
        except RuntimeError:
            check(name, True)

    # The migration uses only what the first migration uses: no role creation, no custom role in policies or grants.
    # (The first attempt failed on the Amplify preview with MIGRATION_FAILED; the cause is inferred to be create role.)
    sql_text = re.sub(r'--[^\n]*', '', open(os.path.join(here, '..', 'migrations', '20261230120000_create_folktale_tables.sql'), encoding='utf-8').read())
    check('migration has no create role, folktale_runner or alter role', re.search(r'create\s+role|alter\s+role|folktale_runner|\bpg_roles\b', sql_text, re.I) is None)
    check('no custom role exists in the database', int(re.search(r'^\s*(\d+)\s*$', run("select count(*) from pg_roles where rolname = 'folktale_runner'"), re.M).group(1)) == 0)

    q = "select count(*) from public.folktale_chunks where tsv @@ plainto_tsquery('simple', '%s')"
    for term, want in [('fox', 1), ('lonely', 1), ('ごん狐は一人ぼっちの小狐でした。', 1), ('absent', 0)]:
        got = int(re.search(r'^\s*(\d+)\s*$', run(q % term), re.M).group(1))
        check(f'FTS "{term}" -> {want}', got == want)
    plan = run("set enable_seqscan = off; explain select id from public.folktale_chunks where tsv @@ plainto_tsquery('simple','fox')")
    check('GIN index is usable', 'folktale_chunks_tsv_idx' in plan)

    for sql, name in [
        ("update public.folktale_chunks set tsv = to_tsvector('x')", 'tsv is generated (not writable)'),
        ("insert into public.folktale_works (aozora_id,title,author,author_death_year,copyright_field,card_url) values ('abc','t','a',1900,'なし','https://www.aozora.gr.jp/cards/1/card1.html')", 'bad aozora_id rejected'),
        ("insert into public.folktale_works (aozora_id,title,author,author_death_year,copyright_field,card_url) values ('2','t','a',1900,'あり','https://www.aozora.gr.jp/cards/1/card2.html')", 'bad copyright_field rejected'),
        ("insert into public.folktale_jobs (aozora_id,state) values ('628','weird')", 'bad job state rejected'),
        ("insert into public.folktale_chunks (work_id,position,ja_text) select id,0,'dup' from public.folktale_works where aozora_id='628'", 'duplicate (work, position) rejected'),
    ]:
        try:
            run(sql)
            check(name, False)
        except RuntimeError:
            check(name, True)


name = 'folktale_' + uuid.uuid4().hex[:8]
psql(f'create database {name}', 'postgres')
try:
    main(name)
finally:
    psql(f'drop database {name}', 'postgres')
print('FAILED: ' + ', '.join(failures) if failures else 'ALL OK')
sys.exit(1 if failures else 0)
