-- Urëza: the chat of a visit, between its client and its Miku. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/kontrata.sql. The push for a new message needs
-- supabase/njoftimet.sql too; without it the chat works, only no push is sent.
--
-- The rules (Tringa's idea, issue #34 and IDEJA-CHATI.md):
--   * one chat per visit, only text, up to 500 characters; photos stay evidence, from the camera;
--   * it opens when a Miku accepts the visit, and closes 48 hours after the client approves the
--     report, or when the admin closes a disputed case. After that it can only be read;
--   * only the client and the Miku of that visit read it. The admin reads it only on a disputed
--     visit, like the evidence, because it may matter for the decision;
--   * a message is written only through dergo_mesazhin() and is never changed or deleted from the
--     app. It is deleted with its visit (the 90 days of the privacy notice, or the account).

-- 1 · The table ----------------------------------------------------------------------------------
create table if not exists public.mesazhet (
  id uuid primary key default gen_random_uuid(),
  vizita_id uuid not null references public.vizitat (id) on delete cascade,
  derguesi_id uuid not null references auth.users (id) on delete cascade,
  nga text not null check (nga in ('klient', 'miku')), -- which side of the visit wrote it
  teksti text not null check (char_length(btrim(teksti)) between 1 and 500),
  krijuar_at timestamptz not null default now(),
  lexuar_at timestamptz -- when the other side opened it
);

create index if not exists mesazhet_vizita_idx on public.mesazhet (vizita_id, krijuar_at);
create index if not exists mesazhet_palexuar_idx on public.mesazhet (vizita_id) where lexuar_at is null;

alter table public.mesazhet enable row level security;
revoke all on public.mesazhet from anon, authenticated;
grant select on public.mesazhet to authenticated;
-- No insert, update or delete grant: only the functions below write.

-- 2 · Who is who, and when it is open --------------------------------------------------------------

-- The side of the signed-in user on a visit a Miku has accepted: 'klient', 'miku', or null for
-- anyone else. (In the prototype one account can switch roles and be both: then the role decides.)
create or replace function public.ana_ime_ne_vizite(vid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
      when v.pronari_id = (select auth.uid()) and v.miku_id = (select auth.uid())
        then case when public.roli_im() = 'miku' then 'miku' else 'klient' end
      when v.pronari_id = (select auth.uid()) then 'klient'
      when v.miku_id = (select auth.uid()) then 'miku'
    end
  from public.vizitat v
  where v.id = vid and v.miku_id is not null and v.statusi <> 'kerkuar'
$$;

-- Can a message still be sent on this visit?
create or replace function public.biseda_e_hapur(vid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select v.miku_id is not null and (
        v.statusi in ('pranuar', 'vizita', 'raporti_gati')
        or (v.statusi = 'miratuar' and v.vendosur_at > now() - interval '48 hours')
        or (v.statusi = 'kundershtuar' and v.shqyrtuar_at is null)
      )
    from public.vizitat v
    where v.id = vid
  ), false)
$$;

revoke all on function public.ana_ime_ne_vizite(uuid) from public, anon;
revoke all on function public.biseda_e_hapur(uuid) from public, anon, authenticated;
grant execute on function public.ana_ime_ne_vizite(uuid) to authenticated;

drop policy if exists "klienti and miku read mesazhet" on public.mesazhet;
create policy "klienti and miku read mesazhet"
  on public.mesazhet for select to authenticated
  using (public.ana_ime_ne_vizite(vizita_id) is not null);

drop policy if exists "admin reads mesazhet of disputed vizitat" on public.mesazhet;
create policy "admin reads mesazhet of disputed vizitat"
  on public.mesazhet for select to authenticated
  using (
    (select public.roli_im()) = 'admin'
    and exists (select 1 from public.vizitat v where v.id = mesazhet.vizita_id and v.statusi = 'kundershtuar')
  );

-- 3 · Writing and reading --------------------------------------------------------------------------

-- Sends one message and returns its id.
-- Errors: 28000 nobody is signed in, 42501 not a side of this visit, 22023 the text is empty or too
-- long, 55000 the chat is closed, 54000 too many messages in a short time.
create or replace function public.dergo_mesazhin(vid uuid, teksti text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  ana text;
  t text := btrim(coalesce(dergo_mesazhin.teksti, ''), E' \n\r\t');
  nr uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  ana := public.ana_ime_ne_vizite(vid);
  if ana is null then
    raise exception 'Bisedën e shohin vetëm klienti dhe Miku i kësaj vizite.' using errcode = '42501';
  end if;
  if char_length(t) not between 1 and 500 then
    raise exception 'Mesazhi: 1 deri në 500 shkronja.' using errcode = '22023';
  end if;
  if not public.biseda_e_hapur(vid) then
    raise exception 'Biseda është mbyllur. Tani vetëm lexohet.' using errcode = '55000';
  end if;
  if (select count(*) from public.mesazhet m
      where m.derguesi_id = (select auth.uid()) and m.krijuar_at > now() - interval '5 minutes') >= 20 then
    raise exception 'Shumë mesazhe për pak kohë. Provo përsëri pas pak minutash.' using errcode = '54000';
  end if;
  insert into public.mesazhet (vizita_id, derguesi_id, nga, teksti)
  values (vid, (select auth.uid()), ana, t)
  returning id into nr;
  return nr;
end;
$$;

-- Marks the other side's messages on a visit as read. The admin reads without marking anything.
create or replace function public.sheno_mesazhet_e_lexuara(vid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ana text := public.ana_ime_ne_vizite(vid);
begin
  if ana is null then return; end if;
  update public.mesazhet m
     set lexuar_at = now()
   where m.vizita_id = vid and m.nga <> ana and m.lexuar_at is null;
end;
$$;

-- For the screen: is the chat open, and until when after an approval (null: no end set yet).
create or replace function public.gjendja_e_bisedes(vid uuid)
returns table (hapur boolean, mbyllet_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select public.biseda_e_hapur(v.id),
         case when v.statusi = 'miratuar' then v.vendosur_at + interval '48 hours' end
  from public.vizitat v
  where v.id = vid
    and (public.ana_ime_ne_vizite(v.id) is not null
         or (public.roli_im() = 'admin' and v.statusi = 'kundershtuar'))
$$;

revoke all on function public.dergo_mesazhin(uuid, text) from public, anon;
revoke all on function public.sheno_mesazhet_e_lexuara(uuid) from public, anon;
revoke all on function public.gjendja_e_bisedes(uuid) from public, anon;
grant execute on function public.dergo_mesazhin(uuid, text) to authenticated;
grant execute on function public.sheno_mesazhet_e_lexuara(uuid) to authenticated;
grant execute on function public.gjendja_e_bisedes(uuid) to authenticated;

-- 4 · The push -------------------------------------------------------------------------------------

-- Tells the other side "a new message", never its text (the phone may lie on a table).
create or replace function public.njofto_mesazhin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.vizitat;
begin
  select * into v from public.vizitat where id = new.vizita_id;
  if new.nga = 'miku' then
    perform public.dergo_njoftimin(v.pronari_id, 'mesazh_nga_miku', v);
  else
    perform public.dergo_njoftimin(v.miku_id, 'mesazh_nga_klienti', v);
  end if;
  return null;
exception when others then
  -- supabase/njoftimet.sql is not run yet: the message is saved, only without a push
  return null;
end;
$$;

revoke all on function public.njofto_mesazhin() from public, anon, authenticated;

drop trigger if exists mesazhet_njoftimi on public.mesazhet;
create trigger mesazhet_njoftimi
  after insert on public.mesazhet
  for each row execute function public.njofto_mesazhin();

-- 5 · Live -----------------------------------------------------------------------------------------

-- Supabase Realtime sends new messages to the open chat; it checks the policies above for each reader.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mesazhet'
     ) then
    alter publication supabase_realtime add table public.mesazhet;
  end if;
end;
$$;

-- Check after running (should say: biseda_gati):
select 'biseda_gati' as rezultati
where to_regprocedure('public.dergo_mesazhin(uuid, text)') is not null
  and (select relrowsecurity from pg_class where oid = 'public.mesazhet'::regclass);
