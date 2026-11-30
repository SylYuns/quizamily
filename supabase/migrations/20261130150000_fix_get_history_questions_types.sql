-- Corrige get_history_questions (migration 20261130130000, passée en plpgsql pour calculer
-- fresh_comment_count) : `return query select` exige une correspondance EXACTE des types entre
-- la requête et les colonnes déclarées (contrairement à une fonction `language sql`, plus
-- permissive) — `count(*)` renvoie bigint, pas int, d'où l'erreur 42804 ("structure of query
-- does not match function result type") repérée en testant à l'écran avec un vrai compte.
create or replace function get_history_questions(p_family_id uuid)
returns table (
  quiz_question_id uuid,
  revealed_at timestamptz,
  question_text text,
  answer_input_kind text,
  correct_answer jsonb,
  finder_names text[],
  finder_count int,
  total_count int,
  comment_count bigint,
  fresh_comment_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_my_person_id uuid;
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_my_person_id := my_person_id(p_family_id);

  return query
  select
    qq.id,
    qs.revealed_at,
    substitute_question_text(rtf.resolved_text, t.related_role, sp.display_name, rp.display_name, f.slot_values, sp.gender),
    rtf.resolved_kind,
    qq.answer_value_snapshot,
    (
      select coalesce(array_agg(p.display_name order by p.display_name), array[]::text[])
      from question_recipients qr
      join persons p on p.id = qr.person_id
      where qr.quiz_question_id = qq.id and qr.result = 'correct'
    ),
    (select count(*)::int from question_recipients qr where qr.quiz_question_id = qq.id and qr.result = 'correct'),
    (select count(*)::int from question_recipients qr where qr.quiz_question_id = qq.id),
    (select count(*) from fact_comments fc where fc.fact_id = f.id),
    (
      select count(*) from fact_comments fc
      left join fact_comment_reads r on r.fact_id = fc.fact_id and r.person_id = v_my_person_id
      where fc.fact_id = f.id and fc.person_id <> v_my_person_id
        and fc.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
    )
  from quiz_questions qq
  join quiz_sessions qs on qs.id = qq.session_id
  join facts f on f.id = qq.fact_id
  join question_templates t on t.id = f.template_id
  join persons sp on sp.id = f.subject_person_id
  left join persons rp on rp.id = f.related_person_id
  cross join lateral resolve_template_forme(t.id, qq.answer_kind_snapshot) rtf
  where qs.family_id = p_family_id and qs.status = 'closed'
  order by qs.revealed_at desc;
end;
$$;

revoke all on function get_history_questions(uuid) from public;
grant execute on function get_history_questions(uuid) to authenticated;
