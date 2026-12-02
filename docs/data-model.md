# Modèle de données

```
families
  id, name, created_by, created_at
  emblem_symbol           -- fait le 2026-11-26 (décidé le 2026-11-24) : symbole dessiné ('vache', 'lezard', 'chien', liste fermée côté appli)
  emblem_color            -- fait le 2026-11-26 : une des 8 couleurs ('bleu', 'rouge', 'jaune', 'vert', 'orange', 'rose', 'violet', 'brun')
  emblem_letters          -- fait le 2026-11-26 : 2 lettres en majuscules, par défaut les 2 premières du nom
  admin_user_id           -- À AJOUTER (2026-12-01) : l'admin actuel (un seul), au départ = created_by ;
                          -- change par « Déléguer » ou « Réclamer l'administration » (fonctions security definer) ;
                          -- created_by reste le créateur historique, les droits passent par admin_user_id
  invite_policy           -- À AJOUTER (2026-11-26) : 'admin_only' (par défaut) | 'all_members' — qui peut créer/partager le lien
  entry_question          -- ⏸ MIS DE CÔTÉ (2026-12-01, à rediscuter) — ne pas créer pour l'instant : question d'entrée (null = désactivée, par défaut)
  entry_answer            -- ⏸ MIS DE CÔTÉ (2026-12-01, même sort que entry_question) : sa réponse (comparée après
                          -- normalisation, comme les réponses libres) ; jamais renvoyée au client
-- invites.expires_at : rempli à la création (48 h), plus de lien sans expiration ; « Générer un nouveau lien » expire l'ancien

family_bans                -- À AJOUTER (2026-11-26) : comptes bloqués par l'admin (« Retirer et bloquer »)
  family_id, user_id, banned_by, created_at
  primary key (family_id, user_id)
                          -- join_family / claim_person_with_invite refusent un compte bloqué

-- Dernière visite (À AJOUTER, 2026-12-01) : persons.last_seen_at (ligne 'player' de la famille), mis à jour
-- quand le compte ouvre l'appli sur cette famille (au plus une fois par heure, pour limiter les écritures).
-- Sert à « Réclamer l'administration » : possible si l'admin n'est pas passé depuis 40 jours, et seulement
-- pour les membres dont persons.joined_at < last_seen_at de l'admin (ouvert à tous si aucun ne l'est).

admin_change_events        -- À AJOUTER (2026-12-01) : family_id, from_user_id, to_user_id, kind ('delegation' | 'reclamation'),
                          -- created_at ; pour la carte d'accueil « Claire est maintenant l'admin » (vue par chacun :
                          -- même mécanisme de lecture que « Ça discute ! »)

member_joined_events       -- À AJOUTER (ou dérivé de persons.joined_at + invites.created_by) : pour l'alerte
                          -- « Claire a rejoint la famille, invitée par Bernard » à toute la famille
                          -- Une annonce (arrivée, changement d'admin) disparaît une fois vue (2026-12-01) : une lecture
                          -- par compte, même mécanisme que « Ça discute ! » (fact_comment_reads)

-- ===== Retours, suivi d'utilisation (fait le 2026-12-02, étape 6 quattuordecies 1re partie, lot
-- 0 bis ; détail : backoffice.md ; migration 20261202170000_feedback_usage_tracking.sql). Les
-- pages Admin (2e partie de l'étape) ne sont pas encore codées. =====
feedback                   -- fait le 2026-12-02 : « Donner mon avis »
  id, user_id, family_id (famille active, peut être null), type ('bug'|'idee'|'jaime'|'jaimepas'|'autre'), message,
  screen, app_version, platform, device, created_at,
  read_at, done_at, admin_note -- gérés depuis l'Admin uniquement (pas encore codée)
feedback_survey            -- fait le 2026-12-02 : question unique après la 2e révélation (une ligne par compte, unique user_id)
  user_id, answer ('adore'|'bof'|'pas_trop'|null si « Pas maintenant »), comment, created_at
user_activity               -- fait le 2026-12-02, AJOUTÉ (pas prévu initialement ici) : compteur minimal par compte,
  user_id, reveals_seen int  -- pas par famille, incrémenté par note_reveal_seen() à chaque révélation réellement
                             -- affichée (reveal.tsx). Nécessaire pour détecter « la 2e révélation du compte » (règle
                             -- de la question unique) : rien d'autre ne comptait les révélations vues toutes
                             -- familles confondues, et le journal d'événements ci-dessous est purgé à 90 jours
                             -- (pas assez fiable pour cette règle qui doit tenir indéfiniment).
app_events                 -- fait le 2026-12-02 : journal d'utilisation, JAMAIS de contenu ; purgé au bout de 90 jours
  id, user_id (null avant connexion), device_id (anonyme, avant connexion), family_id, name, screen,
  props (jsonb : identifiants et étapes seulement), app_version, platform, created_at
  -- écrit par la fonction log_events(p_events, p_device_id) ; refuse tout événement ou champ de props hors de la
  -- liste validée le 2026-12-02 (docs/backoffice.md) ; aucune lecture pour les clients ; tâche planifiée quotidienne
  -- purge_old_app_events() (purge-app-events)
app_admins                 -- fait le 2026-12-02 : comptes gestionnaires de l'appli (Sylvain), ajoutés à la main par SQL ;
  user_id                  -- illisible pour les clients ; is_app_admin() security definer ; toutes les fonctions admin_… la vérifient
                            -- Sylvain pas encore ajouté : son compte réel sur le projet Paris attend que le SMTP soit branché

-- « Questions phares » (2026-12-02, ecrans.md, Créer un fait) : fonction get_popular_templates(person_id) security definer,
-- renvoie les 10 modèles les plus SAISIS (count(facts) par modèle, toutes familles) parmi ceux encore à renseigner pour la
-- personne ; tant qu'il y a moins de 10 familles ou moins de 100 souvenirs, 10 modèles au hasard parmi ceux à renseigner ;
-- ne renvoie que des identifiants de modèles.

fact_reports               -- À AJOUTER (2026-12-01, étape 6 terdecies) : signalements de souvenirs
  id, family_id, fact_id
  reported_by              -- le membre qui signale : JAMAIS exposé à l'admin (anonyme) ; visible du gestionnaire
                          -- (tableau de bord Supabase / futur back-office) — l'appli lit via une fonction qui l'omet
  reason                   -- 'trop_intime' | 'blessant_offensant' | 'autre' | null (facultatif)
  created_at
  status                   -- 'open' | 'removed' (souvenir retiré, définitif) | 'kept' (gardé par l'admin)
  decided_by, decided_at
  appealed_at              -- le signalant fait appel après « Garder » → remonte à l'équipe
  escalated_at, escalation_reason -- 'plusieurs_membres' (≥ 2 signalants distincts) | 'appel' | 'sans_decision_8_jours' (tâche planifiée)
  -- unique (fact_id, reported_by) : un seul signalement par membre et par souvenir ; e-mail au gestionnaire quand le domaine existera
  -- l'auteur est prévenu du retrait avec la raison (pas le signalant) ; ni l'admin ni l'auteur ne lisent reported_by

-- ===== Départs et effacement (conçu le 2026-12-01, étape 6 duodecies ; écrans : ecrans.md, écran 13 ;
-- règles : rgpd.md, points 3 bis et 3 ter). PROPOSITION, à confirmer par Claude Code au moment de coder. =====
departure_requests         -- À AJOUTER : une demande de départ en attente d'effacement définitif
  id
  user_id                  -- le compte qui part
  scope                    -- 'account' (Supprimer mon compte / Effacer toutes mes données)
                          -- | 'family' (Quitter une famille) | 'removal' (Retirer par l'admin, si la corbeille
                          -- s'applique aussi au retrait : question posée à Sylvain le 2026-12-01)
  family_id                -- null pour 'account' (toutes ses familles)
  level                    -- 'leave' (garder les souvenirs sur soi et la fiche) | 'erase_all' (les effacer aussi)
  erase_written            -- bool : effacer aussi les souvenirs écrits (sinon signés « Ancien membre »)
  requested_at
  purge_at                 -- requested_at + 7 jours : effacement définitif automatique (tâche planifiée)
  restored_at, purged_at   -- l'un ou l'autre, une fois la demande close

-- Corbeille (proposition) : au clic, les lignes concernées sont DÉPLACÉES dans un schéma que l'appli ne peut
-- pas lire (ex. schéma `trash`, aucune règle d'accès pour les clients), avec la demande (departure_request_id)
-- et ce qu'il faut pour défaire l'anonymisation (quels souvenirs étaient signés par lui avant « Ancien membre »).
-- Restaurer = remettre les lignes à leur place ; purge à purge_at = supprimer les lignes de la corbeille puis,
-- pour scope 'account', le compte auth.users (fonction serveur avec la clé service_role, jamais dans l'appli).
-- Avantage : aucune requête de l'appli n'a besoin d'un filtre « compte en suppression ».
-- Pendant les 7 jours : la fiche de la personne n'est PAS réclamable (exclue de get_invite_unclaimed_persons) ;
-- le compte, s'il se reconnecte, ne voit que l'écran « Suppression prévue » (Restaurer / confirmer le départ).
-- Ne reviennent pas à la restauration : le rôle d'admin (délégué avant), les bilans figés pendant l'absence,
-- le résultat des révélations passées pendant l'absence.
-- « Ancien membre » : comment le représenter (auteur rendu vide ? personne fictive « Ancien membre » ?) est à
-- proposer par Claude Code ; la même représentation sert au retrait d'un membre (étape 6 undecies).
-- Téléchargement de ses souvenirs (« Mon compte ») : données brutes (JSON ou CSV), décidé le 2026-12-01.
-- Retrait par l'admin : « Retirer » passe aussi par la corbeille de 7 jours (scope 'removal', l'admin peut annuler) ;
-- « Retirer et bloquer » efface tout de suite (décidé le 2026-12-01).

persons
  id, family_id
  kind                   -- 'player' | 'profile' (sans compte) | 'referenced' (juste mentionnée)
  user_id                -- nullable, rempli si kind='player'
  first_name, last_name   -- stockés séparément (pas juste display_name) pour rester faciles à
                           -- corriger/trier individuellement ; last_name peut être vide ('') si
                           -- pas encore connu, jamais null
  display_name            -- colonne générée (first_name || ' ' || last_name, trim) : toujours
                           -- à jour automatiquement, en lecture seule (ne pas l'écrire dans un
                           -- insert/update, Postgres refuse)
  relationship_label
  gender                   -- 'homme' | 'femme' ; nullable (pas toujours connu, ex: personne juste référencée)
  is_central              -- true si "personne centrale"
  is_deceased
  created_by, created_at

relationships
  id, family_id, person_a_id, person_b_id
  relation_type            -- 'parent_of' (person_a = parent, person_b = enfant) | 'spouse_of' | 'sibling_of'
                           -- sibling_of (2026-11-10) : lien direct entre adelphes dont on ne connaît pas les
                           -- parents ; symétrique comme spouse_of (une ligne par paire, sens quelconque)
  created_by, created_at

invites
  id, family_id, token, created_by, expires_at
  -- lien partagé avec plusieurs membres (pas à usage unique), donc pas de suivi "utilisé par X"

question_templates         -- catalogue global, édité par nous (pas par les familles)
  id, category, template_text, slot_config, answer_input_kind
  -- answer_input_kind: 'date' | 'year' | 'age' | 'number' | 'country' | 'city' | 'place' | 'first_name' | 'list' | 'free_text'
  -- 'place' : l'auteur du fait choisit entre pays et commune ; 'list' : liste de référence enrichissable
  -- list_category : catégorie de list_items proposée (ex : 'musique' pour premier-concert-artiste) ; null = toutes
  -- catalogue source : docs/question-templates.toml
  -- fait le 2026-11-26 (décidé le 2026-11-24, « forme de la réponse », voir ecrans.md écran 5) :
  --   answer_forms   text[] : types entre lesquels l'auteur choisit, le premier = answer_input_kind
  --                  (null = un seul type) ; ex : {date,year,age}
  --   template_text_neutral  question sans présumer du type (« Quand… », « Où… »), pour la liste
  --   form_texts     jsonb : {"year": {"text": "...", "recap": "..."}, ...} pour les types autres
  --                  que celui par défaut (TOML : formes, text_neutre, [template.forme.<type>])
  --                  remplis pour les 17 templates concernés par scripts/build-question-templates.mjs
  -- fait le 2026-11-30 (décidé le 2026-11-25, étape 6 octies) :
  --   slot_options   jsonb nullable : { "<slot>": [{ "label": "...", "texte": "..." }, ...] } — choix fermé
  --                  proposé à l'auteur pour un élément choisi qui n'est pas <pays> (ex : <diplome>) ;
  --                  `texte` (déjà avec son déterminant, « son bac ») est stocké tel quel dans
  --                  facts.slot_values au moment du choix — aucune relecture de slot_options n'est
  --                  nécessaire pour l'affichage (question, récapitulatif), seulement à l'écriture
  --                  (src/app/add-fact.tsx, généralisé depuis le mécanisme jusqu'ici propre à <pays>)

list_items                 -- valeurs des listes de référence enrichissables (animaux, sports, voitures, metiers, films, personnalites)
  id, list_name, value
  category                  -- sous-liste (ex : 'musique', 'politique' pour personnalites) ; null pour les listes non découpées
  search_key                -- normalize_answer_text(value), rempli par trigger ; sert à search_list_items()
  -- sources : data/listes/ (voir data/listes/LISEZMOI.md), migration générée par scripts/build-list-items.mjs
  -- recherche : search_list_items(list_name, query, category, family_id, limit) — droits de l'appelant (RLS)
  status                    -- 'pending' (visible seulement dans la famille qui l'a ajoutée) | 'approved' (global, visible de toutes les familles)
  family_id                 -- rempli si status='pending' ; null une fois 'approved'
  created_by_person_id, created_at

facts
  id, family_id, template_id
  subject_person_id, related_person_id   -- related_person_id nullable (si le template implique une relation)
  slot_values                             -- jsonb nullable : éléments choisis par l'auteur (ex : {"pays": "Italie"})
  author_person_id
  answer_value, answer_history           -- jsonb: historique des corrections
  answer_kind                             -- fait le 2026-11-26 (2026-11-24) : type de réponse choisi par l'auteur parmi
                                          -- question_templates.answer_forms ; null = answer_input_kind du template.
                                          -- Modifiable tant que le fait n'est pas posé (comme la réponse).
  pending_correction                      -- jsonb nullable: proposition en attente de validation
  context_text
  status, created_at

fact_attachments
  id, fact_id, kind        -- 'image' | 'audio'
  url, author_person_id, created_at

quiz_sessions
  id, family_id, status, opens_at, closes_at
  revealed_at              -- fait le 2026-11-30 (2026-11-24, Historique) : moment réel de la révélation, rempli par
                           -- close_quiz_session() (seul point de passage des 3 chemins : révélation manuelle,
                           -- automatique, règles de délai) ; reprise = closes_at pour les semaines déjà terminées
                           -- (migration 20261130110000). closes_at est la date limite prévue, pas le moment de la
                           -- révélation (qui peut être plus tôt). Sert à savoir dans quel mois compte une question
                           -- (fuseau Europe/Paris).

quiz_questions
  id, session_id, fact_id
  answer_value_snapshot    -- valeur correcte au moment de la pioche (sert au recalcul si correction ultérieure)
  -- fait le 2026-11-26 (2026-11-24) : answer_kind_snapshot, le type de réponse du fait au moment de la pioche
  -- (sert à submit_answer pour comparer, à Répondre pour afficher le bon champ, à la révélation)
  validator_person_id      -- free_text : auteur du fait, ou membre ayant pris la main
  validation_completed_at  -- nullable ; free_text : la question n'est révélée qu'une fois rempli
  taken_over_at            -- nullable, rempli si un autre membre a pris la main

question_recipients
  id, quiz_question_id, person_id
  answer_given, result      -- 'correct' | 'incorrect' | 'unanswered' | 'voided' | 'pending_validation'
  answered_at
  validated_by_person_id, validated_at   -- nullable ; null si validation automatique (réponse identique après normalisation)

-- fait le 2026-11-30 (décidé et maquetté le 2026-11-26, ecrans.md « Arriver en cours de route ») : rattrapage des
-- questions posées avant l'arrivée d'un membre. Table à part de question_recipients pour que ces réponses ne
-- comptent dans AUCUNE statistique.
catchup_answers
  id, quiz_question_id, person_id
  answer_given             -- nullable (null si passée)
  result                   -- 'correct' | 'incorrect' | 'shown' (saisie libre identique à aucune réponse déjà jugée :
                           --  réponse affichée, ni gagné ni perdu ; si elle est identique à une réponse acceptée ou
                           --  refusée par l'auteur, même décision → 'correct' / 'incorrect')
                           -- | 'skipped' (« Passer et voir la réponse » ou « Tout dévoiler »)
  answered_at
  unique (quiz_question_id, person_id)
-- et sur persons (par famille) :
--   joined_at              -- fait le 2026-11-30 : moment où le joueur a réellement rejoint la famille (accepté) ;
--                             les questions révélées avant cette date sont « d'avant son arrivée »
--   catchup_mode           -- fait le 2026-11-30 : null (pas encore choisi / rien à rattraper) | 'rattrapage' | 'tout_voir'
-- Les bonnes réponses des questions déjà révélées restent lisibles par tous les membres : le masquage en mode
-- rattrapage est une règle de jeu côté appli, pas une protection (contrairement aux questions en cours).

-- Fait le 2026-11-30 (2026-11-24) : archive des stats du mois pour le Bilan du mois (écran 12 bis), figée le 1er
-- de chaque mois pour le mois précédent par une tâche planifiée (pg_cron, freeze_all_families_previous_month,
-- comme la pioche et la révélation). Le mois en cours est calculé en direct (compute_monthly_person_stats) ; une
-- fois figé (ON CONFLICT DO NOTHING dans freeze_monthly_stats), un mois ne bouge plus (une correction acceptée
-- après coup ne le modifie pas). get_monthly_bilan lit les tables figées si elles existent pour le mois demandé,
-- recalcule en direct sinon (mois en cours, ou filet de sécurité si la tâche n'est pas encore passée).
monthly_person_stats       -- une ligne par joueur et par mois
  family_id, month (date : 1er jour du mois), person_id
  correct_count            -- bonnes réponses (result = 'correct') aux questions révélées dans le mois
  received_count           -- questions reçues (l'auteur d'un fait ne reçoit pas sa propre question)
  answered_count           -- réponses données (≠ 'unanswered')
  facts_added_count        -- souvenirs ajoutés dans le mois (facts.created_at)
  authored_count           -- questions du mois dont il était l'auteur (« Les auteurs du mois »)
  best_streak              -- plus longue suite de bonnes réponses d'affilée dans le mois, dans l'ordre des révélations
  podium_rank              -- 1, 2, 3 ou null (égalités : même rang, la marche est partagée)
  titles                   -- text[] : 'coup_de_maitre' | 'plume_or' | 'toujours_present'
  primary key (family_id, month, person_id)

monthly_family_stats       -- une ligne par famille et par mois
  family_id, month
  questions_revealed       -- nombre de questions révélées dans le mois
  correct_total, expected_total   -- jauge « Ensemble, N bonnes réponses sur M »
  primary key (family_id, month)

fact_reactions              -- existe déjà (migration init) ; complété le 2026-11-30 (2026-11-25) :
  id, fact_id, person_id, emoji, created_at
                           -- emoji limité aux 6 de l'appli (check : 😮 😂 ❤️ 👏 🤔 👍) ; unique (fact_id, person_id, emoji) :
                           -- plusieurs emojis différents par personne, chacun une fois ; toucher = ajouter/retirer.
                           -- Insertion refusée tant que le fait n'est pas révélé (fact_is_revealed(), policy insert).

fact_comments               -- existe déjà ; complété le 2026-11-30 (2026-11-25) :
  id, fact_id, person_id, body, created_at
  updated_at                -- fait le 2026-11-30 : modification de son propre commentaire (« modifié »)
                           -- suppression : seulement son propre commentaire ; texte seul (pas de photo : les photos iront
                           -- sur le souvenir lui-même, fact_attachments). Insertion refusée tant que le fait n'est pas révélé.

fact_comment_reads          -- fait le 2026-11-30 (2026-11-25) : pour signaler les nouveaux commentaires (accueil, Historique)
  person_id, fact_id, last_read_at
  primary key (person_id, fact_id)
                           -- mis à jour quand le joueur ouvre la discussion (src/components/fact-discussion.tsx) ;
                           -- « nouveaux » = commentaires des autres créés après last_read_at (ou tous, s'il n'y a pas de ligne).
                           -- get_unread_discussion_summary (accueil) et get_history_questions.fresh_comment_count
                           -- (Historique, Bilan du mois) s'appuient dessus.
```

## Notes de conception

- **Réactions et commentaires (conçu le 2026-11-25)** : réagir et commenter seulement sur un souvenir **déjà révélé** dans la famille (vérifié côté serveur : la question est dans une session `closed`), par un membre de la famille (`is_family_member`) ; pas de limite de temps. Détail de l'écran : `ecrans.md`, écran 8.
- **Historique : stats du mois (décidé le 2026-11-24)** : mois **calendaire** (fuseau Europe/Paris), d'après `quiz_sessions.revealed_at`. Mois en cours : calculé en direct par une fonction serveur ; mois terminés : lus dans `monthly_person_stats` / `monthly_family_stats`, **figées le 1er du mois** (choix de Sylvain, plutôt que tout recalculer : le palmarès ne change plus après coup). Règles de calcul : podium = **bonnes réponses seulement** (ni souvenirs ajoutés ni participation, ni point compensatoire pour les auteurs — refusé par Sylvain : « ça n'a pas de sens ») ; comptes faits sur les **questions reçues** ; Coup de maître = seul joueur à avoir trouvé une question du mois ; Plume d'or = le plus de souvenirs ajoutés ; Toujours présent = a répondu à toutes les questions reçues ; égalités partagées partout. Lecture : membres de la famille (RLS `is_family_member`) ; écriture : seulement la tâche planifiée (fonction `security definer`).
- **Emblème de la famille (décidé le 2026-11-24, à coder)** : `families.emblem_symbol`, `emblem_color`, `emblem_letters`, remplis à la création (tirage au hasard proposé, modifiable). Les familles existantes reçoivent un emblème au hasard dans la migration. **Seul le créateur (`families.created_by`) peut les modifier** : fonction `security definer` dédiée (ou policy `update` limitée à `created_by = auth.uid()` et à ces 3 colonnes), les autres membres ne peuvent que les lire. Voir `ecrans.md`, « Règles communes ».
- **`answer_input_kind`** détermine le widget de saisie (date picker, dropdown pays, autocomplétion ville/prénom basée sur `SELECT DISTINCT answer_value` de la famille, etc.). Pour les types guidés, la validation est entièrement automatique.
- **`free_text`** : l'auteur du fait et les joueurs saisissent librement. Une réponse identique à la bonne réponse après normalisation (minuscules, sans accents, sans espaces superflus, tirets ni apostrophes) est validée automatiquement ; les autres passent en `pending_validation` jusqu'à la décision du validateur.
- **Réponse des joueurs** : les joueurs répondent avec le même widget que l'auteur du fait (déterminé par `answer_input_kind`), pas de QCM en V1.
- **Risque identifié (2026-11-09), corrigé le 2026-11-10** : sur l'écran de réponse, `AnswerInput` (option `hideFamilyItems`) ne propose plus que les valeurs validées de la liste globale. Constat d'origine : pour le type `list`, le widget de réponse propose en autocomplétion les valeurs déjà connues (`list_items`), exactement comme à la création du fait. Si peu de valeurs existent pour une liste donnée dans une famille (cas extrême : une seule, celle que l'auteur vient d'ajouter en créant le fait), la suggestion révèle trivialement la bonne réponse avant même de répondre. Pas un problème avec peu de testeurs, mais à surveiller avant une ouverture plus large — pistes possibles : mélanger les suggestions avec d'autres valeurs de la liste globale, ou ne pas distinguer visuellement "la seule option" comme suspecte.
- **Unicité des faits** : un seul fait par combinaison (`template_id`, `subject_person_id`, `related_person_id`, valeur des éléments choisis comme `<pays>`). Les éléments choisis doivent donc être stockés sur `facts` (ex : colonne jsonb `slot_values`).
- **Destinataires** : `question_recipients` n'inclut jamais l'auteur du fait ; il inclut le sujet s'il a un compte (`kind='player'`).
- **`answer_value_snapshot`** sur `quiz_questions` permet de recalculer le résultat de chaque `question_recipients` après une correction : comparer `answer_given` à la fois à l'ancienne valeur (snapshot) et à la nouvelle valeur (`facts.answer_value` courant).
- **`contribution_stats`** (score de contribution par membre) est une vue calculée à partir de `facts.author_person_id`, pas une table dédiée.
- **`list_items` (état au 2026-11-19)** : listes préparées (`data/listes/`, voir « Feuille de route », étape 2, point 5 dans `roadmap.md`) ; films et personnalités restent à générer depuis Wikidata. Aucun mécanisme ne fait encore passer une valeur `pending` d'une famille en `approved` (liste globale). En réponse, un joueur ne voit que les valeurs `approved` : une valeur ajoutée par l'auteur du fait n'est donc pas proposée aux joueurs tant qu'elle n'est pas validée (ils doivent la taper en entier).
- **`gender`** sert à filtrer les templates à condition (`femme`/`homme`) et à l'accord grammatical des questions et du récapitulatif (notation `{forme_homme|forme_femme}`, `src/lib/gender.ts` côté app et `apply_gender_tokens()` côté base, 2026-11-18 ; masculin si non renseigné). Si non renseigné, un template conditionné par le genre n'est simplement pas proposé (défaut permissif, pas de blocage).
- **`fact_attachments`** : un fait peut avoir plusieurs pièces jointes (photo d'archive, enregistrement audio), affichées à la révélation comme le contexte texte. Fonctionnalité repoussée après le MVP (voir `roadmap.md`), mais le modèle de données la supporte dès maintenant.
- **RLS en place, mais incomplet par design pour l'instant** (voir `supabase/migrations/20261106130000_rls_policies.sql`, `20261109170000_question_recipients_answer_policy.sql` et `20261109190000_reveal_and_secure_answers.sql`) : l'accès est scopé par famille partout, mais des points restent volontairement en dehors de la RLS générique :
  - **Résolu (2026-11-09)** : `facts.answer_value` / `quiz_questions.answer_value_snapshot` ne sont plus envoyés au client avant la révélation. Pas via une policy RLS (qui filtre par ligne, pas par colonne) : via des fonctions `security definer` dédiées — `submit_answer` calcule juste/faux côté serveur sans jamais renvoyer la bonne réponse, `reveal_current_question` déclenche la révélation (auteur uniquement, une fois tout le monde répondu), `get_revealed_question` expose tout une fois la session fermée. La policy d'écriture directe sur `question_recipients` (ajoutée avec l'écran "répondre") a été retirée : elle aurait permis à un joueur de s'auto-attribuer "juste" sans passer par `submit_answer`. **Complété le 2026-11-10** (migration `20261110140000_hide_answers_from_direct_reads.sql`) : `facts.answer_value`, `answer_history`, `pending_correction` et `quiz_questions.answer_value_snapshot` ne sont plus lisibles du tout par le rôle `authenticated` (privilèges par colonne : `revoke select` sur la table, `grant select` sur les autres colonnes). L'appli lit ces valeurs par `get_fact_answer(fact)` (auteur du fait, ou tout membre une fois le fait révélé) et `get_my_fact_answers(famille)` (« Mes faits »). L'écriture par l'auteur et les fonctions `security definer` ne sont pas concernées. Conséquence : ne jamais faire de `select *` (ni d'embed `facts (*)`) sur ces deux tables côté client, la requête serait refusée.
  - `question_recipients` ne laisse chacun voir que sa propre réponse tant que la session est `open` ; une fois `closed` (révélée), `get_revealed_question` expose les réponses de tout le monde (toujours pas une policy RLS élargie, pour les mêmes raisons).
  - **Résolu (2026-11-09)** : validation des réponses libres (écran 7, `src/app/validate.tsx`) via `get_pending_validations`/`validate_pending_answers` (`security definer`, voir `supabase/migrations/20261109200000_validate_free_text_answers.sql`), auteur uniquement — ces fonctions ne renvoient jamais qui a donné quelle réponse (anonymat du concept), seulement la valeur groupée et son nombre d'occurrences. `reveal_current_question` refuse désormais de révéler tant qu'il reste des réponses "en attente de validation" (avant, elles étaient silencieusement comptées incorrectes). Pas encore de "prise de main" (un autre joueur reprenant la validation après 7 jours) ni de notifications/relances à l'auteur.
  - **Résolu (2026-11-09, suite)** : fuite d'anonymat repérée par l'utilisateur — `get_pending_validations` exposait ses groupes en temps réel, ce qui, combiné à "qui a répondu" (visible par nom sur l'écran "Ma question"), rendait un groupe de taille 1 trivialement attribuable à la personne dont le ✓ venait d'apparaître. Corrigé (`supabase/migrations/20261109210000_gate_validation_anonymity.sql`) : la fonction ne renvoie des groupes (en attente et auto-validés) que si plus des 2/3 des destinataires ont répondu, ou si on est à moins de 24h de la deadline (même calcul que la première relance prévue dans `concept.md`, pas encore de vraies notifications).
  - **Résolu (2026-11-09, suite)** : corrections (écran 8, voir `ecrans.md`) via `propose_correction`/`validate_correction` (`security definer`, voir `supabase/migrations/20261109220000_corrections.sql`) — n'importe quel membre sauf l'auteur propose, l'auteur valide, et une correction acceptée recalcule rétroactivement `question_recipients.result` ('voided' pour ceux qui avaient répondu l'ancienne valeur et étaient comptés "correct", 'correct' pour ceux qui avaient répondu la nouvelle) sur **toutes** les sessions ayant utilisé ce fait, pas que la dernière. `facts.answer_value` change ; `quiz_questions.answer_value_snapshot` ne change jamais (reste la valeur affichée au moment de la pioche, sert de référence "ancienne valeur" pour le recalcul).
- **Rejoindre une famille** se fait via deux fonctions `security definer` (`supabase/migrations/20261106150000_invite_join_flow.sql`), pas directement par des policies sur `invites`/`families` : un visiteur pas encore membre ne peut pas les lire via RLS normale.
  - `get_invite_preview(token)` : aperçu avant de rejoindre (nom, emblème, prénom du créateur, initiales, membres/souvenirs) — remplace `get_invite_family_name` depuis le 2026-11-30.
  - `join_family_with_invite(token, first_name, last_name, gender)` : crée la fiche `persons` (`kind='player'`) du nouvel arrivant. Ne redemande pas son lien de parenté avec chaque personne centrale : `relationship_label` reste pour l'instant un champ simple posé par le créateur de la famille sur sa propre perception (ex: "Grand-mère" = grand-mère du créateur), pas une relation par paire (créateur, joueur, personne centrale) — un vrai arbre par paires existe maintenant via `relationships` (arbre familial, voir `ecrans.md`), mais `relationship_label` lui-même n'a pas été migré vers ce modèle.
- **`persons.first_name`/`last_name` séparés (2026-11-10)** : jusqu'ici un seul champ `display_name` texte libre, rempli en concaténant prénom/nom côté client dès la création. Migré vers deux colonnes stockées (`last_name` peut être `''`, jamais `null`) + `display_name` devenu une colonne générée (`first_name || ' ' || last_name`, stored). Toute lecture existante de `display_name` continue de fonctionner sans changement ; un insert/update ne peut plus fournir `display_name` directement (Postgres le refuse), il faut écrire `first_name`/`last_name`. Permet de corriger un nom de famille manquant (ex: "Dédé") directement dans Table Editor sans retaper le prénom.