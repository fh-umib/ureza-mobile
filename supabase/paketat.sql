-- Urëza: the price of each visit: the monthly package and the urgent visit.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/kontrata.sql, then run supabase/pagesat.sql again (it checks a
-- client's payment against the price of the visit).
--
-- A package is one request that becomes several visits, one month long, with no automatic renewal:
--   'dy'     2 visits, every 2 weeks from the first day, 28 € (14 € a visit)
--   'kater'  4 visits, every week from the first day,    52 € (13 € a visit)
-- The first visit (decided on 10 Dec 2026): a client's first visit, when it is single and not
-- urgent, costs 10 €, 6 € to the Miku and 4 € to Urëza. It is the first when the client has no
-- other visit (a cancelled request is deleted, so it does not count).
--
-- A single visit stays 15 €. The Miku gets 12 € for every visit, in a package too: the discount
-- comes out of Urëza's part (src/lib/kushtet.ts). Every visit keeps its own contract number,
-- consent and status, and any Miku may accept it; each can be cancelled on its own while no
-- Miku has accepted it.
--
-- The urgent visit (decided on December 4): the visit day is today or tomorrow (Kosovo time) and
-- the client asks for it as urgent; it costs 20 €, 16 € to the Miku and 4 € to Urëza (the extra
-- 5 € split like the price, 80/20), so a Miku has a reason to take it at once. A package visit is
-- never urgent.
--
-- The price is never sent by the app: a trigger sets it from the package or the urgency, and a
-- visit can be part of a package only when it is made by kerko_paketen() below. The app may send
-- only `urgjente` (the trigger checks the day).

-- 0 · Urgent ------------------------------------------------------------------------------------
alter table public.vizitat add column if not exists urgjente boolean not null default false;
grant insert (urgjente) on public.vizitat to authenticated;

-- 1 · The columns ------------------------------------------------------------------------------
alter table public.vizitat add column if not exists cmimi numeric(6, 2) not null default 15;
alter table public.vizitat add column if not exists paketa_id uuid;
alter table public.vizitat add column if not exists paketa_lloji text;

alter table public.vizitat drop constraint if exists vizitat_cmimi_check;
alter table public.vizitat add constraint vizitat_cmimi_check check (cmimi in (10, 13, 14, 15, 20));
alter table public.vizitat drop constraint if exists vizitat_paketa_check;
alter table public.vizitat add constraint vizitat_paketa_check check (
  (paketa_id is null and paketa_lloji is null and not urgjente and cmimi in (10, 15))
  or (paketa_id is null and paketa_lloji is null and urgjente and cmimi = 20)
  or (paketa_id is not null and paketa_lloji = 'dy' and not urgjente and cmimi = 14)
  or (paketa_id is not null and paketa_lloji = 'kater' and not urgjente and cmimi = 13)
);

create index if not exists vizitat_paketa_idx on public.vizitat (paketa_id) where paketa_id is not null;

-- Nobody gets an insert or update grant on the price or the package (roli.sql and besimi.sql
-- grant only the request's own columns), so the app can never send them.

-- 2 · The price is set by the server ------------------------------------------------------------
create or replace function public.vizitat_cmimi()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  sot date := (now() at time zone 'Europe/Belgrade')::date;  -- Kosovo's time zone
begin
  if new.paketa_id is null and new.paketa_lloji is null then
    if coalesce(new.urgjente, false) then
      if new.data_vizites is null or new.data_vizites < sot or new.data_vizites > sot + 1 then
        raise exception 'Vizita urgjente është vetëm për sot ose nesër.' using errcode = '22023';
      end if;
      new.cmimi := 20;
    else
      new.urgjente := false;
      -- one request at a time per client, so two requests sent together cannot both be the first
      perform pg_advisory_xact_lock(hashtext('ureza.vizita_e_pare:' || new.pronari_id::text));
      new.cmimi := case
        when exists (select 1 from public.vizitat v where v.pronari_id = new.pronari_id) then 15
        else 10
      end;
    end if;
    return new;
  end if;
  new.urgjente := false; -- a package visit is never urgent
  -- only kerko_paketen() marks its own transaction; a direct insert cannot set this
  if coalesce(current_setting('ureza.paketa', true), '') <> 'po' then
    raise exception 'Paketa kërkohet vetëm përmes kerko_paketen().' using errcode = '42501';
  end if;
  new.cmimi := case new.paketa_lloji when 'dy' then 14 when 'kater' then 13 end;
  return new;
end;
$$;

drop trigger if exists vizitat_cmimi on public.vizitat;
create trigger vizitat_cmimi
  before insert on public.vizitat
  for each row execute function public.vizitat_cmimi();

-- 3 · Asking for a package -----------------------------------------------------------------------
-- Creates the visits of one package for one of the caller's properties and returns them (id, day).
-- It writes the package columns, which the app may not, so it runs as the server (security
-- definer) and checks itself every rule of an ordinary request ("owner requests vizitat",
-- besimi.sql): the property is the caller's, the consent and the terms version are there.
--   paketa       'dy' or 'kater'
--   data_e_pare  the first visit day, today or later (Kosovo time)
-- Errors: 28000 nobody is signed in, 42501 not the caller's property, 22023 a wrong value.
create or replace function public.kerko_paketen(
  pid uuid,
  lloji text,
  data_e_pare date,
  udhezime text,
  paketa text,
  pelqimi_at timestamptz,
  kushtet_versioni text
)
returns table (id uuid, data_vizites date)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  sot date := (now() at time zone 'Europe/Belgrade')::date;
  pa uuid := gen_random_uuid();
  hapi int;
  sa int;
  i int;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if paketa = 'dy' then
    sa := 2; hapi := 14;
  elsif paketa = 'kater' then
    sa := 4; hapi := 7;
  else
    raise exception 'Paketa duhet të jetë ''dy'' ose ''kater''.' using errcode = '22023';
  end if;
  if data_e_pare is null or data_e_pare < sot or data_e_pare > sot + 90 then
    raise exception 'Dita e parë duhet të jetë sot ose brenda 90 ditëve.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.pronat p where p.id = pid and p.pronari_id = (select auth.uid())) then
    raise exception 'Paketa kërkohet vetëm për pronat e tua.' using errcode = '42501';
  end if;
  if kerko_paketen.lloji is null or kerko_paketen.lloji not in ('inspektim', 'kujdes') then
    raise exception 'Zgjidh llojin e vizitës.' using errcode = '22023';
  end if;
  if kerko_paketen.udhezime is null or char_length(btrim(kerko_paketen.udhezime)) not between 10 and 500 then
    raise exception 'Udhëzimet: 10 deri në 500 shkronja.' using errcode = '22023';
  end if;
  if kerko_paketen.pelqimi_at is null or kerko_paketen.kushtet_versioni is null
     or char_length(kerko_paketen.kushtet_versioni) not between 1 and 20 then
    raise exception 'Paketa kërkon pëlqimin dhe kushtet.' using errcode = '22023';
  end if;

  perform set_config('ureza.paketa', 'po', true);
  for i in 0 .. sa - 1 loop
    insert into public.vizitat
      (pronari_id, prona_id, lloji, data_vizites, udhezime, pelqimi_at, kushtet_versioni, paketa_id, paketa_lloji)
    values
      ((select auth.uid()), pid, kerko_paketen.lloji, data_e_pare + i * hapi, btrim(kerko_paketen.udhezime),
       kerko_paketen.pelqimi_at, kerko_paketen.kushtet_versioni, pa, kerko_paketen.paketa);
  end loop;
  perform set_config('ureza.paketa', '', true);

  return query
    select v.id, v.data_vizites from public.vizitat v where v.paketa_id = pa order by v.data_vizites;
end;
$$;

revoke all on function public.kerko_paketen(uuid, text, date, text, text, timestamptz, text) from public, anon;
grant execute on function public.kerko_paketen(uuid, text, date, text, text, timestamptz, text) to authenticated;
