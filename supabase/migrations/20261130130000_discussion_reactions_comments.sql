-- Réactions et discussion après la révélation (écran 8, docs/ecrans.md, conçu le 2026-11-25) :
-- fact_reactions/fact_comments existent déjà (migration init) mais sans les règles décidées
-- depuis : emoji limité aux 6 de l'appli, commentaire modifiable, lisible/écrivable seulement une
-- fois le fait révélé (sinon on risquerait de dévoiler qu'une question est en jeu), et une table
-- pour savoir ce qui est "nouveau" pour chacun (accueil « Ça discute ! », Historique).

alter table fact_reactions add constraint fact_reactions_emoji_check
  check (emoji in ('😮', '😂', '❤️', '👏', '🤔', '👍'));

alter table fact_comments add column if not exists updated_at timestamptz;

create table fact_comment_reads (
  person_id uuid not null references persons(id) on delete cascade,
  fact_id uuid not null references facts(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (person_id, fact_id)
);

alter table fact_comment_reads enable row level security;

create policy "players can read their own reads" on fact_comment_reads
  for select using (exists (select 1 from persons p where p.id = person_id and p.user_id = auth.uid()));
create policy "players can mark their own reads" on fact_comment_reads
  for insert with check (exists (select 1 from persons p where p.id = person_id and p.user_id = auth.uid()));
create policy "players can update their own reads" on fact_comment_reads
  for update using (exists (select 1 from persons p where p.id = person_id and p.user_id = auth.uid()));

-- ---------- n'autoriser réactions/commentaires que sur un fait déjà révélé ----------
create or replace function fact_is_revealed(p_fact_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from quiz_questions qq join quiz_sessions qs on qs.id = qq.session_id
    where qq.fact_id = p_fact_id and qs.status = 'closed'
  );
$$;

revoke all on function fact_is_revealed(uuid) from public;
grant execute on function fact_is_revealed(uuid) to authenticated;

drop policy "members can react as themselves" on fact_reactions;
create policy "members can react as themselves" on fact_reactions
  for insert with check (
    fact_is_revealed(fact_id)
    and exists (
      select 1 from facts f
      where f.id = fact_id
        and is_family_member(f.family_id)
        and person_id = my_person_id(f.family_id)
    )
  );

drop policy "members can comment as themselves" on fact_comments;
create policy "members can comment as themselves" on fact_comments
  for insert with check (
    fact_is_revealed(fact_id)
    and exists (
      select 1 from facts f
      where f.id = fact_id
        and is_family_member(f.family_id)
        and person_id = my_person_id(f.family_id)
    )
  );

-- ---------- signal « Ça discute ! » (accueil) ----------
-- Commentaires des autres, écrits depuis ma dernière lecture (ou tous si je n'ai jamais ouvert
-- la discussion), sur des faits déjà révélés.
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
    'singleQuizQuestionId', case when count(*) = 1 then max(quiz_question_id) else null end
  )
  into v_result
  from unread;

  return v_result;
end;
$$;

revoke all on function get_unread_discussion_summary(uuid) from public;
grant execute on function get_unread_discussion_summary(uuid) to authenticated;

-- ---------- get_history_questions : ajoute le nombre de commentaires "nouveaux" pour moi ----------
drop function if exists get_history_questions(uuid);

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
    (select count(*) from question_recipients qr where qr.quiz_question_id = qq.id and qr.result = 'correct'),
    (select count(*) from question_recipients qr where qr.quiz_question_id = qq.id),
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

-- get_monthly_bilan : reprend le corps de la migration 20261130120000, juste complété avec
-- freshCommentCount dans le fil des questions du mois (même badge « N nouveaux » que
-- l'Historique, pour la section « Les questions du mois »).
create or replace function get_monthly_bilan(p_family_id uuid, p_month date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month_start date := date_trunc('month', p_month)::date;
  v_month_end date := (date_trunc('month', p_month) + interval '1 month')::date;
  v_current_month_start date := date_trunc('month', (now() at time zone 'Europe/Paris'))::date;
  v_my_person_id uuid;
  v_is_frozen boolean;
  v_result jsonb;
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_my_person_id := my_person_id(p_family_id);

  v_is_frozen := v_month_start < v_current_month_start
    and exists (select 1 from monthly_family_stats where family_id = p_family_id and month = v_month_start);

  with people as (
    select p.id, p.display_name from persons p where p.family_id = p_family_id
  ),
  person_stats as (
    select * from monthly_person_stats where v_is_frozen and family_id = p_family_id and month = v_month_start
    union all
    select p_family_id, v_month_start, s.*, now() from compute_monthly_person_stats(p_family_id, v_month_start) s where not v_is_frozen
  ),
  family_stats as (
    select * from monthly_family_stats where v_is_frozen and family_id = p_family_id and month = v_month_start
    union all
    select
      p_family_id, v_month_start,
      (select count(*) from quiz_questions qq join quiz_sessions qs on qs.id = qq.session_id
        where qs.family_id = p_family_id and qs.status = 'closed'
          and (qs.revealed_at at time zone 'Europe/Paris')::date >= v_month_start
          and (qs.revealed_at at time zone 'Europe/Paris')::date < v_month_end),
      (select coalesce(sum(correct_count), 0) from compute_monthly_person_stats(p_family_id, v_month_start)),
      (select coalesce(sum(received_count), 0) from compute_monthly_person_stats(p_family_id, v_month_start)),
      now()
    where not v_is_frozen
  )
  select jsonb_build_object(
    'month', v_month_start,
    'frozen', v_is_frozen,
    'questionsRevealed', (select questions_revealed from family_stats),
    'podium', coalesce((
      select jsonb_agg(jsonb_build_object('personId', pe.id, 'displayName', pe.display_name, 'correctCount', ps.correct_count, 'rank', ps.podium_rank) order by ps.podium_rank, pe.display_name)
      from person_stats ps join people pe on pe.id = ps.person_id
      where ps.podium_rank is not null
    ), '[]'::jsonb),
    'authors', coalesce((
      select jsonb_agg(jsonb_build_object('personId', pe.id, 'displayName', pe.display_name, 'authoredCount', a.authored_count) order by pe.display_name)
      from (
        select f.author_person_id as person_id, count(*) as authored_count
        from quiz_questions qq
        join quiz_sessions qs on qs.id = qq.session_id
        join facts f on f.id = qq.fact_id
        where qs.family_id = p_family_id and qs.status = 'closed'
          and (qs.revealed_at at time zone 'Europe/Paris')::date >= v_month_start
          and (qs.revealed_at at time zone 'Europe/Paris')::date < v_month_end
        group by f.author_person_id
      ) a
      join people pe on pe.id = a.person_id
    ), '[]'::jsonb),
    'titles', jsonb_build_object(
      'coupDeMaitre', coalesce((select jsonb_agg(jsonb_build_object('personId', pe.id, 'displayName', pe.display_name) order by pe.display_name) from person_stats ps join people pe on pe.id = ps.person_id where 'coup_de_maitre' = any(ps.titles)), '[]'::jsonb),
      'plumeOr', coalesce((select jsonb_agg(jsonb_build_object('personId', pe.id, 'displayName', pe.display_name) order by pe.display_name) from person_stats ps join people pe on pe.id = ps.person_id where 'plume_or' = any(ps.titles)), '[]'::jsonb),
      'toujoursPresent', coalesce((select jsonb_agg(jsonb_build_object('personId', pe.id, 'displayName', pe.display_name) order by pe.display_name) from person_stats ps join people pe on pe.id = ps.person_id where 'toujours_present' = any(ps.titles)), '[]'::jsonb)
    ),
    'me', (
      select jsonb_build_object(
        'correctCount', coalesce((select correct_count from person_stats where person_id = v_my_person_id), 0),
        'receivedCount', coalesce((select received_count from person_stats where person_id = v_my_person_id), 0),
        'bestStreak', coalesce((select best_streak from person_stats where person_id = v_my_person_id), 0),
        'factsAddedCount', coalesce((select facts_added_count from person_stats where person_id = v_my_person_id), 0),
        'totalCorrectEver', (select count(*) from question_recipients qr join quiz_questions qq on qq.id = qr.quiz_question_id join quiz_sessions qs on qs.id = qq.session_id where qs.family_id = p_family_id and qr.person_id = v_my_person_id and qr.result = 'correct'),
        'totalFactsEver', (select count(*) from facts where family_id = p_family_id and author_person_id = v_my_person_id)
      )
    ),
    'family', jsonb_build_object(
      'correctTotal', (select correct_total from family_stats),
      'expectedTotal', (select expected_total from family_stats),
      'factsRevealedEver', (select count(*) from quiz_questions qq2 join quiz_sessions qs2 on qs2.id = qq2.session_id where qs2.family_id = p_family_id and qs2.status = 'closed')
    ),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'quizQuestionId', h.quiz_question_id,
        'revealedAt', h.revealed_at,
        'questionText', h.question_text,
        'answerInputKind', h.answer_input_kind,
        'correctAnswer', h.correct_answer,
        'finderNames', h.finder_names,
        'finderCount', h.finder_count,
        'totalCount', h.total_count,
        'commentCount', h.comment_count,
        'freshCommentCount', h.fresh_comment_count
      ) order by h.revealed_at desc)
      from get_history_questions(p_family_id) h
      where (h.revealed_at at time zone 'Europe/Paris')::date >= v_month_start
        and (h.revealed_at at time zone 'Europe/Paris')::date < v_month_end
    ), '[]'::jsonb)
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function get_monthly_bilan(uuid, date) from public;
grant execute on function get_monthly_bilan(uuid, date) to authenticated;
