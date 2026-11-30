-- Arriver « en cours de route » : rattraper les questions passées (étape 6 nonies, décidé et
-- maquetté le 2026-11-26, voir docs/ecrans.md). L'arrivée des membres proprement dite (réglages
-- de l'admin, question d'entrée, retrait/blocage : étape 6 undecies) reste volontairement hors
-- de cette migration — pas encore maquettée (voir ecrans.md, « Règles communes »), contrairement
-- au rattrapage qui l'est.
--
-- joined_at : moment où le joueur a réellement rejoint la famille (accepté une fiche existante,
-- ou créé la sienne) — sert à savoir quelles questions sont « d'avant son arrivée ». Backfill des
-- joueurs déjà existants sur created_at (meilleure approximation possible, même principe que le
-- backfill de quiz_sessions.revealed_at, voir migration 20261130110000).
alter table persons add column if not exists joined_at timestamptz;
update persons set joined_at = created_at where kind = 'player' and joined_at is null;

alter table persons add column if not exists catchup_mode text check (catchup_mode in ('rattrapage', 'tout_voir'));
-- null = pas encore choisi (ou rien à rattraper) ; 'rattrapage' = en cours ; 'tout_voir' = a
-- choisi de tout voir directement, ou a touché « Tout dévoiler » en cours de route.

create table catchup_answers (
  id uuid primary key default gen_random_uuid(),
  quiz_question_id uuid not null references quiz_questions(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  answer_given jsonb,
  result text not null check (result in ('correct', 'incorrect', 'shown', 'skipped')),
  answered_at timestamptz not null default now(),
  unique (quiz_question_id, person_id)
);

create index catchup_answers_quiz_question_id_idx on catchup_answers(quiz_question_id);

alter table catchup_answers enable row level security;

create policy "members can read catchup answers in their family" on catchup_answers
  for select using (
    exists (
      select 1 from quiz_questions qq join quiz_sessions qs on qs.id = qq.session_id
      where qq.id = quiz_question_id and is_family_member(qs.family_id)
    )
  );
-- Écriture : uniquement par submit_catchup_answer (security definer), aucune policy insert/update.

-- ---------- enroll_in_open_session (usage interne) ----------
-- « Question de la semaine en cours » : s'il arrive avant sa révélation, il la reçoit comme un
-- vrai joueur (docs/ecrans.md, « Arriver en cours de route »). Les destinataires d'une session
-- sont figés à la pioche (create_quiz_session_for_family) : un joueur qui rejoint après n'a donc
-- pas de ligne question_recipients sans cet ajout explicite.
create or replace function enroll_in_open_session(p_family_id uuid, p_person_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quiz_question_id uuid;
begin
  select qq.id into v_quiz_question_id
  from quiz_questions qq
  join quiz_sessions qs on qs.id = qq.session_id
  join facts f on f.id = qq.fact_id
  where qs.family_id = p_family_id and qs.status = 'open'
    and f.author_person_id <> p_person_id
  limit 1;

  if v_quiz_question_id is not null then
    insert into question_recipients (quiz_question_id, person_id, result)
    values (v_quiz_question_id, p_person_id, 'unanswered')
    on conflict do nothing;
  end if;
end;
$$;

revoke all on function enroll_in_open_session(uuid, uuid) from public;

-- ---------- join_family_with_invite / claim_person_with_invite : joined_at + enrôlement ----------
create or replace function join_family_with_invite(p_token uuid, p_first_name text, p_last_name text, p_gender text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_person_id uuid;
begin
  select family_id into v_family_id
  from invites
  where token = p_token
    and (expires_at is null or expires_at > now());

  if v_family_id is null then
    raise exception 'Invitation invalide ou expirée';
  end if;

  select id into v_person_id
  from persons
  where family_id = v_family_id and user_id = auth.uid();

  if v_person_id is not null then
    return v_person_id;
  end if;

  insert into persons (family_id, kind, user_id, first_name, last_name, gender, joined_at)
  values (v_family_id, 'player', auth.uid(), p_first_name, p_last_name, p_gender, now())
  returning id into v_person_id;

  perform enroll_in_open_session(v_family_id, v_person_id);

  return v_person_id;
end;
$$;

revoke all on function join_family_with_invite(uuid, text, text, text) from public;
grant execute on function join_family_with_invite(uuid, text, text, text) to authenticated;

create or replace function claim_person_with_invite(p_token uuid, p_person_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_claimed_id uuid;
begin
  select family_id into v_family_id
  from invites
  where token = p_token
    and (expires_at is null or expires_at > now());

  if v_family_id is null then
    raise exception 'Invitation invalide ou expirée';
  end if;

  update persons
  set kind = 'player', user_id = auth.uid(), joined_at = now()
  where id = p_person_id
    and family_id = v_family_id
    and kind = 'profile'
    and user_id is null
  returning id into v_claimed_id;

  if v_claimed_id is null then
    raise exception 'Cette fiche a déjà été réclamée par quelqu''un d''autre, ou n''existe plus.';
  end if;

  perform enroll_in_open_session(v_family_id, v_claimed_id);

  return v_claimed_id;
end;
$$;

revoke all on function claim_person_with_invite(uuid, uuid) from public;
grant execute on function claim_person_with_invite(uuid, uuid) to authenticated;

-- ---------- get_catchup_summary ----------
-- Pour l'écran « Bienvenue » (le choix) et le bandeau de l'Historique : combien de questions
-- sont « d'avant son arrivée » (hors celles qui portent sur lui, il les connaît forcément),
-- combien sont déjà rattrapées, et faut-il encore proposer le choix.
create or replace function get_catchup_summary(p_family_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_person_id uuid;
  v_joined_at timestamptz;
  v_catchup_mode text;
  v_total int;
  v_done int;
  v_result jsonb;
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_person_id := my_person_id(p_family_id);

  select joined_at, catchup_mode into v_joined_at, v_catchup_mode
  from persons where id = v_person_id;

  select count(*) into v_total
  from quiz_questions qq
  join quiz_sessions qs on qs.id = qq.session_id
  join facts f on f.id = qq.fact_id
  where qs.family_id = p_family_id and qs.status = 'closed'
    and qs.revealed_at < v_joined_at
    and f.subject_person_id <> v_person_id;

  select count(*) into v_done
  from catchup_answers ca
  join quiz_questions qq on qq.id = ca.quiz_question_id
  join quiz_sessions qs on qs.id = qq.session_id
  where ca.person_id = v_person_id and qs.family_id = p_family_id;

  v_result := jsonb_build_object(
    'catchupMode', v_catchup_mode,
    'hasChoice', v_catchup_mode is null and v_total > 0,
    'total', v_total,
    'done', least(v_done, v_total)
  );

  return v_result;
end;
$$;

revoke all on function get_catchup_summary(uuid) from public;
grant execute on function get_catchup_summary(uuid) to authenticated;

-- ---------- set_catchup_mode ----------
create or replace function set_catchup_mode(p_family_id uuid, p_mode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  if p_mode not in ('rattrapage', 'tout_voir') then
    raise exception 'Mode invalide.';
  end if;
  update persons set catchup_mode = p_mode where id = my_person_id(p_family_id);
end;
$$;

revoke all on function set_catchup_mode(uuid, text) from public;
grant execute on function set_catchup_mode(uuid, text) to authenticated;

-- ---------- submit_catchup_answer ----------
-- Pas de validation par l'auteur en rattrapage (docs/ecrans.md) : comparée à la bonne réponse et
-- aux réponses déjà jugées par l'auteur pour cette question (même tolérance qu'en jeu normal,
-- étape 6 decies) ; identique à aucune réponse jugée → 'shown' (ni gagné ni perdu). p_answer_given
-- peut être null (« Passer et voir la réponse ») : résultat 'skipped'.
create or replace function submit_catchup_answer(p_quiz_question_id uuid, p_answer_given jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_person_id uuid;
  v_snapshot jsonb;
  v_kind text;
  v_is_match boolean;
  v_prior_decision text;
  v_result text;
begin
  select qs.family_id, qq.answer_value_snapshot, coalesce(qq.answer_kind_snapshot, t.answer_input_kind)
    into v_family_id, v_snapshot, v_kind
    from quiz_questions qq
    join quiz_sessions qs on qs.id = qq.session_id
    join facts f on f.id = qq.fact_id
    join question_templates t on t.id = f.template_id
    where qq.id = p_quiz_question_id and qs.status = 'closed';

  if v_family_id is null or not is_family_member(v_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_person_id := my_person_id(v_family_id);

  if p_answer_given is null then
    insert into catchup_answers (quiz_question_id, person_id, answer_given, result)
    values (p_quiz_question_id, v_person_id, null, 'skipped')
    on conflict (quiz_question_id, person_id) do update set answer_given = null, result = 'skipped', answered_at = now();
    return;
  end if;

  if v_kind in ('year', 'age', 'number') then
    v_is_match := (p_answer_given #>> '{}')::numeric = (v_snapshot #>> '{}')::numeric;
  else
    v_is_match := normalize_answer_text(p_answer_given #>> '{}') = normalize_answer_text(v_snapshot #>> '{}');
  end if;

  if v_is_match then
    v_result := 'correct';
  elsif v_kind = 'free_text' then
    select qr.result into v_prior_decision
      from question_recipients qr
      where qr.quiz_question_id = p_quiz_question_id
        and qr.result in ('correct', 'incorrect')
        and normalize_answer_text(qr.answer_given #>> '{}') = normalize_answer_text(p_answer_given #>> '{}')
      limit 1;
    v_result := coalesce(v_prior_decision, 'shown');
  else
    v_result := 'incorrect';
  end if;

  insert into catchup_answers (quiz_question_id, person_id, answer_given, result)
  values (p_quiz_question_id, v_person_id, p_answer_given, v_result)
  on conflict (quiz_question_id, person_id) do update set answer_given = excluded.answer_given, result = excluded.result, answered_at = now();
end;
$$;

revoke all on function submit_catchup_answer(uuid, jsonb) from public;
grant execute on function submit_catchup_answer(uuid, jsonb) to authenticated;

-- ---------- get_history_questions : conscience du rattrapage + étiquette « Sur toi » ----------
-- « Sur toi » concerne tout le monde (pas seulement en rattrapage, docs/ecrans.md) ; le masquage
-- de la réponse (catchup_status = 'todo') ne s'applique qu'en mode 'rattrapage', sur les
-- questions d'avant l'arrivée du joueur dont il n'est pas le sujet et pas encore rattrapées.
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
  fresh_comment_count bigint,
  is_about_me boolean,
  catchup_status text,
  catchup_result text,
  catchup_answer_given jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_my_person_id uuid;
  v_joined_at timestamptz;
  v_catchup_mode text;
begin
  if not is_family_member(p_family_id) then
    raise exception 'Accès refusé.';
  end if;
  v_my_person_id := my_person_id(p_family_id);
  select joined_at, catchup_mode into v_joined_at, v_catchup_mode from persons where id = v_my_person_id;

  return query
  select
    qq.id,
    qs.revealed_at,
    substitute_question_text(rtf.resolved_text, t.related_role, sp.display_name, rp.display_name, f.slot_values, sp.gender),
    rtf.resolved_kind,
    case when is_todo then null else qq.answer_value_snapshot end,
    case when is_todo then array[]::text[] else (
      select coalesce(array_agg(p.display_name order by p.display_name), array[]::text[])
      from question_recipients qr
      join persons p on p.id = qr.person_id
      where qr.quiz_question_id = qq.id and qr.result = 'correct'
    ) end,
    case when is_todo then 0 else (select count(*)::int from question_recipients qr where qr.quiz_question_id = qq.id and qr.result = 'correct') end,
    (select count(*)::int from question_recipients qr where qr.quiz_question_id = qq.id),
    (select count(*) from fact_comments fc where fc.fact_id = f.id),
    (
      select count(*) from fact_comments fc
      left join fact_comment_reads r on r.fact_id = fc.fact_id and r.person_id = v_my_person_id
      where fc.fact_id = f.id and fc.person_id <> v_my_person_id
        and fc.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
    ),
    f.subject_person_id = v_my_person_id,
    case when v_catchup_mode is distinct from 'rattrapage' or not is_catchup_eligible then null when is_todo then 'todo' else 'done' end,
    ca.result,
    ca.answer_given
  from quiz_questions qq
  join quiz_sessions qs on qs.id = qq.session_id
  join facts f on f.id = qq.fact_id
  join question_templates t on t.id = f.template_id
  join persons sp on sp.id = f.subject_person_id
  left join persons rp on rp.id = f.related_person_id
  left join catchup_answers ca on ca.quiz_question_id = qq.id and ca.person_id = v_my_person_id
  cross join lateral resolve_template_forme(t.id, qq.answer_kind_snapshot) rtf
  cross join lateral (
    select
      (qs.revealed_at < v_joined_at and f.subject_person_id <> v_my_person_id) as is_catchup_eligible
  ) elig
  cross join lateral (
    select elig.is_catchup_eligible and v_catchup_mode = 'rattrapage' and ca.id is null as is_todo
  ) todo
  where qs.family_id = p_family_id and qs.status = 'closed'
  order by qs.revealed_at desc;
end;
$$;

revoke all on function get_history_questions(uuid) from public;
grant execute on function get_history_questions(uuid) to authenticated;

-- ---------- get_revealed_question : revealedAt (bandeau « Rattrapage du dimanche... ») + repli
-- sur catchup_answers quand je n'ai pas de ligne question_recipients (arrivé après la pioche) ----------
create or replace function get_revealed_question(p_quiz_question_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_status text;
  v_revealed_at timestamptz;
  v_result jsonb;
begin
  select qs.family_id, qs.status, qs.revealed_at
    into v_family_id, v_status, v_revealed_at
    from quiz_questions qq
    join quiz_sessions qs on qs.id = qq.session_id
    where qq.id = p_quiz_question_id;

  if v_family_id is null or not is_family_member(v_family_id) then
    raise exception 'Accès refusé.';
  end if;

  if v_status is distinct from 'closed' then
    raise exception 'Cette question n''a pas encore été révélée.';
  end if;

  select jsonb_build_object(
    'questionText', substitute_question_text(rtf.resolved_text, t.related_role, sp.display_name, rp.display_name, f.slot_values, sp.gender),
    'subjectName', sp.display_name,
    'subjectPersonId', sp.id,
    'answerInputKind', rtf.resolved_kind,
    'correctAnswer', qq.answer_value_snapshot,
    'authorName', ap.display_name,
    'contextText', f.context_text,
    'revealedAt', v_revealed_at,
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'personId', qr.person_id,
        'displayName', p.display_name,
        'answerGiven', qr.answer_given,
        'result', qr.result
      ) order by p.display_name)
      from question_recipients qr
      join persons p on p.id = qr.person_id
      where qr.quiz_question_id = p_quiz_question_id
    ), '[]'::jsonb),
    'myCatchupAnswer', (
      select jsonb_build_object('answerGiven', ca.answer_given, 'result', ca.result)
      from catchup_answers ca
      where ca.quiz_question_id = p_quiz_question_id and ca.person_id = my_person_id(v_family_id)
    )
  )
  into v_result
  from quiz_questions qq
  join facts f on f.id = qq.fact_id
  join question_templates t on t.id = f.template_id
  join persons sp on sp.id = f.subject_person_id
  join persons ap on ap.id = f.author_person_id
  left join persons rp on rp.id = f.related_person_id
  cross join lateral resolve_template_forme(t.id, qq.answer_kind_snapshot) rtf
  where qq.id = p_quiz_question_id;

  return v_result;
end;
$$;

revoke all on function get_revealed_question(uuid) from public;
grant execute on function get_revealed_question(uuid) to authenticated;
