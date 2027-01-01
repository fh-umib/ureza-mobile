-- Urëza: what a Miku may change on a visit, closed tightly (found in the full check of 1 Jan 2027).
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/kontrata.sql and supabase/paketat.sql, and again after either.
--
-- The app never did any of this, but somebody calling the server directly, as the Miku of a visit,
-- could change its day, its owner or the written reason: Supabase gives a new table every right by
-- default, and only the insert right had been taken back. A request could also skip a step, and a
-- visit could be asked for a day that has passed.

-- 1 · Only the columns of the Miku's three steps (accept, start, send) -----------------------------
revoke update on public.vizitat from anon, authenticated;
grant update (statusi, miku_id, miku_emri, pranuar_at, filluar_at, derguar_at, kontrata_versioni, kontrata_pranuar_at)
  on public.vizitat to authenticated;

-- 2 · Only the next step, in order -----------------------------------------------------------------
-- The policies say who may write; each one alone is right, but Postgres joins them with "or", so a
-- visit could also stay where it is or jump. The functions of the server (the client's decision,
-- the admin's outcome, the consent) run as their owner and are not limited here.
create or replace function public.vizitat_hapi_tjeter()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;
  if (old.statusi, new.statusi) not in (('kerkuar', 'pranuar'), ('pranuar', 'vizita'), ('vizita', 'raporti_gati')) then
    raise exception 'Kjo vizitë nuk mund të kalojë në këtë gjendje.' using errcode = '42501';
  end if;
  if old.statusi <> 'kerkuar' then
    -- accepted once: who accepted, when, and which contract stay as they were
    new.miku_id := old.miku_id;
    new.miku_emri := old.miku_emri;
    new.pranuar_at := old.pranuar_at;
    new.kontrata_versioni := old.kontrata_versioni;
    new.kontrata_pranuar_at := old.kontrata_pranuar_at;
  end if;
  return new;
end;
$$;

drop trigger if exists vizitat_hapi_tjeter on public.vizitat;
create trigger vizitat_hapi_tjeter
  before update on public.vizitat
  for each row execute function public.vizitat_hapi_tjeter();

-- 3 · Never a visit for a day that has passed ------------------------------------------------------
-- One day of room: in America it can still be yesterday while it is already today in Kosovo.
create or replace function public.vizitat_dita()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.data_vizites < (now() at time zone 'Europe/Belgrade')::date - 1 then
    raise exception 'Kjo ditë ka kaluar. Zgjidh një ditë tjetër.' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists vizitat_dita on public.vizitat;
create trigger vizitat_dita
  before insert on public.vizitat
  for each row execute function public.vizitat_dita();

select 'mbrojtja_gati' as rezultati;
