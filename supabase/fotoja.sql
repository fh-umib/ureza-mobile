-- Urëza: the client's own photo of a property (issue #7, step 2). Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/harta.sql (it uses mund_ta_shohe_vendin()).
--
-- The owner adds one photo per property, from the camera or the gallery (the rule "camera only,
-- never the gallery" is for the Miku's evidence, not for this photo). The app makes it smaller and
-- saves it again as JPEG before uploading, which leaves out the phone's GPS data inside the file.
-- A photo of the house shows where it is, so it follows the same rule as the exact position on the
-- map: the owner, the Miku who accepted a visit of it, and the admin on a disputed visit. A Miku
-- who only sees an open request does not see it.

-- 1 · The table: which file is the property's photo ---------------------------------------------
create table if not exists public.pronat_foto (
  prona_id uuid primary key references public.pronat (id) on delete cascade,
  rruga text not null,  -- the file in the private bucket "pronat": "<prona_id>/<time>.jpg"
  updated_at timestamptz not null default now()
);

alter table public.pronat_foto drop constraint if exists pronat_foto_rruga_check;
alter table public.pronat_foto
  add constraint pronat_foto_rruga_check check (rruga ~ ('^' || prona_id::text || '/[0-9a-z_-]{1,40}\.jpg$'));

create or replace function public.pronat_foto_koha()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists pronat_foto_koha on public.pronat_foto;
create trigger pronat_foto_koha
  before insert or update on public.pronat_foto
  for each row execute function public.pronat_foto_koha();

alter table public.pronat_foto enable row level security;
revoke all on public.pronat_foto from anon, authenticated;
grant select, delete on public.pronat_foto to authenticated;
grant insert (prona_id, rruga) on public.pronat_foto to authenticated;
grant update (rruga) on public.pronat_foto to authenticated;

drop policy if exists "who sees the vendi sees the foto" on public.pronat_foto;
create policy "who sees the vendi sees the foto"
  on public.pronat_foto for select to authenticated
  using ((select public.mund_ta_shohe_vendin(prona_id)));

drop policy if exists "owner adds foto" on public.pronat_foto;
create policy "owner adds foto"
  on public.pronat_foto for insert to authenticated
  with check (exists (select 1 from public.pronat p where p.id = prona_id and p.pronari_id = (select auth.uid())));

drop policy if exists "owner changes foto" on public.pronat_foto;
create policy "owner changes foto"
  on public.pronat_foto for update to authenticated
  using (exists (select 1 from public.pronat p where p.id = prona_id and p.pronari_id = (select auth.uid())))
  with check (exists (select 1 from public.pronat p where p.id = prona_id and p.pronari_id = (select auth.uid())));

drop policy if exists "owner removes foto" on public.pronat_foto;
create policy "owner removes foto"
  on public.pronat_foto for delete to authenticated
  using (exists (select 1 from public.pronat p where p.id = prona_id and p.pronari_id = (select auth.uid())));

-- 2 · The files: a private bucket, 5 MB, JPEG only ---------------------------------------------
-- The first folder of a file is the property's id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pronat', 'pronat', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "who sees the vendi reads pronat files" on storage.objects;
create policy "who sees the vendi reads pronat files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pronat'
    and exists (
      select 1 from public.pronat p
      where p.id::text = (storage.foldername(name))[1]
        and public.mund_ta_shohe_vendin(p.id)
    )
  );

drop policy if exists "owner uploads pronat files" on storage.objects;
create policy "owner uploads pronat files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pronat'
    and exists (
      select 1 from public.pronat p
      where p.id::text = (storage.foldername(name))[1] and p.pronari_id = (select auth.uid())
    )
  );

drop policy if exists "owner removes pronat files" on storage.objects;
create policy "owner removes pronat files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pronat'
    and exists (
      select 1 from public.pronat p
      where p.id::text = (storage.foldername(name))[1] and p.pronari_id = (select auth.uid())
    )
  );
