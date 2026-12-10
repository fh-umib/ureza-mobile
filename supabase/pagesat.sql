-- Urëza: the payments made outside the app, recorded by the admin. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/kontrata.sql (it uses kontrata_nr and the admin's outcomes).
--
-- In the prototype the money moves outside the app (cash or a bank transfer), until Urëza works
-- with an authorised payment provider. So the admin writes down what happened:
--   klienti_pagoi   the client paid for the visit (15 €; 14 € / 13 € in a package, 20 € urgent:
--                   paketat.sql)
--   miku_u_pagua    the Miku received their part (12 €, 16 € on an urgent visit, 6 € on a
--                   client's first visit of 10 €)
--   rimbursim       the client got money back (after a dispute, or a visit that did not happen)
-- A record is never changed or deleted: a wrong one is cancelled with a reason, and the history
-- stays. The admin sees, for the visits that have a Miku, only what paying needs: the contract
-- number, date, kind, status, the admin's outcome and the two names. Never the property, the
-- report or the evidence.
-- The client reads the payment and the refund of their own visits; the Miku reads their own pay.

-- 1 · The table -----------------------------------------------------------------------------
create table if not exists public.pagesat (
  id bigint generated always as identity primary key,
  -- a visit's account can be deleted; the money record stays, with the contract number
  vizita_id uuid references public.vizitat (id) on delete set null,
  kontrata_nr bigint not null,
  lloji text not null check (lloji in ('klienti_pagoi', 'miku_u_pagua', 'rimbursim')),
  shuma numeric(6, 2) not null check (shuma > 0 and shuma <= 15),
  menyra text not null check (menyra in ('cash', 'banke', 'tjeter')),
  paguar_me date not null,
  shenimi text check (shenimi is null or char_length(shenimi) between 1 and 200),
  regjistruar_at timestamptz not null default now(),
  regjistruar_nga uuid references auth.users (id) on delete set null,
  anuluar_at timestamptz,
  anuluar_arsyeja text,
  constraint pagesat_anulimi check (
    (anuluar_at is null and anuluar_arsyeja is null)
    or (anuluar_at is not null and char_length(anuluar_arsyeja) between 10 and 200)
  ),
  constraint pagesat_shuma_e_mikut check (lloji <> 'miku_u_pagua' or shuma <= 16)
);

-- The urgent visit (paketat.sql) raised the highest amounts: 20 € a visit, 16 € to the Miku.
alter table public.pagesat drop constraint if exists pagesat_shuma_check;
alter table public.pagesat add constraint pagesat_shuma_check check (shuma > 0 and shuma <= 20);
alter table public.pagesat drop constraint if exists pagesat_shuma_e_mikut;
alter table public.pagesat add constraint pagesat_shuma_e_mikut check (lloji <> 'miku_u_pagua' or shuma <= 16);

-- One record of each kind per visit (a cancelled one does not count).
create unique index if not exists pagesat_nje_per_lloj
  on public.pagesat (vizita_id, lloji)
  where anuluar_at is null;

create index if not exists pagesat_vizita on public.pagesat (vizita_id);

alter table public.pagesat enable row level security;
revoke all on public.pagesat from anon, authenticated;
grant select on public.pagesat to authenticated;
-- No insert, update or delete grant: only the functions below write.

drop policy if exists "admin reads pagesat" on public.pagesat;
create policy "admin reads pagesat"
  on public.pagesat for select to authenticated
  using ((select public.roli_im()) = 'admin');

drop policy if exists "client reads own payments" on public.pagesat;
create policy "client reads own payments"
  on public.pagesat for select to authenticated
  using (
    lloji in ('klienti_pagoi', 'rimbursim')
    and exists (select 1 from public.vizitat v where v.id = vizita_id and v.pronari_id = (select auth.uid()))
  );

drop policy if exists "miku reads own pay" on public.pagesat;
create policy "miku reads own pay"
  on public.pagesat for select to authenticated
  using (
    lloji = 'miku_u_pagua'
    and exists (select 1 from public.vizitat v where v.id = vizita_id and v.miku_id = (select auth.uid()))
  );

-- The price of each visit (paketat.sql sets it; added here too, so this file works on its own).
alter table public.vizitat add column if not exists cmimi numeric(6, 2) not null default 15;
alter table public.vizitat add column if not exists urgjente boolean not null default false;

-- 2 · The visits to be paid, for the admin -----------------------------------------------------
-- Every visit a Miku has accepted, and any visit that already has a payment, newest first, with
-- its price. Errors: 42501 the caller is not an admin.
-- (Dropped first: the price column changed what it returns.)
drop function if exists public.vizitat_per_pagesa();

create or replace function public.vizitat_per_pagesa()
returns table (
  vizita_id uuid,
  kontrata_nr bigint,
  krijuar_at timestamptz,
  lloji text,
  data_vizites date,
  statusi text,
  vendimi_adminit text,
  shqyrtuar_at timestamptz,
  klienti_emri text,
  miku_id uuid,
  miku_emri text,
  cmimi numeric,
  urgjente boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini i sheh pagesat.' using errcode = '42501';
  end if;
  return query
    select v.id, v.kontrata_nr, v.created_at, v.lloji, v.data_vizites, v.statusi, v.vendimi_adminit, v.shqyrtuar_at,
           k.emri, v.miku_id, coalesce(m.emri, v.miku_emri), v.cmimi, v.urgjente
      from public.vizitat v
      left join public.profiles k on k.id = v.pronari_id
      left join public.profiles m on m.id = v.miku_id
     where v.statusi <> 'kerkuar'
        or exists (select 1 from public.pagesat p where p.vizita_id = v.id)
     order by v.data_vizites desc, v.created_at desc;
end;
$$;

revoke all on function public.vizitat_per_pagesa() from public, anon;
grant execute on function public.vizitat_per_pagesa() to authenticated;

-- 3 · Recording a payment -------------------------------------------------------------------
-- lloji: 'klienti_pagoi' | 'miku_u_pagua' | 'rimbursim'; menyra: 'cash' | 'banke' | 'tjeter'
-- paguar_me: the day the money moved (not in the future).
-- The rules:
--   klienti_pagoi at most the price of the visit (15 €, 14 € / 13 € in a package, 20 € urgent)
--   miku_u_pagua  only once the Miku's pay is certain: the client approved the report, or the
--                 admin closed the dispute with anything but a full refund; at most 12 €
--                 (16 € on an urgent visit)
--   rimbursim     only after the client's payment is recorded, at most what the client paid, and
--                 only when the admin's outcome gives money back, or the visit has not happened
--                 yet (still waiting for, or accepted by, a Miku)
-- Returns the record's id.
-- Errors: 28000 nobody is signed in, 42501 not an admin, 22023 a wrong value or a rule above,
--         P0002 no such visit, 23505 this payment is already recorded.
create or replace function public.shenoj_pagesen(
  vid uuid,
  lloji text,
  shuma numeric,
  menyra text,
  paguar_me date,
  shenimi text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.vizitat%rowtype;
  sot date := (now() at time zone 'Europe/Belgrade')::date;  -- Kosovo's time zone
  shenimi_i_pastruar text := nullif(btrim(shenimi), '');
  paguar numeric;
  id_i_ri bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini i shënon pagesat.' using errcode = '42501';
  end if;
  if lloji is null or lloji not in ('klienti_pagoi', 'miku_u_pagua', 'rimbursim') then
    raise exception 'Zgjidh llojin e pagesës.' using errcode = '22023';
  end if;
  if menyra is null or menyra not in ('cash', 'banke', 'tjeter') then
    raise exception 'Zgjidh si u pagua: cash, bankë ose tjetër.' using errcode = '22023';
  end if;
  if shuma is null or shuma <= 0 or shuma > 20 or shuma <> round(shuma, 2) then
    raise exception 'Shuma duhet të jetë mes 0,01 € dhe 20 €.' using errcode = '22023';
  end if;
  if paguar_me is null or paguar_me > sot then
    raise exception 'Data e pagesës nuk mund të jetë në të ardhmen.' using errcode = '22023';
  end if;
  if shenimi_i_pastruar is not null and char_length(shenimi_i_pastruar) > 200 then
    raise exception 'Shënimi është shumë i gjatë (më së shumti 200 shkronja).' using errcode = '22023';
  end if;

  select * into v from public.vizitat where id = vid for update;
  if not found then
    raise exception 'Kjo vizitë nuk ekziston.' using errcode = 'P0002';
  end if;
  if paguar_me < (v.created_at at time zone 'Europe/Belgrade')::date then
    raise exception 'Data e pagesës është para kërkesës së vizitës.' using errcode = '22023';
  end if;
  if lloji = 'miku_u_pagua' and shuma > (case when v.urgjente then 16 when v.cmimi = 10 then 6 else 12 end) then
    raise exception 'Pjesa e Mikut për këtë vizitë është më së shumti % €.', case when v.urgjente then 16 when v.cmimi = 10 then 6 else 12 end
      using errcode = '22023';
  end if;
  if lloji = 'klienti_pagoi' and shuma > v.cmimi then
    raise exception 'Kjo vizitë kushton % €: pagesa e klientit nuk mund të jetë më shumë.', replace(v.cmimi::text, '.00', '') using errcode = '22023';
  end if;

  if lloji = 'miku_u_pagua' then
    if v.miku_id is null then
      raise exception 'Kjo vizitë nuk ka Mik.' using errcode = '22023';
    end if;
    if not (
      v.statusi = 'miratuar'
      or (v.statusi = 'kundershtuar' and v.shqyrtuar_at is not null
          and v.vendimi_adminit not in ('rimbursim_plote', 'klienti'))
    ) then
      raise exception 'Miku paguhet pasi klienti e miraton raportin, ose pasi admini e mbyll kundërshtimin pa rimbursim të plotë.'
        using errcode = '22023';
    end if;
  end if;

  if lloji = 'rimbursim' then
    select p.shuma into paguar
      from public.pagesat p
     where p.vizita_id = vid and p.lloji = 'klienti_pagoi' and p.anuluar_at is null;
    if paguar is null then
      raise exception 'Shëno së pari pagesën e klientit.' using errcode = '22023';
    end if;
    if shuma > paguar then
      raise exception 'Rimbursimi nuk mund të jetë më shumë se sa pagoi klienti (% €).', paguar using errcode = '22023';
    end if;
    if not (
      v.statusi in ('kerkuar', 'pranuar')
      or (v.statusi = 'kundershtuar' and v.shqyrtuar_at is not null
          and v.vendimi_adminit in ('rimbursim_plote', 'rimbursim_pjesshem', 'klienti', 'tjeter'))
    ) then
      raise exception 'Rimbursimi bëhet pas vendimit të adminit për rimbursim, ose kur vizita ende nuk është bërë.'
        using errcode = '22023';
    end if;
  end if;

  begin
    insert into public.pagesat (vizita_id, kontrata_nr, lloji, shuma, menyra, paguar_me, shenimi, regjistruar_nga)
    values (vid, v.kontrata_nr, lloji, shuma, menyra, paguar_me, shenimi_i_pastruar, (select auth.uid()))
    returning id into id_i_ri;
  exception when unique_violation then
    raise exception 'Kjo pagesë është shënuar tashmë. Anuloje të parën nëse duhet ndryshuar.' using errcode = '23505';
  end;
  return id_i_ri;
end;
$$;

revoke all on function public.shenoj_pagesen(uuid, text, numeric, text, date, text) from public, anon;
grant execute on function public.shenoj_pagesen(uuid, text, numeric, text, date, text) to authenticated;

-- 4 · Cancelling a wrong record (it stays, marked as cancelled, with the reason) ----------------
-- Returns the time of the cancellation.
-- Errors: 28000 nobody is signed in, 42501 not an admin, 22023 the reason is too short or too
--         long, P0002 no such record, or it is cancelled already.
create or replace function public.anulo_pagesen(pid bigint, arsyeja text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  arsyeja_e_pastruar text := nullif(btrim(arsyeja), '');
  koha timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini e anulon një pagesë.' using errcode = '42501';
  end if;
  if arsyeja_e_pastruar is null or char_length(arsyeja_e_pastruar) < 10 then
    raise exception 'Shkruaj arsyen e anulimit (të paktën 10 shkronja).' using errcode = '22023';
  end if;
  if char_length(arsyeja_e_pastruar) > 200 then
    raise exception 'Arsyeja është shumë e gjatë (më së shumti 200 shkronja).' using errcode = '22023';
  end if;

  update public.pagesat p
     set anuluar_at = now(), anuluar_arsyeja = arsyeja_e_pastruar
   where p.id = pid and p.anuluar_at is null
  returning p.anuluar_at into koha;

  if not found then
    raise exception 'Kjo pagesë nuk ekziston ose është anuluar tashmë.' using errcode = 'P0002';
  end if;
  return koha;
end;
$$;

revoke all on function public.anulo_pagesen(bigint, text) from public, anon;
grant execute on function public.anulo_pagesen(bigint, text) to authenticated;
