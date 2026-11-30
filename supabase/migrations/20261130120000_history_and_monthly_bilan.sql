-- Historique (écran 12, docs/ecrans.md) : simplement la liste de toutes les questions passées,
-- regroupées par mois côté client (sur revealed_at). Une ligne par question révélée, avec de
-- quoi construire la carte (question, bonne réponse, qui a trouvé, nombre de commentaires).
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
  comment_count bigint
)
language sql
security definer
set search_path = public
stable
as $$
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
    (select count(*) from fact_comments fc where fc.fact_id = f.id)
  from quiz_questions qq
  join quiz_sessions qs on qs.id = qq.session_id
  join facts f on f.id = qq.fact_id
  join question_templates t on t.id = f.template_id
  join persons sp on sp.id = f.subject_person_id
  left join persons rp on rp.id = f.related_person_id
  cross join lateral resolve_template_forme(t.id, qq.answer_kind_snapshot) rtf
  where qs.family_id = p_family_id and qs.status = 'closed' and is_family_member(p_family_id)
  order by qs.revealed_at desc;
$$;

revoke all on function get_history_questions(uuid) from public;
grant execute on function get_history_questions(uuid) to authenticated;

-- ---------- Bilan du mois (écran 12 bis) : tables d'archive ----------
-- Figées le 1er du mois pour le mois précédent (tâche planifiée, voir freeze_monthly_stats plus
-- bas) : une fois écrites, ces lignes ne sont plus jamais modifiées (ON CONFLICT DO NOTHING),
-- même si une correction change un résultat après coup — voir docs/data-model.md.
create table monthly_person_stats (
  family_id uuid not null references families(id) on delete cascade,
  month date not null,
  person_id uuid not null references persons(id) on delete cascade,
  correct_count int not null default 0,
  received_count int not null default 0,
  answered_count int not null default 0,
  facts_added_count int not null default 0,
  authored_count int not null default 0,
  best_streak int not null default 0,
  podium_rank int,
  titles text[] not null default array[]::text[],
  frozen_at timestamptz not null default now(),
  primary key (family_id, month, person_id)
);

create table monthly_family_stats (
  family_id uuid not null references families(id) on delete cascade,
  month date not null,
  questions_revealed int not null default 0,
  correct_total int not null default 0,
  expected_total int not null default 0,
  frozen_at timestamptz not null default now(),
  primary key (family_id, month)
);

alter table monthly_person_stats enable row level security;
alter table monthly_family_stats enable row level security;

create policy "members can read their family's monthly person stats" on monthly_person_stats
  for select using (is_family_member(family_id));
create policy "members can read their family's monthly family stats" on monthly_family_stats
  for select using (is_family_member(family_id));
-- Écriture : uniquement par freeze_monthly_stats (security definer), jamais par les joueurs
-- directement — aucune policy insert/update/delete.

-- ---------- compute_monthly_person_stats (usage interne) ----------
-- Calcule les stats par joueur pour un mois donné (podium, titres, série...), que le mois soit
-- en cours (lecture directe) ou déjà passé (lecture figée par freeze_monthly_stats juste après).
create or replace function compute_monthly_person_stats(p_family_id uuid, p_month date)
returns table (
  person_id uuid,
  correct_count int,
  received_count int,
  answered_count int,
  facts_added_count int,
  authored_count int,
  best_streak int,
  podium_rank int,
  titles text[]
)
language sql
security definer
set search_path = public
stable
as $$
  with v as (select date_trunc('month', p_month)::date as start, (date_trunc('month', p_month) + interval '1 month')::date as stop),
  month_sessions as (
    select qs.id as session_id
    from quiz_sessions qs, v
    where qs.family_id = p_family_id and qs.status = 'closed'
      and (qs.revealed_at at time zone 'Europe/Paris')::date >= v.start
      and (qs.revealed_at at time zone 'Europe/Paris')::date < v.stop
  ),
  month_questions as (
    select qq.id as quiz_question_id, qq.fact_id, qs.revealed_at, f.author_person_id
    from quiz_questions qq
    join month_sessions ms on ms.session_id = qq.session_id
    join quiz_sessions qs on qs.id = qq.session_id
    join facts f on f.id = qq.fact_id
  ),
  recipients as (
    select qr.person_id, qr.result, qr.quiz_question_id, mq.revealed_at
    from question_recipients qr
    join month_questions mq on mq.quiz_question_id = qr.quiz_question_id
  ),
  per_person_correct as (
    select person_id, count(*) as correct_count from recipients where result = 'correct' group by person_id
  ),
  per_person_received as (
    select person_id, count(*) as received_count, count(*) filter (where result <> 'unanswered') as answered_count
    from recipients group by person_id
  ),
  streak_rows as (
    select person_id, result,
      row_number() over (partition by person_id order by revealed_at)
      - row_number() over (partition by person_id, (result = 'correct') order by revealed_at) as grp
    from recipients
  ),
  per_person_streak as (
    select person_id, max(cnt) as best_streak
    from (select person_id, grp, count(*) as cnt from streak_rows where result = 'correct' group by person_id, grp) s
    group by person_id
  ),
  per_person_facts as (
    select f.author_person_id as person_id, count(*) as facts_added_count
    from facts f, v
    where f.family_id = p_family_id and f.created_at >= v.start and f.created_at < v.stop
    group by f.author_person_id
  ),
  per_person_authored as (
    select author_person_id as person_id, count(*) as authored_count from month_questions group by author_person_id
  ),
  sole_finders as (
    select distinct person_id
    from (
      select quiz_question_id, person_id, count(*) over (partition by quiz_question_id) as n
      from recipients where result = 'correct'
    ) x
    where n = 1
  ),
  max_facts as (select max(facts_added_count) as m from per_person_facts),
  always_present as (select person_id from per_person_received where received_count > 0 and answered_count = received_count),
  podium as (
    select person_id, dense_rank() over (order by correct_count desc) as rnk
    from per_person_correct where correct_count > 0
  ),
  everyone as (
    select person_id from per_person_correct
    union select person_id from per_person_received
    union select person_id from per_person_facts
    union select person_id from per_person_authored
  )
  select
    e.person_id,
    coalesce(c.correct_count, 0),
    coalesce(r.received_count, 0),
    coalesce(r.answered_count, 0),
    coalesce(fa.facts_added_count, 0),
    coalesce(au.authored_count, 0),
    coalesce(st.best_streak, 0),
    (select rnk from podium where podium.person_id = e.person_id and rnk <= 3),
    array_remove(array[
      case when sf.person_id is not null then 'coup_de_maitre' end,
      case when fa.facts_added_count is not null and fa.facts_added_count = (select m from max_facts) and fa.facts_added_count > 0 then 'plume_or' end,
      case when ap.person_id is not null then 'toujours_present' end
    ], null)
  from everyone e
  left join per_person_correct c on c.person_id = e.person_id
  left join per_person_received r on r.person_id = e.person_id
  left join per_person_facts fa on fa.person_id = e.person_id
  left join per_person_authored au on au.person_id = e.person_id
  left join per_person_streak st on st.person_id = e.person_id
  left join sole_finders sf on sf.person_id = e.person_id
  left join always_present ap on ap.person_id = e.person_id;
$$;

revoke all on function compute_monthly_person_stats(uuid, date) from public;

-- ---------- freeze_monthly_stats (usage interne, tâche planifiée) ----------
create or replace function freeze_monthly_stats(p_family_id uuid, p_month date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month date := date_trunc('month', p_month)::date;
begin
  insert into monthly_person_stats (family_id, month, person_id, correct_count, received_count, answered_count, facts_added_count, authored_count, best_streak, podium_rank, titles)
  select p_family_id, v_month, s.*
  from compute_monthly_person_stats(p_family_id, v_month) s
  on conflict (family_id, month, person_id) do nothing;

  insert into monthly_family_stats (family_id, month, questions_revealed, correct_total, expected_total)
  select
    p_family_id, v_month,
    (select count(*) from quiz_questions qq join quiz_sessions qs on qs.id = qq.session_id
      where qs.family_id = p_family_id and qs.status = 'closed'
        and (qs.revealed_at at time zone 'Europe/Paris')::date >= v_month
        and (qs.revealed_at at time zone 'Europe/Paris')::date < (v_month + interval '1 month')::date),
    (select coalesce(sum(correct_count), 0) from monthly_person_stats where family_id = p_family_id and month = v_month),
    (select coalesce(sum(received_count), 0) from monthly_person_stats where family_id = p_family_id and month = v_month)
  on conflict (family_id, month) do nothing;
end;
$$;

revoke all on function freeze_monthly_stats(uuid, date) from public;

create or replace function freeze_all_families_previous_month()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month date := date_trunc('month', (now() at time zone 'Europe/Paris') - interval '1 month')::date;
  v_family_id uuid;
begin
  for v_family_id in
    select distinct qs.family_id
    from quiz_sessions qs
    where qs.status = 'closed'
      and (qs.revealed_at at time zone 'Europe/Paris')::date >= v_month
      and (qs.revealed_at at time zone 'Europe/Paris')::date < (v_month + interval '1 month')::date
  loop
    perform freeze_monthly_stats(v_family_id, v_month);
  end loop;
end;
$$;

revoke all on function freeze_all_families_previous_month() from public;

select cron.schedule('freeze-monthly-bilan', '5 0 1 * *', $$select freeze_all_families_previous_month();$$);

-- ---------- get_monthly_bilan (fonction publique) ----------
-- Mois en cours : toujours calculé en direct (compute_monthly_person_stats). Mois déjà figé :
-- lu dans monthly_person_stats/monthly_family_stats. Mois passé mais pas encore figé (tâche pas
-- encore passée, ou mois antérieur à cette fonctionnalité) : calculé en direct par sécurité,
-- comme un filet — freeze_monthly_stats le figera au prochain passage de la tâche planifiée.
-- « Les auteurs du mois » et « les questions du mois » restent toujours lus en direct : ce sont
-- des faits bruts immuables, pas des stats interprétées, inutile de les figer à part.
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
        'commentCount', h.comment_count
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

-- Mois disponibles pour le sélecteur (« Choisir un mois ») : un par mois depuis la première
-- question révélée de la famille, avec le(s) champion(s) (podium_rank = 1) de chacun et leur
-- score, pour le palmarès des mois passés (BilanMois.dc.html, section « Les champions »).
create or replace function get_bilan_months(p_family_id uuid)
returns table (month date, champion_names text[], champion_score int)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;

  return query
  with months as (
    select distinct date_trunc('month', (qs.revealed_at at time zone 'Europe/Paris'))::date as month
    from quiz_sessions qs
    where qs.family_id = p_family_id and qs.status = 'closed'
  ),
  champions as (
    select m.month, s.person_id, s.correct_count
    from months m
    cross join lateral (
      select * from monthly_person_stats mps where mps.family_id = p_family_id and mps.month = m.month and mps.podium_rank = 1
      union all
      select p_family_id, m.month, s2.person_id, s2.correct_count, s2.received_count, s2.answered_count, s2.facts_added_count, s2.authored_count, s2.best_streak, s2.podium_rank, s2.titles, now()
      from compute_monthly_person_stats(p_family_id, m.month) s2
      where s2.podium_rank = 1
        and not exists (select 1 from monthly_person_stats mps2 where mps2.family_id = p_family_id and mps2.month = m.month)
    ) s
  )
  select
    m.month,
    coalesce((select array_agg(pe.display_name order by pe.display_name) from champions c join persons pe on pe.id = c.person_id where c.month = m.month), array[]::text[]),
    (select max(c.correct_count) from champions c where c.month = m.month)
  from months m
  order by m.month desc;
end;
$$;

revoke all on function get_bilan_months(uuid) from public;
grant execute on function get_bilan_months(uuid) to authenticated;
