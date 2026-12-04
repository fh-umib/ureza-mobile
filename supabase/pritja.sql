-- Urëza: the requests still waiting for a Miku, for the admin. Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it after supabase/roli.sql (it uses roli_im()).
--
-- So the team can find a Miku in time, the admin sees each open request ('kerkuar') with only what
-- a verified Miku already sees before accepting it: the kind, the town as the client wrote it, the
-- day asked for, and how long it has waited. Never the client, the exact position or the
-- instructions. The app shows the towns on the admin's map (Harta) and on the list.

-- Oldest first. Errors: 42501 the caller is not an admin.
create or replace function public.kerkesat_pa_mik()
returns table (
  vizita_id uuid,
  lloji text,
  vendi text,
  data_vizites date,
  krijuar_at timestamptz,
  ore_ne_pritje numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini i sheh kërkesat pa Mik.' using errcode = '42501';
  end if;
  return query
    select v.id, v.lloji, p.vendi, v.data_vizites, v.created_at,
           round((extract(epoch from (now() - v.created_at)) / 3600)::numeric, 1)
      from public.vizitat v
      join public.pronat p on p.id = v.prona_id
     where v.statusi = 'kerkuar'
     order by v.created_at;
end;
$$;

revoke all on function public.kerkesat_pa_mik() from public, anon;
grant execute on function public.kerkesat_pa_mik() to authenticated;
