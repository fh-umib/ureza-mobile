-- Urëza: the feedback of the people who test the prototype (TESTIMET.md), kept as a record that
-- only the admin sees. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run supabase/roli.sql first (it defines roli_im()); the order after that does not matter.
--
-- A tester is named only by a code, U1, U2, … (never a real name). The admin writes the feedback
-- in the app (it usually arrives by email), follows it with a state (new, in progress, done) and a
-- team note, and never deletes it: the record stays.

-- 1 · The table ---------------------------------------------------------------------------
create table if not exists public.testimet (
  id uuid primary key default gen_random_uuid(),
  kodi text not null unique,
  roli text not null,
  burimi text not null default 'email',
  pajisja text,
  teksti text not null,
  shenimi_ekipit text,
  gjendja text not null default 'e_re',
  testuar_me date not null default current_date,
  krijuar_at timestamptz not null default now(),
  krijuar_nga uuid default auth.uid() references auth.users (id) on delete set null,
  perditesuar_at timestamptz
);

alter table public.testimet drop constraint if exists testimet_kodi_check;
alter table public.testimet add constraint testimet_kodi_check check (kodi ~ '^U[1-9][0-9]{0,2}$');
alter table public.testimet drop constraint if exists testimet_roli_check;
alter table public.testimet add constraint testimet_roli_check check (roli in ('klient', 'miku'));
alter table public.testimet drop constraint if exists testimet_burimi_check;
alter table public.testimet add constraint testimet_burimi_check check (burimi in ('email', 'takim', 'mesazh'));
alter table public.testimet drop constraint if exists testimet_gjendja_check;
alter table public.testimet add constraint testimet_gjendja_check check (gjendja in ('e_re', 'ne_pune', 'e_zgjidhur'));
alter table public.testimet drop constraint if exists testimet_pajisja_gjatesia;
alter table public.testimet
  add constraint testimet_pajisja_gjatesia check (pajisja is null or char_length(pajisja) between 2 and 60);
alter table public.testimet drop constraint if exists testimet_teksti_gjatesia;
alter table public.testimet add constraint testimet_teksti_gjatesia check (char_length(teksti) between 10 and 8000);
alter table public.testimet drop constraint if exists testimet_shenimi_gjatesia;
alter table public.testimet
  add constraint testimet_shenimi_gjatesia check (shenimi_ekipit is null or char_length(shenimi_ekipit) <= 2000);

-- 2 · Who may do what: the admin only ------------------------------------------------------
alter table public.testimet enable row level security;

revoke all on public.testimet from anon, authenticated;
grant select, insert (kodi, roli, burimi, pajisja, teksti, shenimi_ekipit, testuar_me) on public.testimet to authenticated;
-- after it is written, only the state and the team note change; the feedback itself stays as sent
grant update (gjendja, shenimi_ekipit) on public.testimet to authenticated;
-- no delete grant: the record stays

drop policy if exists "admin reads testimet" on public.testimet;
create policy "admin reads testimet"
  on public.testimet for select to authenticated
  using ((select public.roli_im()) = 'admin');

drop policy if exists "admin adds testimet" on public.testimet;
create policy "admin adds testimet"
  on public.testimet for insert to authenticated
  with check ((select public.roli_im()) = 'admin');

drop policy if exists "admin follows testimet" on public.testimet;
create policy "admin follows testimet"
  on public.testimet for update to authenticated
  using ((select public.roli_im()) = 'admin')
  with check ((select public.roli_im()) = 'admin');

-- The time of the last change comes from the server.
create or replace function public.testimet_koha_e_ndryshimit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.perditesuar_at := now();
  return new;
end;
$$;

drop trigger if exists testimet_koha_e_ndryshimit on public.testimet;
create trigger testimet_koha_e_ndryshimit
  before update on public.testimet
  for each row execute function public.testimet_koha_e_ndryshimit();

-- 3 · U1, the first test (28–29 Nov 2026, TESTIMET.md) ----------------------------------------
insert into public.testimet (kodi, roli, burimi, pajisja, testuar_me, gjendja, teksti, shenimi_ekipit)
values (
  'U1',
  'klient',
  'email',
  'iPhone 13',
  '2026-11-29',
  'ne_pune',
  $t$Përshëndetje Flutura,

Faleminderit për mundësinë për të testuar Urëzën. Më poshtë po e përmbledh eksperiencën time në rolin e Klientit.

Përmbledhje e përgjithshme
E kalova të gjithë rrjedhën e përcaktuar: regjistrimi si Klient, konfigurimi i profilit (përfshirë gjuhën e raportit), shtimi i pronës, kërkesa për vizitë, ndjekja e statusit, shqyrtimi i kontratës në PDF, përpunimi i raportit (GPS, foto, zë), procesi i kundërshtimit, dhe historiku në Odë. Nuk hasa asnjë gabim teknik apo bllokim në asnjërë nga hapat.

Vlerësime sipas funksionalitetit
- Regjistrimi dhe hyrja me email: proces i qartë dhe pa kërkesa të panevojshme.
- Ndërrimi i gjuhës së raportit (gjermanisht / shqip / anglisht): funksionoi saktësisht siç pritej.
- Krijimi i pronës dhe kërkesa për vizitë (lloji "Vizitë te prindërit"): rrjedhë intuitive, pa konfuzion në hapat.
- Kontrata në format PDF: lexueshme dhe e qartë, me palët, çmimin dhe nenet të paraqitura mirë.
- Raporti i vizitës: dëshmitë (GPS, foto, incizim zëri) u shfaqën saktësisht siç pritej.
- Procesi i kundërshtimit brenda afatit 48-orësh: u krye pa vështirësi.

Përshtypje përfundimtare
Aplikacioni lën një përshtypje solide dhe të gatshme për përdorues realë: rrjedha e përdoruesit është logjike, ndikimi për një familje në diasporë është i qartë, dhe elementet kyce të besueshmërisë (kontrata, dëshmitë, mundësia e kundërshtimit) janë të pranishme dhe funksionale. Do ta rekomandoja pa hezitim.

Të dhëna të testimit
Pajisja: iPhone 13

Jam në dispozicion për çdo pyetje shtesë ose për të dërguar screenshot-e nga ndonjë ekran specifik nëse nevojitet.

Më respekt,
U1$t$,
  $n$Kontrata Ref.: 0003/2026 (vizitë te prindërit), e nënshkruar nga të tri palët.
Çka pamë vetë:
1. Hyrja ishte pjesa e vështirë: linku në Safari, llogaria e njëjtë në Expo Go, linku i tunelit që ndryshonte.
2. Kundërshtimi nuk u testua në të vërtetë: vizita mbeti "Miratuar". Ta pyesim U1 dhe ta testojmë sërish me vendimin e adminit.
3. Vizita u krye më 29 nëntor, para datës së kërkuar (4 dhjetor). Të vendosim a lejohet.
4. Urëza nuk nënshkruan brenda app-it. Ta vendosim me juristin.$n$
)
on conflict (kodi) do nothing;
