-- Carton d'invitation (écran 2, piste A « Carton d'invitation », docs/ecrans.md et
-- docs/maquettes/soleil/RejoindreA.dc.html) : l'aperçu ne renvoyait que le nom de la famille
-- (get_invite_family_name). La maquette demande aussi l'emblème, le prénom de qui a créé le
-- lien, quelques initiales (personnes centrales d'abord) et le nombre de membres/souvenirs —
-- rien d'autre ne doit être lisible par un visiteur pas encore membre.
create or replace function get_invite_preview(p_token uuid)
returns table (
  family_name text,
  emblem_symbol text,
  emblem_color text,
  emblem_letters text,
  creator_first_name text,
  member_initials text[],
  member_count bigint,
  facts_count bigint
)
language sql
security definer
set search_path = public
stable
as $$
  select
    f.name,
    f.emblem_symbol,
    f.emblem_color,
    f.emblem_letters,
    creator.first_name,
    (
      select coalesce(array_agg(left(p.first_name, 1) order by p.is_central desc, p.created_at), array[]::text[])
      from (select * from persons where family_id = f.id order by is_central desc, created_at limit 4) p
    ),
    (select count(*) from persons where family_id = f.id),
    (select count(*) from facts where family_id = f.id and status = 'active')
  from invites i
  join families f on f.id = i.family_id
  left join persons creator on creator.user_id = i.created_by and creator.family_id = f.id and creator.kind = 'player'
  where i.token = p_token
    and (i.expires_at is null or i.expires_at > now());
$$;

revoke all on function get_invite_preview(uuid) from public;
grant execute on function get_invite_preview(uuid) to authenticated;

drop function if exists get_invite_family_name(uuid);
