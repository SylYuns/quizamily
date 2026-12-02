-- Trouvé en vérifiant le passage à Paris (2026-12-02) : les GRANT SELECT (colonnes précises)
-- de 20261110140000_hide_answers_from_direct_reads.sql (facts, quiz_questions) et de
-- 20261127090000_grant_answer_kind_columns.sql (facts.answer_kind) n'ont pas pris lors du
-- `db push` initial sur ce nouveau projet — ces deux migrations sont pourtant marquées
-- appliquées, sans erreur signalée par le CLI. Comparé par requête directe sur
-- information_schema.column_privileges face à l'ancien projet (Irlande), ces privilèges par
-- colonne manquaient entièrement ; `facts.id` notamment, nécessaire au `.select("id")` qui suit
-- `insert()` côté appli (add-fact.tsx), faisait échouer la création d'un souvenir avec
-- « permission denied for table facts ». On les réapplique explicitement ici plutôt que de
-- modifier les migrations déjà appliquées.
grant select (
  id, family_id, template_id, subject_person_id, related_person_id, slot_values,
  author_person_id, context_text, status, created_at, answer_kind
) on facts to authenticated;

grant select (
  id, session_id, fact_id, validator_person_id, validation_completed_at, taken_over_at,
  created_at, answer_kind_snapshot
) on quiz_questions to authenticated;
