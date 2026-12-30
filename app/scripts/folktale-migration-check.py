"""Applies all migrations to a throw-away local PostgreSQL and checks the folktale RLS, grants and full-text search.

This is NOT the Amplify database. It stubs what Amplify provides (roles authenticated and anon, auth."user", auth.uid())
so the SQL, the generated tsvector, the GIN index and the policies run without an Amplify backend.
The real check is scripts/rls-check.mjs against an Amplify backend (owner gate).

Needs a running PostgreSQL (not as root) and psql on PATH (or PSQL=/path/to/psql):
  PGHOST=/path/to/socket-dir PGUSER=postgres python3 scripts/folktale-migration-check.py
"""
import glob
import json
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

STORE_DUMP = '''
import { createDataApiStore, makeJob } from './src/store.mjs'
const out = []
const store = createDataApiStore({ execute: async (sql, params) => { out.push({ name: out.length, sql, params }); return [] } })
const names = []
await store.saveWork({ workId: '628', title: "ごん狐 'quoted'", titleEn: 'Gon the Fox', author: '新美 南吉', authorDeathYear: 1943, copyrightField: 'not-listed', cardUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html', genre: 'Folk tale', summary: 's' })
names.push('saveWork')
await store.saveChunks('628', [{ ord: 0, ja: 'ごん狐は一人ぼっち。', en: 'Gon was alone.' }, { ord: 1, ja: '二つ目。', en: null }, { ord: 1, ja: '二つ目。', en: 'Second.' }])
names.push('saveChunks 0', 'saveChunks 1', 'saveChunks 1 again')
const job = makeJob({ jobId: '11111111-2222-4333-8444-555555555555', workId: '628', stage: 'render', state: 'running', partDone: 1, partTotal: 2 })
await store.saveJob(job)
await store.saveJob({ ...job, stage: 'done', state: 'succeeded' })
names.push('saveJob running', 'saveJob done')
await store.loadJob('628', job.jobId)
names.push('loadJob')
await store.publishWork('628')
names.push('publishWork')
console.log(JSON.stringify(out.map((c, i) => ({ ...c, name: names[i] }))))
'''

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

    out = as_role('folktale_runner', '', "update public.folktale_jobs set state='running', stage='translate' where aozora_id='628'")
    check('runner can update jobs', 'UPDATE 2' in out)
    out = as_role('folktale_runner', '', 'select count(*) from public.folktale_works')
    check('runner sees draft and published works', re.search(r'^\s*2\s*$', out, re.M) is not None)
    out = as_role('folktale_runner', '', "insert into public.folktale_chunks (work_id,position,ja_text) select id,1,'続き' from public.folktale_works where aozora_id='999'")
    check('runner can insert chunks', 'INSERT 0 1' in out)

    # The generator's own SQL (generator/src/store.mjs), run as the runner role against the real tables.
    dump = subprocess.run(['node', '--input-type=module', '-e', STORE_DUMP], capture_output=True, text=True, cwd=os.path.join(here, '..', '..', 'generator'))
    if dump.returncode != 0:
        raise RuntimeError(dump.stderr)
    lit = lambda v: 'null' if v is None else (str(v) if isinstance(v, int) else "'" + str(v).replace("'", "''") + "'")
    sqls = []
    for call in json.loads(dump.stdout):
        sql = re.sub(r'(?<!:):([a-zA-Z]+)', lambda m: lit(call['params'][m.group(1)]), call['sql'])
        sqls.append(sql)
        try:
            as_role('folktale_runner', '', sql)
            check('store.mjs ' + call['name'] + ' runs as runner', True)
        except RuntimeError as e:
            print(e)
            check('store.mjs ' + call['name'] + ' runs as runner', False)
    # All calls in one transaction (rolled back), then look at the result: positions 0 and 1 only, the repeat did not add a row.
    out = as_role('folktale_runner', '', '; '.join(sqls) + "; select count(*) as n, max(en_text) filter (where position = 1) as second from public.folktale_chunks c join public.folktale_works w on w.id = c.work_id where w.aozora_id = '628'; select status from public.folktale_works where aozora_id = '628'")
    check('store.mjs saveChunks upserts by position (2 rows, repeat did not add one)', re.search(r'^\s*2 \| Second\.\s*$', out, re.M) is not None)
    check('store.mjs publishWork sets published', re.search(r'^\s*published\s*$', out, re.M) is not None)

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
