-- Retours des testeurs et suivi d'utilisation (étape 6 quattuordecies, 1re partie ; conçu le
-- 2026-12-02, lot 0 bis du brief, docs/backoffice.md). Seule la collecte est codée ici : les
-- pages Admin (points 3 à 5 de backoffice.md) viennent plus tard, avec la version web en ligne.
-- En attendant, les données se lisent dans le tableau de bord Supabase.
--
-- Sécurité : ces 5 tables ne sont lisibles ni modifiables directement par les clients (aucun
-- grant anon/authenticated dessus, RLS activée sans policy par défense en profondeur) ; tout
-- passe par les fonctions security definer ci-dessous. app_admins est rempli à la main par SQL
-- (jamais depuis l'appli) — voir la fin de ce fichier pour ajouter Sylvain.

create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  family_id uuid references families(id),   -- famille active au moment de l'envoi, peut être nulle
  type text not null check (type in ('bug', 'idee', 'jaime', 'jaimepas', 'autre')),
  message text not null,
  screen text,
  app_version text,
  platform text,
  device text,
  created_at timestamptz not null default now(),
  read_at timestamptz,      -- gérés depuis l'Admin uniquement (pas encore codé)
  done_at timestamptz,
  admin_note text
);

create table feedback_survey (
  user_id uuid primary key references auth.users(id),
  answer text check (answer in ('adore', 'bof', 'pas_trop')),   -- null si « Pas maintenant »
  comment text,
  created_at timestamptz not null default now()
);

-- Compteur minimal par compte (pas par famille), pour savoir quand proposer la question unique
-- « après la 2e révélation du compte » (backoffice.md) : rien d'autre ne compte aujourd'hui les
-- révélations vues toutes familles confondues. Incrémenté par note_reveal_seen() à l'ouverture
-- d'une question révélée (reveal.tsx) — un signal approximatif, pas un compteur exact au sens
-- comptable, dans le même esprit que le journal d'événements ci-dessous.
create table user_activity (
  user_id uuid primary key references auth.users(id),
  reveals_seen int not null default 0
);

-- Journal d'utilisation : jamais de contenu (ni souvenir, ni réponse, ni commentaire, ni texte
-- saisi), purgé automatiquement à 90 jours (tâche planifiée en bas de ce fichier). user_id est
-- nul avant connexion (device_id anonyme à la place, voir log_events).
create table app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  device_id text,
  family_id uuid references families(id),
  name text not null,
  screen text,
  props jsonb,
  app_version text,
  platform text,
  created_at timestamptz not null default now()
);

create table app_admins (
  user_id uuid primary key references auth.users(id)
);

alter table feedback enable row level security;
alter table feedback_survey enable row level security;
alter table user_activity enable row level security;
alter table app_events enable row level security;
alter table app_admins enable row level security;

-- Les tables créées par cette migration n'héritent pas automatiquement des mêmes droits que
-- celles d'avant (voir 20261202160000_restore_base_table_grants.sql pour le constat complet) :
-- service_role doit être explicite ici aussi, pour la future tâche planifiée et les scripts
-- de test. anon/authenticated n'ont delibérément aucun droit direct : tout passe par les
-- fonctions ci-dessous.
grant select, insert, update, delete on feedback, feedback_survey, user_activity, app_events, app_admins to service_role;

-- ---------- is_app_admin ----------

create or replace function is_app_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from app_admins where user_id = auth.uid());
$$;

revoke all on function is_app_admin() from public;
grant execute on function is_app_admin() to authenticated;

-- ---------- submit_feedback (« Donner mon avis ») ----------

create or replace function submit_feedback(
  p_type text, p_message text, p_screen text, p_family_id uuid,
  p_app_version text, p_platform text, p_device text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid := p_family_id;
begin
  if p_type not in ('bug', 'idee', 'jaime', 'jaimepas', 'autre') then
    raise exception 'Type de retour inconnu : %', p_type;
  end if;
  if p_message is null or length(trim(p_message)) = 0 then
    raise exception 'Message requis.';
  end if;
  -- Contexte facultatif : une famille qui n'est plus la sienne ne doit pas faire échouer l'envoi,
  -- juste être ignorée (ce n'est pas un contrôle d'accès, seulement une information de tri).
  if v_family_id is not null and not is_family_member(v_family_id) then
    v_family_id := null;
  end if;

  insert into feedback (user_id, family_id, type, message, screen, app_version, platform, device)
  values (auth.uid(), v_family_id, p_type, trim(p_message), p_screen, p_app_version, p_platform, p_device);
end;
$$;

revoke all on function submit_feedback(text, text, text, uuid, text, text, text) from public;
grant execute on function submit_feedback(text, text, text, uuid, text, text, text) to authenticated;

-- ---------- question unique après la 2e révélation ----------

create or replace function get_my_survey_prompt()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select reveals_seen from user_activity where user_id = auth.uid()), 0) >= 2
    and not exists (select 1 from feedback_survey where user_id = auth.uid());
$$;

revoke all on function get_my_survey_prompt() from public;
grant execute on function get_my_survey_prompt() to authenticated;

create or replace function submit_feedback_survey(p_answer text, p_comment text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_answer is not null and p_answer not in ('adore', 'bof', 'pas_trop') then
    raise exception 'Réponse inconnue : %', p_answer;
  end if;

  -- « Pas maintenant » (p_answer nul) compte comme une réponse : on conflict do nothing pour
  -- qu'un second appel (double clic, retour en arrière) ne redemande jamais après coup.
  insert into feedback_survey (user_id, answer, comment)
  values (auth.uid(), p_answer, nullif(trim(coalesce(p_comment, '')), ''))
  on conflict (user_id) do nothing;
end;
$$;

revoke all on function submit_feedback_survey(text, text) from public;
grant execute on function submit_feedback_survey(text, text) to authenticated;

create or replace function note_reveal_seen()
returns void
language sql
security definer
set search_path = public
as $$
  insert into user_activity (user_id, reveals_seen)
  values (auth.uid(), 1)
  on conflict (user_id) do update set reveals_seen = user_activity.reveals_seen + 1;
$$;

revoke all on function note_reveal_seen() from public;
grant execute on function note_reveal_seen() to authenticated;

-- ---------- log_events (journal d'utilisation, envoyé par lots) ----------
-- Liste et props validées le 2026-12-02 (docs/backoffice.md) : refuse tout événement hors liste,
-- et tout champ de props hors de la liste attendue pour cet événement (jamais de texte libre).
-- device_id sert avant connexion (rejoindre_*) ; une fois connecté, auth.uid() prime.

create or replace function log_events(p_events jsonb, p_device_id text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_allowed jsonb := '{
    "app_open": [],
    "screen_view": ["screen"],
    "creer_famille_etape": ["etape"],
    "creer_famille_fin": ["etape"],
    "rejoindre_carton_ouvert": ["choix"],
    "rejoindre_connecte": ["choix"],
    "rejoindre_fin": ["choix"],
    "souvenir_commence": ["theme", "forme"],
    "souvenir_theme": ["theme", "forme"],
    "souvenir_enregistre": ["theme", "forme"],
    "question_vue": ["quiz_question_id"],
    "reponse_envoyee": ["quiz_question_id"],
    "revelation_vue": ["quiz_question_id"],
    "rattrapage_fait": ["quiz_question_id"],
    "invitation_partagee": [],
    "lien_copie": [],
    "lien_regenere": [],
    "avis_ouvert": ["type", "note"],
    "avis_envoye": ["type", "note"],
    "question_unique": ["type", "note"]
  }'::jsonb;
  v_event jsonb;
  v_name text;
  v_props jsonb;
  v_allowed_keys jsonb;
  v_key text;
begin
  if v_user_id is null and (p_device_id is null or length(trim(p_device_id)) = 0) then
    raise exception 'Identifiant d''appareil requis avant connexion.';
  end if;

  for v_event in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb))
  loop
    v_name := v_event->>'name';
    v_allowed_keys := v_allowed->v_name;
    if v_allowed_keys is null then
      raise exception 'Événement inconnu : %', v_name;
    end if;

    v_props := coalesce(v_event->'props', '{}'::jsonb);
    for v_key in select jsonb_object_keys(v_props)
    loop
      if not (v_allowed_keys ? v_key) then
        raise exception 'Champ inattendu "%" pour l''événement %', v_key, v_name;
      end if;
    end loop;

    insert into app_events (user_id, device_id, family_id, name, screen, props, app_version, platform)
    values (
      v_user_id,
      case when v_user_id is null then p_device_id else null end,
      nullif(v_event->>'familyId', '')::uuid,
      v_name,
      v_event->>'screen',
      v_props,
      v_event->>'appVersion',
      v_event->>'platform'
    );
  end loop;
end;
$$;

revoke all on function log_events(jsonb, text) from public;
grant execute on function log_events(jsonb, text) to anon, authenticated;

-- ---------- purge du journal à 90 jours ----------

create or replace function purge_old_app_events()
returns void
language sql
security definer
set search_path = public
as $$
  delete from app_events where created_at < now() - interval '90 days';
$$;

revoke all on function purge_old_app_events() from public;

select cron.schedule('purge-app-events', '20 3 * * *', $$select purge_old_app_events();$$);

-- ---------- Sylvain comme gestionnaire de l'appli ----------
-- À exécuter une fois à la main (jamais depuis l'appli) : remplacer <user_id> par son identifiant
-- auth.users (select id from auth.users where email = '...'). Volontairement commenté : cette
-- migration ne doit pas déjà le faire pour un compte qu'on ne connaît pas encore ici.
-- insert into app_admins (user_id) values ('<user_id>');
