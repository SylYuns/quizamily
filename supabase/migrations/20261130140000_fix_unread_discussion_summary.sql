-- Corrige get_unread_discussion_summary (migration 20261130130000) : max(uuid) n'existe pas en
-- Postgres, repéré en testant à l'écran avec un vrai compte joueur (erreur 42883, "function
-- max(uuid) does not exist") — passe par un cast text pour trouver l'identifiant de l'unique
-- question quand une seule famille de commentaires est en attente.
create or replace function get_unread_discussion_summary(p_family_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_my_person_id uuid;
  v_result jsonb;
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_my_person_id := my_person_id(p_family_id);

  with unread as (
    select f.id as fact_id, qq.id as quiz_question_id, count(*) as cnt
    from fact_comments c
    join facts f on f.id = c.fact_id
    join quiz_questions qq on qq.fact_id = f.id
    join quiz_sessions qs on qs.id = qq.session_id and qs.status = 'closed'
    left join fact_comment_reads r on r.fact_id = f.id and r.person_id = v_my_person_id
    where f.family_id = p_family_id
      and c.person_id <> v_my_person_id
      and c.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
    group by f.id, qq.id
  )
  select jsonb_build_object(
    'totalComments', coalesce(sum(cnt), 0),
    'factsCount', count(*),
    'singleQuizQuestionId', case when count(*) = 1 then max(quiz_question_id::text)::uuid else null end
  )
  into v_result
  from unread;

  return v_result;
end;
$$;

revoke all on function get_unread_discussion_summary(uuid) from public;
grant execute on function get_unread_discussion_summary(uuid) to authenticated;
