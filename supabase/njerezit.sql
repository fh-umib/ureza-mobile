-- Urëza: the people on the platform, for the admin ("Njerëzit", opened from Paneli).
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/admini.sql, supabase/profili.sql and supabase/vleresimi.sql.
--
-- One row per client and per Miku (never the admins), with numbers only: how many properties and
-- visits, how many are in work now, approved or disputed, the Miku's average stars, the last
-- activity, and whether the person asked for their account to be deleted (profili.sql), so the
-- team sees who is active and whose data to delete.
-- Never a property's name, place or position, never a report, a photo, the instructions of a
-- request or a rating's comment, never the contract data (address, personal number) and never a
-- client's phone. The Miku's phone is already on Paneli (mikut_per_adminin()).

-- roli               'klient' or 'miku'
-- pronat             properties of a client (0 for a Miku)
-- vizita             the client's requests, or the visits the Miku accepted
-- ne_pune            of those, the ones still open (kerkuar, pranuar, vizita, raporti_gati)
-- miratuar           approved by the client
-- kundershtuar       disputed by the client
-- yjet_mesatare      the Miku's average stars (null: no rating yet, or a client)
-- vleresime          how many ratings the Miku has
-- aktiv_se_fundi     the last thing the person did: a client's last request, a Miku's last
--                    acceptance or report sent (null: nothing yet)
-- Errors: 42501 the caller is not an admin.
create or replace function public.njerezit_per_adminin()
returns table (
  id uuid,
  emri text,
  roli text,
  krijuar_at timestamptz,
  verifikuar_at timestamptz,
  fshirja_kerkuar_at timestamptz,
  pronat bigint,
  vizita bigint,
  ne_pune bigint,
  miratuar bigint,
  kundershtuar bigint,
  yjet_mesatare numeric,
  vleresime bigint,
  aktiv_se_fundi timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if public.roli_im() is distinct from 'admin' then
    raise exception 'Vetëm admini e sheh listën e njerëzve.' using errcode = '42501';
  end if;

  return query
    with
    klientet as (
      select v.pronari_id as pid,
             count(*) as vizita,
             count(*) filter (where v.statusi in ('kerkuar', 'pranuar', 'vizita', 'raporti_gati')) as ne_pune,
             count(*) filter (where v.statusi = 'miratuar') as miratuar,
             count(*) filter (where v.statusi = 'kundershtuar') as kundershtuar,
             max(v.created_at) as se_fundi
        from public.vizitat v
       group by v.pronari_id
    ),
    mikut as (
      select v.miku_id as pid,
             count(*) as vizita,
             count(*) filter (where v.statusi in ('pranuar', 'vizita', 'raporti_gati')) as ne_pune,
             count(*) filter (where v.statusi = 'miratuar') as miratuar,
             count(*) filter (where v.statusi = 'kundershtuar') as kundershtuar,
             max(greatest(v.pranuar_at, v.derguar_at)) as se_fundi
        from public.vizitat v
       where v.miku_id is not null
       group by v.miku_id
    ),
    yjet as (
      select r.miku_id as pid, round(avg(r.yjet)::numeric, 1) as mesatarja, count(*) as numri
        from public.vleresimet r
       group by r.miku_id
    ),
    pronat as (
      select p.pronari_id as pid, count(*) as numri
        from public.pronat p
       group by p.pronari_id
    )
    select p.id, p.emri, p.roli, p.created_at, p.verifikuar_at, p.fshirja_kerkuar_at,
           case when p.roli = 'klient' then coalesce(pr.numri, 0) else 0 end,
           coalesce(case when p.roli = 'klient' then k.vizita else m.vizita end, 0),
           coalesce(case when p.roli = 'klient' then k.ne_pune else m.ne_pune end, 0),
           coalesce(case when p.roli = 'klient' then k.miratuar else m.miratuar end, 0),
           coalesce(case when p.roli = 'klient' then k.kundershtuar else m.kundershtuar end, 0),
           case when p.roli = 'miku' then y.mesatarja end,
           case when p.roli = 'miku' then coalesce(y.numri, 0) else 0 end,
           case when p.roli = 'klient' then k.se_fundi else m.se_fundi end
      from public.profiles p
      left join klientet k on k.pid = p.id
      left join mikut m on m.pid = p.id
      left join yjet y on y.pid = p.id
      left join pronat pr on pr.pid = p.id
     where p.roli in ('klient', 'miku')
     order by p.fshirja_kerkuar_at is null, p.created_at desc;
end;
$$;

revoke all on function public.njerezit_per_adminin() from public, anon;
grant execute on function public.njerezit_per_adminin() to authenticated;
