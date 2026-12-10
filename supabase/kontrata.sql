-- Urëza: the changes from the lawyer's draft of the three-party contract (28 Nov 2026).
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it LAST, after every other Urëza file (pronat.sql ... raportet.sql). It replaces:
--   * the policy "miku adds deshmite" of deshmia.sql,
--   * the policy "miku sends vizita" of deshmia.sql and raportet.sql,
--   * the function vendos_raportin() of raporti.sql,
--   * the function shqyrto_rastin() of admini.sql (new arguments),
--   * the function kontrata_e_vizites() of besimi.sql,
-- so after running any of those files again, run this one again too.
--
-- What it adds:
--   1. A unique contract number per visit (shown as "Ref.: 0001/2026"), art. 19.4 of the draft.
--   2. The visited person's own consent on a visit to a parent (art. 11): the Miku records on site
--      whether the person agrees to the visit, the photos and the voice note. Without "po" no photo
--      or voice note can be added; with "jo" the Miku stops and sends a report with the GPS only.
--   3. The client objects to a report within 48 hours of receiving it (art. 14.2).
--   4. The admin closes a dispute with one of the outcomes of art. 14.5: approve the report, repeat
--      the visit free, full or partial refund, or another solution agreed by the parties.
--   5. The parties' data the draft lists (art. 1.2 and 1.3): the country of residence, the address
--      and the personal number. Optional in the prototype (it uses synthetic data only); when
--      filled in on Profili, it appears in the contract, to the parties of that visit only.

-- 1 · The contract number ------------------------------------------------------------------
create sequence if not exists public.kontrata_nr_seq;
-- the default runs as the client who inserts the request, so they need the sequence
grant usage on sequence public.kontrata_nr_seq to authenticated;

-- (a volatile default numbers the existing rows too, one by one)
alter table public.vizitat add column if not exists kontrata_nr bigint default nextval('public.kontrata_nr_seq');
alter table public.vizitat alter column kontrata_nr set default nextval('public.kontrata_nr_seq');
update public.vizitat set kontrata_nr = nextval('public.kontrata_nr_seq') where kontrata_nr is null;
alter table public.vizitat alter column kontrata_nr set not null;
alter table public.vizitat drop constraint if exists vizitat_kontrata_nr_key;
alter table public.vizitat add constraint vizitat_kontrata_nr_key unique (kontrata_nr);
-- Nobody gets an insert or update grant on kontrata_nr: only the default sets it.

-- 2 · The visited person's consent ---------------------------------------------------------
alter table public.vizitat add column if not exists pelqimi_vizituarit text;
alter table public.vizitat add column if not exists pelqimi_vizituarit_at timestamptz;

alter table public.vizitat drop constraint if exists vizitat_pelqimi_vizituarit_check;
alter table public.vizitat add constraint vizitat_pelqimi_vizituarit_check check (
  (pelqimi_vizituarit is null or pelqimi_vizituarit in ('po', 'jo'))
  and (pelqimi_vizituarit is null) = (pelqimi_vizituarit_at is null)
  and (pelqimi_vizituarit is null or lloji = 'kujdes')
);
-- Nobody gets an update grant on these columns: only shenoj_pelqimin() writes them.

-- pajtohet = true : the person agrees to the visit, the photos and the voice note ('po')
-- pajtohet = false: the person refuses ('jo'); the Miku respects it and tells the client
-- It can be changed while the visit has no photo and no voice note yet (a wrong tap), not after.
-- (A visit that already had photos before this file was run can still record it the first time.)
-- Returns the time it was recorded (the server's clock).
-- Errors: 28000 nobody is signed in, P0002 not the Miku of a visit to a parent that is going on,
--         55000 photos or a voice note were already added.
create or replace function public.shenoj_pelqimin(vid uuid, pajtohet boolean)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  koha timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if exists (select 1 from public.deshmite d where d.vizita_id = vid and d.lloji in ('foto', 'zeri'))
     and exists (select 1 from public.vizitat v where v.id = vid and v.pelqimi_vizituarit is not null) then
    raise exception 'Pëlqimi nuk ndryshohet më: vizita ka foto ose zë.' using errcode = '55000';
  end if;

  update public.vizitat v
     set pelqimi_vizituarit = case when pajtohet then 'po' else 'jo' end,
         pelqimi_vizituarit_at = now()
   where v.id = vid
     and v.miku_id = (select auth.uid())
     and v.statusi = 'vizita'
     and v.lloji = 'kujdes'
  returning v.pelqimi_vizituarit_at into koha;

  if not found then
    raise exception 'Kjo nuk është një vizitë te prindërit që po e bën ti.' using errcode = 'P0002';
  end if;
  return koha;
end;
$$;

revoke all on function public.shenoj_pelqimin(uuid, boolean) from public, anon;
grant execute on function public.shenoj_pelqimin(uuid, boolean) to authenticated;

-- Photos and voice notes of a visit to a parent only after the person said yes.
drop policy if exists "miku adds deshmite" on public.deshmite;
create policy "miku adds deshmite"
  on public.deshmite for insert to authenticated
  with check (
    exists (
      select 1 from public.vizitat v
      where v.id = deshmite.vizita_id
        and v.miku_id = (select auth.uid())
        and v.statusi = 'vizita'
        and (deshmite.lloji = 'gps' or v.lloji <> 'kujdes' or v.pelqimi_vizituarit = 'po')
    )
  );

-- Enough evidence to send the visit:
--   * a property inspection: GPS and a photo (the voice note is optional since 11 Dec 2026);
--   * a visit to a parent who agreed: the same;
--   * a visit to a parent who refused: the GPS only (the Miku was there and stopped).
create or replace function public.deshmia_mjafton(vid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when v.lloji <> 'kujdes' then public.deshmia_e_plote(v.id)
    when v.pelqimi_vizituarit = 'po' then public.deshmia_e_plote(v.id)
    when v.pelqimi_vizituarit = 'jo' then exists (
      select 1 from public.deshmite d where d.vizita_id = v.id and d.lloji = 'gps')
    else false
  end
  from public.vizitat v
  where v.id = vid
$$;

revoke all on function public.deshmia_mjafton(uuid) from public, anon;
grant execute on function public.deshmia_mjafton(uuid) to authenticated;

drop policy if exists "miku sends vizita" on public.vizitat;
create policy "miku sends vizita"
  on public.vizitat for update to authenticated
  using (miku_id = (select auth.uid()) and statusi = 'vizita')
  with check (
    miku_id = (select auth.uid())
    and statusi = 'raporti_gati'
    and coalesce(public.deshmia_mjafton(id), false)
    and public.raporti_i_shkruar(id)
  );

-- 3 · The client's decision, with 48 hours to object ---------------------------------------
-- The 48 hours count from derguar_at, so it must be the server's clock, not the Miku's phone:
-- set when the visit is sent, and never moved afterwards.
create or replace function public.vizitat_koha_e_dergimit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.statusi = 'raporti_gati' and old.statusi is distinct from 'raporti_gati' then
    new.derguar_at := now();
  else
    new.derguar_at := old.derguar_at;
  end if;
  return new;
end;
$$;

drop trigger if exists vizitat_koha_e_dergimit on public.vizitat;
create trigger vizitat_koha_e_dergimit
  before update on public.vizitat
  for each row execute function public.vizitat_koha_e_dergimit();

-- The same as in raporti.sql, plus: an objection only within 48 hours of derguar_at (when the
-- Miku sent the report). Approving stays possible at any time.
-- Errors: 22023 the reason is missing, too short or too long, or the 48 hours have passed;
--         P0002 the visit is not waiting for a decision, or it is not the caller's; 28000.
create or replace function public.vendos_raportin(vid uuid, miratuar boolean, arsyeja text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  arsyeja_e_pastruar text := nullif(btrim(arsyeja), '');
  statusi_i_ri text;
  derguar timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari për ta vendosur raportin.' using errcode = '28000';
  end if;

  select v.derguar_at into derguar
    from public.vizitat v
   where v.id = vid and v.pronari_id = (select auth.uid()) and v.statusi = 'raporti_gati';
  if not found then
    raise exception 'Ky raport nuk është gati për vendim, ose nuk është i yti.' using errcode = 'P0002';
  end if;

  if miratuar then
    statusi_i_ri := 'miratuar';
    arsyeja_e_pastruar := null;
  else
    statusi_i_ri := 'kundershtuar';
    if derguar is not null and now() > derguar + interval '48 hours' then
      raise exception 'Afati prej 48 orësh për kundërshtim ka kaluar. Mund ta miratosh raportin, ose të shkruash te ekipi i Urëzës.' using errcode = '22023';
    end if;
    if arsyeja_e_pastruar is null or char_length(arsyeja_e_pastruar) < 10 then
      raise exception 'Shkruaj pse e kundërshton raportin (të paktën 10 shkronja).' using errcode = '22023';
    end if;
    if char_length(arsyeja_e_pastruar) > 500 then
      raise exception 'Arsyeja është shumë e gjatë (më së shumti 500 shkronja).' using errcode = '22023';
    end if;
  end if;

  update public.vizitat v
     set statusi = statusi_i_ri,
         vendosur_at = now(),
         arsyeja = arsyeja_e_pastruar
   where v.id = vid
     and v.pronari_id = (select auth.uid())
     and v.statusi = 'raporti_gati';

  if not found then
    raise exception 'Ky raport nuk është gati për vendim, ose nuk është i yti.' using errcode = 'P0002';
  end if;

  return statusi_i_ri;
end;
$$;

revoke all on function public.vendos_raportin(uuid, boolean, text) from public, anon;
grant execute on function public.vendos_raportin(uuid, boolean, text) to authenticated;

-- 4 · The admin's outcome of a dispute -----------------------------------------------------
-- The old values stay valid for cases closed before this file:
--   'klienti' (the client was right) and 'miku' (the report stands).
-- The new ones (art. 14.5):
--   'miratim'            the report is approved
--   'perseritje'         the visit is repeated free
--   'rimbursim_plote'    full refund
--   'rimbursim_pjesshem' partial refund
--   'tjeter'             another solution agreed by the parties (the note says which)
alter table public.vizitat drop constraint if exists vizitat_vendimi_adminit_check;
alter table public.vizitat add constraint vizitat_vendimi_adminit_check check (
  vendimi_adminit is null or vendimi_adminit in (
    'klienti', 'miku', 'miratim', 'perseritje', 'rimbursim_plote', 'rimbursim_pjesshem', 'tjeter'
  )
);

drop function if exists public.shqyrto_rastin(uuid, boolean, text);

-- Errors: 28000 nobody is signed in, 42501 not an admin, 22023 an unknown outcome or a note that
--         is too short or too long, P0002 the visit is not a disputed case that is still open.
create or replace function public.shqyrto_rastin(vid uuid, zgjidhja text, shenimi text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  shenimi_i_pastruar text := nullif(btrim(shenimi), '');
  koha timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini mund ta shqyrtojë një rast.' using errcode = '42501';
  end if;
  if zgjidhja is null or zgjidhja not in ('miratim', 'perseritje', 'rimbursim_plote', 'rimbursim_pjesshem', 'tjeter') then
    raise exception 'Zgjidh një nga zgjidhjet e rastit.' using errcode = '22023';
  end if;
  if shenimi_i_pastruar is null or char_length(shenimi_i_pastruar) < 10 then
    raise exception 'Shkruaj shënimin e vendimit (të paktën 10 shkronja).' using errcode = '22023';
  end if;
  if char_length(shenimi_i_pastruar) > 500 then
    raise exception 'Shënimi është shumë i gjatë (më së shumti 500 shkronja).' using errcode = '22023';
  end if;

  update public.vizitat v
     set shqyrtuar_at = now(),
         vendimi_adminit = zgjidhja,
         shenimi_adminit = shenimi_i_pastruar
   where v.id = vid
     and v.statusi = 'kundershtuar'
     and v.shqyrtuar_at is null
  returning v.shqyrtuar_at into koha;

  if not found then
    raise exception 'Ky rast nuk pret shqyrtim: ndoshta u shqyrtua tashmë.' using errcode = 'P0002';
  end if;
  return koha;
end;
$$;

revoke all on function public.shqyrto_rastin(uuid, text, text) from public, anon;
grant execute on function public.shqyrto_rastin(uuid, text, text) to authenticated;

-- 5 · The parties' optional data -----------------------------------------------------------
alter table public.profiles add column if not exists shteti text;
alter table public.profiles add column if not exists adresa text;
alter table public.profiles add column if not exists nr_personal text;

alter table public.profiles drop constraint if exists profiles_shteti_check;
alter table public.profiles add constraint profiles_shteti_check
  check (shteti is null or char_length(shteti) between 2 and 60);
alter table public.profiles drop constraint if exists profiles_adresa_check;
alter table public.profiles add constraint profiles_adresa_check
  check (adresa is null or char_length(adresa) between 5 and 150);
-- the personal number of the Republic of Kosovo has 10 digits
alter table public.profiles drop constraint if exists profiles_nr_personal_check;
alter table public.profiles add constraint profiles_nr_personal_check
  check (nr_personal is null or nr_personal ~ '^[0-9]{10}$');

-- Everyone edits only their own row ("own profile update" in profili.sql) and reads only their
-- own row ("own profile read" in roli.sql); the other party sees these fields only through the
-- contract below.
grant update (shteti, adresa, nr_personal) on public.profiles to authenticated;

-- 6 · The contract, as all parties read it -------------------------------------------------
-- The same as in besimi.sql, plus the contract number, the day of the request, the visited
-- person's consent and the parties' optional data. The personal data of one party goes only to
-- the other party of the visit and to the admin of a dispute, never to a Miku who is only reading
-- an open request before accepting it.
create or replace function public.kontrata_e_vizites(vid uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'vizita_id', v.id,
    'kontrata_nr', v.kontrata_nr,
    'krijuar_at', v.created_at,
    'lloji', v.lloji,
    'data', v.data_vizites,
    'udhezime', v.udhezime,
    'statusi', v.statusi,
    'prona_emri', p.emri,
    'prona_vendi', p.vendi,
    'klienti_emri', k.emri,
    'pelqimi_at', v.pelqimi_at,
    'kushtet_versioni', v.kushtet_versioni,
    'miku_emri', coalesce(v.miku_emri, m.emri),
    'miku_lloji', m.miku_lloji,
    'miku_biznesi', m.miku_biznesi,
    'miku_nrb', m.miku_nrb,
    'miku_verifikuar_at', m.verifikuar_at,
    'kontrata_versioni', v.kontrata_versioni,
    'kontrata_pranuar_at', v.kontrata_pranuar_at,
    'pelqimi_vizituarit', v.pelqimi_vizituarit,
    'pelqimi_vizituarit_at', v.pelqimi_vizituarit_at,
    'klienti_shteti', case when pala then k.shteti end,
    'klienti_adresa', case when pala then k.adresa end,
    'klienti_nr_personal', case when pala then k.nr_personal end,
    'miku_shteti', case when pala then m.shteti end,
    'miku_adresa', case when pala then m.adresa end,
    'miku_nr_personal', case when pala then m.nr_personal end
  )
  from public.vizitat v
  join public.pronat p on p.id = v.prona_id
  left join public.profiles k on k.id = v.pronari_id
  left join public.profiles m on m.id = (
    case
      when v.miku_id is not null then v.miku_id
      when v.statusi = 'kerkuar' and public.miku_i_verifikuar() then (select auth.uid())
    end
  )
  cross join lateral (
    select (
      v.pronari_id = (select auth.uid())
      or v.miku_id = (select auth.uid())
      or (public.roli_im() = 'admin' and v.statusi = 'kundershtuar')
    ) as pala
  ) x
  where v.id = vid
    and (
      v.pronari_id = (select auth.uid())
      or v.miku_id = (select auth.uid())
      or (v.statusi = 'kerkuar' and public.miku_i_verifikuar())
      or (public.roli_im() = 'admin' and v.statusi = 'kundershtuar')
    )
$$;

revoke all on function public.kontrata_e_vizites(uuid) from public, anon;
grant execute on function public.kontrata_e_vizites(uuid) to authenticated;
