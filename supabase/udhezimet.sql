-- Urëza: the owner's standing instructions for a property (who has the key, whom to call in an
-- emergency, how much the Miku may let a tradesperson spend). Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/harta.sql (it uses mund_ta_shohe_vendin()).
--
-- Written once per property, read on every visit, so the client does not repeat them each time.
-- They say how to get in, so they follow the rule of the exact position and the photo: the owner,
-- the Miku who accepted a visit of this property (only while it is open), and the admin on a
-- disputed visit. A Miku who only sees an open request does not read them.
-- Never a door code or a password here: the app says so, and the terms say to change a code after
-- the visit. The Miku never repairs or pays: an emergency tradesperson is the owner's own call,
-- paid by the owner outside the app, up to the limit written here (0: ask me first).

-- 1 · The table ----------------------------------------------------------------------------------
create table if not exists public.pronat_udhezimet (
  prona_id uuid primary key references public.pronat (id) on delete cascade,
  celesi text check (celesi is null or char_length(celesi) between 2 and 120),
  kontakti_emri text check (kontakti_emri is null or char_length(kontakti_emri) between 2 and 60),
  kontakti_telefoni text check (kontakti_telefoni is null or kontakti_telefoni ~ '^\+?[0-9 ]{6,20}$'),
  shpenzimi_max int not null default 0 check (shpenzimi_max between 0 and 100),
  shenime text check (shenime is null or char_length(shenime) between 2 and 300),
  perditesuar_at timestamptz not null default now(),
  -- a phone without a name (or the other way round) does not help in an emergency
  constraint pronat_udhezimet_kontakti check ((kontakti_emri is null) = (kontakti_telefoni is null))
);

alter table public.pronat_udhezimet enable row level security;
revoke all on public.pronat_udhezimet from anon, authenticated;
grant select on public.pronat_udhezimet to authenticated;
-- No insert, update or delete grant: only vendos_udhezimet() below writes.

drop policy if exists "who sees the vendi reads the udhezimet" on public.pronat_udhezimet;
create policy "who sees the vendi reads the udhezimet"
  on public.pronat_udhezimet for select to authenticated
  using ((select public.mund_ta_shohe_vendin(prona_id)));

-- 2 · Writing them -------------------------------------------------------------------------------
-- Saves the instructions of one of the caller's properties (empty text counts as nothing). When
-- everything is empty and the limit is 0, the row is removed. Returns the time saved, or null when
-- removed.
-- Errors: 28000 nobody is signed in, 42501 not the owner, 22023 a value is too long or wrong.
create or replace function public.vendos_udhezimet(
  pid uuid,
  celesi text,
  kontakti_emri text,
  kontakti_telefoni text,
  shpenzimi_max int,
  shenime text
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  c text := nullif(btrim(celesi), '');
  ke text := nullif(btrim(kontakti_emri), '');
  kt text := nullif(btrim(kontakti_telefoni), '');
  sh text := nullif(btrim(shenime), '');
  max_ int := coalesce(shpenzimi_max, 0);
  koha timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if not exists (select 1 from public.pronat p where p.id = pid and p.pronari_id = (select auth.uid())) then
    raise exception 'Udhëzimet i shkruan vetëm pronari.' using errcode = '42501';
  end if;
  if c is not null and char_length(c) not between 2 and 120 then
    raise exception 'Çelësi: 2 deri në 120 shkronja.' using errcode = '22023';
  end if;
  if (ke is null) <> (kt is null) then
    raise exception 'Për kontaktin e urgjencës shkruaj edhe emrin, edhe telefonin.' using errcode = '22023';
  end if;
  if ke is not null and char_length(ke) not between 2 and 60 then
    raise exception 'Emri i kontaktit: 2 deri në 60 shkronja.' using errcode = '22023';
  end if;
  if kt is not null and kt !~ '^\+?[0-9 ]{6,20}$' then
    raise exception 'Telefoni: vetëm shifra (dhe + në fillim), 6 deri në 20.' using errcode = '22023';
  end if;
  if max_ not between 0 and 100 then
    raise exception 'Shuma për urgjencë: nga 0 deri në 100 €.' using errcode = '22023';
  end if;
  if sh is not null and char_length(sh) not between 2 and 300 then
    raise exception 'Shënimet: 2 deri në 300 shkronja.' using errcode = '22023';
  end if;

  if c is null and ke is null and sh is null and max_ = 0 then
    delete from public.pronat_udhezimet u where u.prona_id = pid;
    return null;
  end if;

  insert into public.pronat_udhezimet as u (prona_id, celesi, kontakti_emri, kontakti_telefoni, shpenzimi_max, shenime, perditesuar_at)
  values (pid, c, ke, kt, max_, sh, now())
  on conflict (prona_id) do update
    set celesi = excluded.celesi,
        kontakti_emri = excluded.kontakti_emri,
        kontakti_telefoni = excluded.kontakti_telefoni,
        shpenzimi_max = excluded.shpenzimi_max,
        shenime = excluded.shenime,
        perditesuar_at = now()
  returning u.perditesuar_at into koha;
  return koha;
end;
$$;

revoke all on function public.vendos_udhezimet(uuid, text, text, text, int, text) from public, anon;
grant execute on function public.vendos_udhezimet(uuid, text, text, text, int, text) to authenticated;
