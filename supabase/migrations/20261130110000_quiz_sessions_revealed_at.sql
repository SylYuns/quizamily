-- Historique (écran 12) / Bilan du mois (écran 12 bis) : le mois d'une question se calcule sur
-- le moment RÉEL de sa révélation (fuseau Europe/Paris), pas sur closes_at (la date limite
-- prévue, qui peut être plus tôt que la révélation si elle attendait une validation libre).
-- Voir docs/data-model.md.
alter table quiz_sessions add column if not exists revealed_at timestamptz;

-- Sessions déjà closes avant cette colonne : seule approximation possible, closes_at (voir
-- data-model.md, « reprise = closes_at pour les semaines déjà terminées »).
update quiz_sessions set revealed_at = closes_at where status = 'closed' and revealed_at is null;

-- close_quiz_session() est le seul point de passage commun aux trois chemins de révélation
-- (manuelle, automatique à la deadline, automatique après la dernière validation en retard —
-- voir supabase/migrations/20261110110000_reveal_timing_rules.sql) : un seul endroit à patcher.
create or replace function close_quiz_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update question_recipients
    set result = 'incorrect'
    where quiz_question_id in (select id from quiz_questions where session_id = p_session_id)
      and result = 'unanswered';

  update quiz_sessions set status = 'closed', revealed_at = now() where id = p_session_id and status = 'open';
end;
$$;

revoke all on function close_quiz_session(uuid) from public;
