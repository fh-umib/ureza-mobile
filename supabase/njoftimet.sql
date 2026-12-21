-- Urëza: push notifications. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/profili.sql, supabase/besimi.sql and supabase/paketat.sql (it reads the
-- notification settings and the language on profiles, verifikuar_at for the Mikus, and urgjente).
--
-- What it does:
--   * the app saves the phone's Expo push token through regjistro_pajisjen() (and removes it on
--     sign-out through hiq_pajisjen()); nobody reads the tokens from the app;
--   * when a visit changes state, the server sends the push itself, through Expo's push service
--     (https://exp.host/--/api/v2/push/send, with the pg_net extension), in the reader's language:
--       - to the client: a Miku accepted (if "Kur Miku e pranon detyrën" is on), the report is
--         ready (if "Kur raporti është gati" is on);
--       - to the Miku: the client approved or disputed the report;
--       - to the client or the Miku: a new chat message (supabase/biseda.sql), without its text;
--       - to every verified Miku: a new request (one push per request or package, never the
--         client, the place or the instructions: only the kind and the day).
--   * the reminder one day before a visit is a local notification scheduled by the app, not here.
--
-- A push says only what the app already shows to that person, and its data holds only the visit
-- id, so a tap opens the visit. A failure to send never blocks the change of the visit.
-- Works on a real build (the APK) and on iPhone; Android Expo Go has no push since SDK 53.

create extension if not exists pg_net;

-- 1 · The devices ---------------------------------------------------------------------------

create table if not exists public.njoftimet_pajisjet (
  token text primary key check (token like 'ExponentPushToken[%' or token like 'ExpoPushToken[%'),
  user_id uuid not null references auth.users (id) on delete cascade,
  platforma text not null check (platforma in ('ios', 'android')),
  perditesuar_at timestamptz not null default now()
);

create index if not exists njoftimet_pajisjet_user_idx on public.njoftimet_pajisjet (user_id);

-- Only the functions below touch the table.
alter table public.njoftimet_pajisjet enable row level security;
revoke all on public.njoftimet_pajisjet from anon, authenticated;

-- Saves this phone for the signed-in user. A phone that signed in with another account before
-- moves to this one, so a push never reaches the previous account's phone.
create or replace function public.regjistro_pajisjen(p_token text, p_platforma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Duhet të jesh i kyçur.' using errcode = '42501';
  end if;
  insert into public.njoftimet_pajisjet (token, user_id, platforma, perditesuar_at)
  values (p_token, (select auth.uid()), p_platforma, now())
  on conflict (token) do update
    set user_id = excluded.user_id, platforma = excluded.platforma, perditesuar_at = now();
end;
$$;

-- Removes this phone (on sign-out), only if it belongs to the signed-in user.
create or replace function public.hiq_pajisjen(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.njoftimet_pajisjet where token = p_token and user_id = (select auth.uid());
$$;

revoke all on function public.regjistro_pajisjen(text, text) from public, anon;
revoke all on function public.hiq_pajisjen(text) from public, anon;
grant execute on function public.regjistro_pajisjen(text, text) to authenticated;
grant execute on function public.hiq_pajisjen(text) to authenticated;

-- 2 · Sending -------------------------------------------------------------------------------

-- The words of each push, in sq / de / en. Only what that person already sees in the app.
create or replace function public.teksti_i_njoftimit(p_ngjarja text, p_gjuha text, p_lloji text, p_data date, p_urgjente boolean)
returns table (titulli text, teksti text)
language sql
immutable
set search_path = ''
as $$
  with l as (
    select
      coalesce(nullif(p_gjuha, ''), 'sq') as g,
      to_char(p_data, 'DD.MM.YYYY') as d,
      case coalesce(nullif(p_gjuha, ''), 'sq')
        when 'de' then case p_lloji when 'kujdes' then 'Besuch bei den Eltern' else 'Objektkontrolle' end
        when 'en' then case p_lloji when 'kujdes' then 'Visit to the parents' else 'Property check' end
        else case p_lloji when 'kujdes' then 'Vizitë te prindërit' else 'Inspektim prone' end
      end as lloji
  )
  select
    case p_ngjarja
      when 'pranuar' then case l.g when 'de' then 'Ein Miku hat angenommen' when 'en' then 'A Miku accepted' else 'Një Miku e pranoi' end
      when 'raporti_gati' then case l.g when 'de' then 'Der Bericht ist fertig' when 'en' then 'The report is ready' else 'Raporti është gati' end
      when 'miratuar' then case l.g when 'de' then 'Bericht bestätigt' when 'en' then 'Report approved' else 'Raporti u miratua' end
      when 'kundershtuar' then case l.g when 'de' then 'Bericht beanstandet' when 'en' then 'Report disputed' else 'Raporti u kundërshtua' end
      when 'mesazh_nga_miku' then case l.g when 'de' then 'Neue Nachricht vom Miku' when 'en' then 'New message from the Miku' else 'Mesazh i ri nga Miku' end
      when 'mesazh_nga_klienti' then case l.g when 'de' then 'Neue Nachricht vom Kunden' when 'en' then 'New message from the client' else 'Mesazh i ri nga klienti' end
      when 'kerkese' then
        case when p_urgjente then
          case l.g when 'de' then 'Neue dringende Anfrage' when 'en' then 'New urgent request' else 'Kërkesë e re urgjente' end
        else
          case l.g when 'de' then 'Neue Anfrage' when 'en' then 'New request' else 'Kërkesë e re' end
        end
    end,
    case p_ngjarja
      when 'pranuar' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Er kommt am vereinbarten Tag.'
                 when 'en' then l.lloji || ', ' || l.d || '. They will go on the agreed day.'
                 else l.lloji || ', ' || l.d || '. Shkon në datën e caktuar.' end
      when 'raporti_gati' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Lies ihn und entscheide innerhalb von 48 Stunden.'
                 when 'en' then l.lloji || ', ' || l.d || '. Read it and decide within 48 hours.'
                 else l.lloji || ', ' || l.d || '. Lexoje dhe vendos brenda 48 orëve.' end
      when 'miratuar' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Der Kunde hat ihn bestätigt.'
                 when 'en' then l.lloji || ', ' || l.d || '. The client approved it.'
                 else l.lloji || ', ' || l.d || '. Klienti e miratoi.' end
      when 'kundershtuar' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Ein Admin prüft den Fall.'
                 when 'en' then l.lloji || ', ' || l.d || '. An admin is reviewing the case.'
                 else l.lloji || ', ' || l.d || '. Një admin e shqyrton rastin.' end
      when 'kerkese' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Öffne Urëza, um sie anzusehen.'
                 when 'en' then l.lloji || ', ' || l.d || '. Open Urëza to see it.'
                 else l.lloji || ', ' || l.d || '. Hape Urëzën për ta parë.' end
      -- a chat message (supabase/biseda.sql), never its text: a push can be read on a locked phone
      when 'mesazh_nga_miku' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Tippe, um sie zu lesen.'
                 when 'en' then l.lloji || ', ' || l.d || '. Tap to read it.'
                 else l.lloji || ', ' || l.d || '. Preke për ta lexuar.' end
      when 'mesazh_nga_klienti' then
        case l.g when 'de' then l.lloji || ', ' || l.d || '. Tippe, um sie zu lesen.'
                 when 'en' then l.lloji || ', ' || l.d || '. Tap to read it.'
                 else l.lloji || ', ' || l.d || '. Preke për ta lexuar.' end
    end
  from l
$$;

-- Sends one push to every phone of one user. Never called from the app (no grant).
create or replace function public.dergo_njoftimin(p_user uuid, p_ngjarja text, p_vizita public.vizitat)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gjuha text;
  v_titulli text;
  v_teksti text;
  v_mesazhet jsonb;
begin
  if p_user is null then return; end if;
  select coalesce(p.gjuha_raporteve, 'sq') into v_gjuha from public.profiles p where p.id = p_user;
  select t.titulli, t.teksti into v_titulli, v_teksti
    from public.teksti_i_njoftimit(p_ngjarja, v_gjuha, p_vizita.lloji, p_vizita.data_vizites, coalesce(p_vizita.urgjente, false)) t;
  select jsonb_agg(jsonb_build_object(
           'to', d.token,
           'title', v_titulli,
           'body', v_teksti,
           'sound', 'default',
           'channelId', 'vizitat',
           'data', jsonb_build_object('vizitaId', p_vizita.id, 'hap', case when p_ngjarja like 'mesazh%' then 'biseda' else 'vizita' end)
         ))
    into v_mesazhet
    from (select token from public.njoftimet_pajisjet where user_id = p_user limit 100) d;
  if v_mesazhet is null then return; end if;
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := v_mesazhet,
    headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
  );
exception when others then
  -- a push is never worth failing the visit for
  raise warning 'Urëza: njoftimi nuk u dërgua: %', sqlerrm;
end;
$$;

revoke all on function public.dergo_njoftimin(uuid, text, public.vizitat) from public, anon, authenticated;
revoke all on function public.teksti_i_njoftimit(text, text, text, date, boolean) from public, anon;

-- 3 · When a visit changes ------------------------------------------------------------------

create or replace function public.njofto_ndryshimin_e_vizites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
begin
  if new.statusi is not distinct from old.statusi then return new; end if;
  select p.njofto_pranimin, p.njofto_raportin into c from public.profiles p where p.id = new.pronari_id;
  if new.statusi = 'pranuar' and coalesce(c.njofto_pranimin, true) then
    perform public.dergo_njoftimin(new.pronari_id, 'pranuar', new);
  elsif new.statusi = 'raporti_gati' and coalesce(c.njofto_raportin, true) then
    perform public.dergo_njoftimin(new.pronari_id, 'raporti_gati', new);
  elsif new.statusi in ('miratuar', 'kundershtuar') and old.statusi = 'raporti_gati' then
    perform public.dergo_njoftimin(new.miku_id, new.statusi, new);
  end if;
  return new;
end;
$$;

drop trigger if exists vizitat_njoftimi on public.vizitat;
create trigger vizitat_njoftimi
  after update of statusi on public.vizitat
  for each row execute function public.njofto_ndryshimin_e_vizites();

-- A new request: one push per verified Miku. A package inserts several visits at once, so the
-- trigger runs once per statement and tells about the first visit (the earliest day) only.
create or replace function public.njofto_kerkesat_e_reja()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.vizitat;
  m record;
begin
  select * into v from te_reja where statusi = 'kerkuar' order by data_vizites limit 1;
  if v.id is null then return null; end if;
  for m in select p.id from public.profiles p where p.roli = 'miku' and p.verifikuar_at is not null loop
    perform public.dergo_njoftimin(m.id, 'kerkese', v);
  end loop;
  return null;
end;
$$;

drop trigger if exists vizitat_kerkesa_e_re on public.vizitat;
create trigger vizitat_kerkesa_e_re
  after insert on public.vizitat
  referencing new table as te_reja
  for each statement execute function public.njofto_kerkesat_e_reja();

-- Check after running (should list the two triggers):
--   select tgname from pg_trigger where tgrelid = 'public.vizitat'::regclass and tgname like 'vizitat_%';
