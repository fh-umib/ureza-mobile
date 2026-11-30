-- Urëza: the client rates the Miku after approving a visit (1 to 5 stars and a short comment).
-- Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/raporti.sql (the client's approval) and supabase/roli.sql (miku_id).
--
-- One rating per visit, given once by the client who owns the visit, only after they approved the
-- report. It never changes and is never deleted from the app. The Miku reads the ratings of their
-- own visits (stars and comment, not who wrote it); nobody else reads them.

-- 1 · The table ---------------------------------------------------------------------------
create table if not exists public.vleresimet (
  vizita_id uuid primary key references public.vizitat (id) on delete cascade,
  klient_id uuid not null references auth.users (id) on delete cascade,
  miku_id uuid not null references auth.users (id) on delete cascade,
  yjet smallint not null,
  komenti text,
  krijuar_at timestamptz not null default now()
);

alter table public.vleresimet drop constraint if exists vleresimet_yjet_check;
alter table public.vleresimet add constraint vleresimet_yjet_check check (yjet between 1 and 5);
alter table public.vleresimet drop constraint if exists vleresimet_komenti_check;
alter table public.vleresimet
  add constraint vleresimet_komenti_check check (komenti is null or char_length(komenti) between 3 and 300);

create index if not exists vleresimet_miku_idx on public.vleresimet (miku_id, krijuar_at desc);

-- 2 · Who reads what --------------------------------------------------------------------------
alter table public.vleresimet enable row level security;

revoke all on public.vleresimet from anon, authenticated;
-- klient_id is left out: the Miku sees the stars and the comment, not who wrote them
grant select (vizita_id, miku_id, yjet, komenti, krijuar_at) on public.vleresimet to authenticated;
-- no insert, update or delete grant: the rating is written only through vlereso_mikun() below

drop policy if exists "client reads own vleresimet" on public.vleresimet;
create policy "client reads own vleresimet"
  on public.vleresimet for select to authenticated
  using (klient_id = (select auth.uid()));

drop policy if exists "miku reads vleresimet about them" on public.vleresimet;
create policy "miku reads vleresimet about them"
  on public.vleresimet for select to authenticated
  using (miku_id = (select auth.uid()));

-- 3 · Rating a visit ----------------------------------------------------------------------------
-- security definer: the function checks who is calling, then writes the row with the Miku of the
-- visit (the client never chooses whom they rate) and the server's time.
-- Errors: 28000 nobody is signed in, 22023 stars outside 1–5 or a comment too short or too long,
--         P0002 not the caller's approved visit with a Miku, 23505 the visit is already rated.
create or replace function public.vlereso_mikun(vid uuid, yjet int, komenti text default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  komenti_i_pastruar text := nullif(btrim(komenti), '');
  miku uuid;
  koha timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari për ta vlerësuar vizitën.' using errcode = '28000';
  end if;
  if yjet is null or yjet < 1 or yjet > 5 then
    raise exception 'Zgjidh nga 1 deri në 5 yje.' using errcode = '22023';
  end if;
  if komenti_i_pastruar is not null and char_length(komenti_i_pastruar) < 3 then
    raise exception 'Komenti është shumë i shkurtër (të paktën 3 shkronja).' using errcode = '22023';
  end if;
  if char_length(komenti_i_pastruar) > 300 then
    raise exception 'Komenti është shumë i gjatë (më së shumti 300 shkronja).' using errcode = '22023';
  end if;

  select v.miku_id into miku
    from public.vizitat v
   where v.id = vid
     and v.pronari_id = (select auth.uid())
     and v.statusi = 'miratuar'
     and v.miku_id is not null;
  if miku is null then
    raise exception 'Vlerëson vetëm një vizitë tënden, pasi ta kesh miratuar raportin.' using errcode = 'P0002';
  end if;

  insert into public.vleresimet (vizita_id, klient_id, miku_id, yjet, komenti)
  values (vid, (select auth.uid()), miku, yjet, komenti_i_pastruar)
  on conflict (vizita_id) do nothing
  returning krijuar_at into koha;

  if koha is null then
    raise exception 'Këtë vizitë e ke vlerësuar tashmë.' using errcode = '23505';
  end if;
  return koha;
end;
$$;

revoke all on function public.vlereso_mikun(uuid, int, text) from public, anon;
grant execute on function public.vlereso_mikun(uuid, int, text) to authenticated;
