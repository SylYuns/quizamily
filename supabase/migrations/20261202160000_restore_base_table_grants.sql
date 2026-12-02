-- Trouvé en vérifiant le passage à Paris (2026-12-02) : sur ce nouveau projet, les rôles
-- anon/authenticated/service_role n'avaient par défaut AUCUN droit INSERT/UPDATE/DELETE (ni
-- SELECT pour la plupart des tables) sur le schéma public — seulement REFERENCES/TRIGGER/
-- TRUNCATE. Aucune migration de ce dépôt n'a jamais eu besoin d'un GRANT explicite sur une
-- table : jusqu'ici, ces droits de base venaient du modèle par défaut que Supabase applique à
-- la création d'un projet. Ce modèle a visiblement changé entre la création du projet Irlande
-- (2026-11-06) et celle de Paris (2026-12-02) : comparé par requête directe sur
-- information_schema.role_table_grants, l'ancien projet a bien ces droits, le nouveau non.
-- On les rend donc explicites ici, pour ne plus dépendre d'un comportement par défaut qui
-- peut changer sans prévenir.
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;

-- Sauf sur facts/quiz_questions, où le SELECT au niveau table reste volontairement absent pour
-- anon/authenticated : voir 20261110140000_hide_answers_from_direct_reads.sql (lecture limitée
-- à certaines colonnes via grant select (colonnes), et aux fonctions security definer
-- get_fact_answer/get_my_fact_answers/get_revealed_question pour la valeur de réponse) et
-- 20261127090000_grant_answer_kind_columns.sql. Le grant générique ci-dessus aurait sinon
-- redonné un accès direct en lecture à ces deux tables ; service_role garde le SELECT complet
-- (déjà le cas sur l'ancien projet, utilisé par les Edge Functions et les scripts de test).
revoke select on facts from anon, authenticated;
revoke select on quiz_questions from anon, authenticated;
