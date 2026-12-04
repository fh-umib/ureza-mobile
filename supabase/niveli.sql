-- Urëza: the Miku's level of trust, shown to the client (idea from the competitors: a provider's
-- level and reviews next to their name). Not part of a course week.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run again.
-- Run it any time after supabase/kontrata.sql and supabase/vleresimi.sql.
--
-- The level itself is computed in the app (niveliIMikut() in src/lib/puna.ts: Miku i ri, i
-- besuar, i shkëlqyer); this function gives only the four numbers it needs, never a visit, a
-- client, a place or a comment:
--   miratuara   visits whose pay is earned: approved by the client, or by the admin after a dispute
--   humbura     disputes that ended in a full refund
--   yjet        the average of the client's stars (null without ratings)
--   vleresime   how many ratings
-- Who may read them: the client who has (or had) a visit with this Miku, the Miku themself, and
-- the admin.

create or replace function public.niveli_i_mikut(mid uuid)
returns table (miratuara int, humbura int, yjet numeric, vleresime int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Hyr në llogari.' using errcode = '28000';
  end if;
  if not (
    mid = (select auth.uid())
    or public.roli_im() = 'admin'
    or exists (select 1 from public.vizitat v where v.miku_id = mid and v.pronari_id = (select auth.uid()))
  ) then
    raise exception 'Niveli i këtij Miku shihet vetëm nga klientët e tij.' using errcode = '42501';
  end if;
  return query
    select
      (select count(*)::int from public.vizitat v
        where v.miku_id = mid
          and (v.statusi = 'miratuar'
               or (v.statusi = 'kundershtuar' and v.shqyrtuar_at is not null
                   and v.vendimi_adminit in ('miratim', 'miku')))),
      (select count(*)::int from public.vizitat v
        where v.miku_id = mid and v.statusi = 'kundershtuar' and v.shqyrtuar_at is not null
          and v.vendimi_adminit in ('rimbursim_plote', 'klienti')),
      (select round(avg(r.yjet)::numeric, 2) from public.vleresimet r where r.miku_id = mid),
      (select count(*)::int from public.vleresimet r where r.miku_id = mid);
end;
$$;

revoke all on function public.niveli_i_mikut(uuid) from public, anon;
grant execute on function public.niveli_i_mikut(uuid) to authenticated;
