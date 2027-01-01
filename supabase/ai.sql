-- Urëza: AI help (Claude) with a hard daily budget. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/raportet.sql (the Miku's checklist) and supabase/roli.sql (roli_im()).
--
-- Three helpers, each an Edge Function in supabase/functions/ that calls Claude with the key kept
-- in Supabase secrets (never in the app):
--   raporti-ai  the Miku's comments translated into the client's language + a 3-sentence summary
--   lista-ai    the client's request turned into short checklist points in Albanian for the Miku
--   fotot-ai    advice on the Miku's photos before sending (property visits only, never a block)
--
-- Money: every call first reserves its highest possible cost against the daily limit (4 € for the
-- whole app: 2 € from Flutura and 2 € from Tringa) and is refused when the day is full. After the
-- answer the reservation is replaced by the real cost. The day is counted in Kosovo time.
-- To change the limit later (only here, by hand, like the Admin role):
--   update public.ai_cilesimet set limiti_ditor_euro = 6.00 where id = 1;
-- To switch AI off:  update public.ai_cilesimet set aktiv = false where id = 1;
-- (While it is off, the app hides every AI part and no call can spend money.)

-- 1 · Settings (one row) ------------------------------------------------------------------------
create table if not exists public.ai_cilesimet (
  id smallint primary key default 1 check (id = 1),
  aktiv boolean not null default false, -- switched on by hand on the demo day
  limiti_ditor_euro numeric(6, 2) not null default 4.00 check (limiti_ditor_euro >= 0),
  -- a dollar in euro, for turning Anthropic's prices (in dollars) into euro
  kursi_usd_euro numeric(5, 3) not null default 0.950 check (kursi_usd_euro > 0),
  -- so that one account cannot use up the day alone
  thirrje_ne_dite_per_perdorues integer not null default 30 check (thirrje_ne_dite_per_perdorues >= 0),
  ndryshuar_at timestamptz not null default now()
);

insert into public.ai_cilesimet (id) values (1) on conflict (id) do nothing;

alter table public.ai_cilesimet enable row level security;
revoke all on public.ai_cilesimet from anon, authenticated;
-- no policy and no grant: only the service role (the Edge Functions) and SQL by hand read it

-- 2 · The usage log ---------------------------------------------------------------------------
create table if not exists public.ai_perdorimi (
  id bigint generated always as identity primary key,
  perdoruesi_id uuid not null references auth.users (id) on delete cascade,
  funksioni text not null check (funksioni in ('raporti', 'lista', 'fotot')),
  vizita_id uuid references public.vizitat (id) on delete set null,
  -- rezervuar: waiting for Claude's answer (counts its highest possible cost)
  gjendja text not null default 'rezervuar' check (gjendja in ('rezervuar', 'kryer', 'deshtoi')),
  modeli text,
  tokenat_hyrje integer not null default 0 check (tokenat_hyrje >= 0),
  tokenat_dalje integer not null default 0 check (tokenat_dalje >= 0),
  kosto_euro numeric(8, 4) not null check (kosto_euro >= 0),
  dita date not null default (now() at time zone 'Europe/Belgrade')::date,
  krijuar_at timestamptz not null default now()
);

create index if not exists ai_perdorimi_dita_idx on public.ai_perdorimi (dita);
create index if not exists ai_perdorimi_perdoruesi_idx on public.ai_perdorimi (perdoruesi_id, dita);

alter table public.ai_perdorimi enable row level security;
revoke all on public.ai_perdorimi from anon, authenticated;
-- no policy and no grant: written only by the Edge Functions; the admin reads the sum below

-- 3 · Reserve, then close --------------------------------------------------------------------
-- Called only by the Edge Functions (service role). One call at a time (a lock), so two phones at
-- the same second cannot both fit into the last cents of the day.
-- Errors: P0001 with the reason in the message: 'ai_joaktive', 'ai_buxheti', 'ai_perdoruesi'.
create or replace function public.ai_rezervo(perdoruesi uuid, funksioni text, vizita uuid, kosto_max numeric)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.ai_cilesimet;
  sot date := (now() at time zone 'Europe/Belgrade')::date;
  shpenzuar numeric;
  thirrje integer;
  id_i_ri bigint;
begin
  perform pg_advisory_xact_lock(hashtext('ureza_ai_buxheti'));

  select * into c from public.ai_cilesimet where id = 1;
  if c.id is null or not c.aktiv then
    raise exception 'ai_joaktive';
  end if;

  select coalesce(sum(p.kosto_euro), 0) into shpenzuar from public.ai_perdorimi p where p.dita = sot;
  if shpenzuar + kosto_max > c.limiti_ditor_euro then
    raise exception 'ai_buxheti';
  end if;

  select count(*) into thirrje from public.ai_perdorimi p where p.dita = sot and p.perdoruesi_id = perdoruesi;
  if thirrje >= c.thirrje_ne_dite_per_perdorues then
    raise exception 'ai_perdoruesi';
  end if;

  insert into public.ai_perdorimi (perdoruesi_id, funksioni, vizita_id, kosto_euro, dita)
  values (perdoruesi, funksioni, vizita, kosto_max, sot)
  returning id into id_i_ri;
  return id_i_ri;
end;
$$;

-- After Claude answered (or failed): the real tokens and cost replace the reservation. A null cost
-- keeps the reserved amount (a failure where nobody knows whether Anthropic billed it).
create or replace function public.ai_mbyll(rid bigint, ok boolean, modeli text, hyrje integer, dalje integer, kosto numeric)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_perdorimi
     set gjendja = case when ok then 'kryer' else 'deshtoi' end,
         modeli = ai_mbyll.modeli,
         tokenat_hyrje = greatest(coalesce(hyrje, 0), 0),
         tokenat_dalje = greatest(coalesce(dalje, 0), 0),
         kosto_euro = case when kosto is null then kosto_euro else greatest(kosto, 0) end
   where id = rid and gjendja = 'rezervuar';
$$;

-- The Edge Functions use it to turn dollars into euro and to say how much is left today.
create or replace function public.ai_kursi()
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select kursi_usd_euro from public.ai_cilesimet where id = 1;
$$;

revoke all on function public.ai_rezervo(uuid, text, uuid, numeric) from public, anon, authenticated;
revoke all on function public.ai_mbyll(bigint, boolean, text, integer, integer, numeric) from public, anon, authenticated;
revoke all on function public.ai_kursi() from public, anon, authenticated;
grant execute on function public.ai_rezervo(uuid, text, uuid, numeric) to service_role;
grant execute on function public.ai_mbyll(bigint, boolean, text, integer, integer, numeric) to service_role;
grant execute on function public.ai_kursi() to service_role;

-- For the Admin panel: today's spend against the limit (numbers only, no names).
create or replace function public.ai_shpenzimi_sot()
returns table (shpenzuar_euro numeric, limiti_euro numeric, thirrje integer, aktiv boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  if (select public.roli_im()) is distinct from 'admin' then
    raise exception 'Vetëm admini e sheh shpenzimin e AI-së.' using errcode = '42501';
  end if;
  return query
    select coalesce((select sum(p.kosto_euro) from public.ai_perdorimi p where p.dita = sot), 0)::numeric,
           c.limiti_ditor_euro::numeric,
           (select count(*) from public.ai_perdorimi p where p.dita = sot)::integer,
           c.aktiv
      from public.ai_cilesimet c
     where c.id = 1;
end;
$$;

revoke all on function public.ai_shpenzimi_sot() from public, anon;
grant execute on function public.ai_shpenzimi_sot() to authenticated;

-- For the app: is AI switched on? (Only the yes or no, never the limit or the spend.)
-- Off until demo day; then:  update public.ai_cilesimet set aktiv = true where id = 1;
create or replace function public.ai_eshte_aktive()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select aktiv from public.ai_cilesimet where id = 1), false);
$$;

revoke all on function public.ai_eshte_aktive() from public, anon;
grant execute on function public.ai_eshte_aktive() to authenticated;

-- 4 · What the AI wrote -----------------------------------------------------------------------
-- Written only by the Edge Functions. Each row is read by whoever can read its visit: the
-- exists() below runs with the reader's own rights on vizitat, so it follows vizitat's policies
-- (the client, the Miku of the visit, a verified Miku on an open request, the admin on a dispute).

-- The report: one row per visit and language.
create table if not exists public.raportet_ai (
  vizita_id uuid not null references public.vizitat (id) on delete cascade,
  gjuha text not null check (gjuha in ('sq', 'de', 'en')),
  permbledhja text not null check (char_length(permbledhja) between 1 and 1200),
  -- [{ "id": "cati", "teksti": "..." }]: the Miku's comments in this language (empty for Shqip)
  komentet jsonb not null default '[]'::jsonb check (jsonb_typeof(komentet) = 'array'),
  shenimi text not null default '' check (char_length(shenimi) <= 1500),
  -- the time of the Miku's report it was written from; a newer report means a new summary
  raporti_at timestamptz not null,
  modeli text not null,
  krijuar_at timestamptz not null default now(),
  primary key (vizita_id, gjuha)
);

-- The client's request as checklist points for the Miku (always in Albanian).
create table if not exists public.listat_ai (
  vizita_id uuid primary key references public.vizitat (id) on delete cascade,
  -- ["Fotografo ulluqet në anën veriore", ...]
  pikat jsonb not null check (jsonb_typeof(pikat) = 'array' and jsonb_array_length(pikat) between 0 and 6),
  -- what the client asked that is outside a non-medical visit, so the Miku leaves it out
  jashte jsonb not null default '[]'::jsonb check (jsonb_typeof(jashte) = 'array'),
  modeli text not null,
  krijuar_at timestamptz not null default now()
);

-- Advice on the photos, for the Miku only. fotot: the files it looked at (a new photo, a new check).
create table if not exists public.fotot_ai (
  vizita_id uuid primary key references public.vizitat (id) on delete cascade,
  fotot text[] not null,
  -- { "permbledhja": "...", "fotot": [{ "nr": 1, "gjendja": "mire" | "keshille", "keshilla": "..." }],
  --   "derguar": ["<file of photo 1>", ...] }  (a photo over 5 MB is left out of "derguar")
  keshillat jsonb not null check (jsonb_typeof(keshillat) = 'object'),
  modeli text not null,
  krijuar_at timestamptz not null default now()
);

alter table public.raportet_ai enable row level security;
alter table public.listat_ai enable row level security;
alter table public.fotot_ai enable row level security;
revoke all on public.raportet_ai from anon, authenticated;
revoke all on public.listat_ai from anon, authenticated;
revoke all on public.fotot_ai from anon, authenticated;
grant select on public.raportet_ai to authenticated;
grant select on public.listat_ai to authenticated;
grant select on public.fotot_ai to authenticated;
-- no insert, update or delete grant: only the Edge Functions write these (service role)
grant select, insert, update, delete on public.raportet_ai, public.listat_ai, public.fotot_ai to service_role;

drop policy if exists "who reads the vizita reads raportet_ai" on public.raportet_ai;
create policy "who reads the vizita reads raportet_ai"
  on public.raportet_ai for select to authenticated
  using (exists (select 1 from public.vizitat v where v.id = raportet_ai.vizita_id));

drop policy if exists "who reads the vizita reads listat_ai" on public.listat_ai;
create policy "who reads the vizita reads listat_ai"
  on public.listat_ai for select to authenticated
  using (exists (select 1 from public.vizitat v where v.id = listat_ai.vizita_id));

drop policy if exists "miku reads fotot_ai" on public.fotot_ai;
create policy "miku reads fotot_ai"
  on public.fotot_ai for select to authenticated
  using (
    exists (
      select 1 from public.vizitat v
      where v.id = fotot_ai.vizita_id and v.miku_id = (select auth.uid())
    )
  );
