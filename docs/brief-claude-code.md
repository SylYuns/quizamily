# Brief pour Claude Code — reprise du code après la conception du 1er décembre 2026

Écrit le 2026-12-01 par Claude (conception), pour Claude Code (code, sur l'ordinateur de Sylvain relié à Supabase). Remplace le brief du 2026-11-26, dont tout le programme a été fait les 26 et 30 novembre (voir le récapitulatif en haut de `docs/roadmap.md`).

## 0. Avant de coder : planifier les tests une fois pour toutes

**Demande explicite de Sylvain** : les tests sont souvent ce qui prend le plus de temps et de calcul. Lire d'abord **tout** le programme (sections 1 et 2), puis planifier les tests avant d'écrire la première ligne :

- **Réutiliser la famille de test durable** (`test-suzanne`, `test-luc`, `test-claire`, script `scripts/test-login.mjs`). Le lot A a besoin d'**un ou deux comptes de plus** : un intrus à « retirer et bloquer », un nouveau venu pour tester la réclamation de l'administration. Les créer avec le même script, et les garder.
- **Vérifier côté serveur par des requêtes SQL** tout ce qui peut l'être : règles d'accès, fonctions `security definer`, expiration des liens, blocage, règles de « Réclamer l'administration » (en modifiant les dates `last_seen_at` / `joined_at` des comptes de test plutôt qu'en attendant 40 jours).
- **Préférer les vérifications automatiques** : `npx tsc --noEmit`, `npx expo lint`, tests unitaires sur la logique pure (par exemple : qui a le droit de réclamer, calcul du temps restant d'un lien).
- **Un seul passage de vérification à l'écran par lot**, avec la liste des cas écrite d'avance dans la roadmap, sous l'étape, puis cochée. Ce qui n'a pas pu être vérifié est noté « pas vérifié ».

## 1. À lire en premier

1. `docs/roadmap.md` : le récapitulatif en haut, l'étape **6 undecies**, et « Points à décider » (dont la question d'entrée, **mise de côté**).
2. `docs/ecrans.md`, « Règles communes », **« Arrivée des membres : invitations, réglages de l'admin, retrait »** (et l'**écran 13 « Mon compte »** pour la suite) : tout le lot A y est spécifié, y compris « Changer d'admin », le sort des contributions d'un membre retiré et la description des maquettes.
3. `docs/data-model.md` : les lignes **« À AJOUTER »** du 2026-11-26 et du 2026-12-01 (`families.admin_user_id`, `invite_policy`, `family_bans`, `persons.last_seen_at`, `admin_change_events`, alerte d'arrivée). **Ne pas créer** `entry_question` / `entry_answer` (mises de côté).
4. `docs/rgpd.md`, point 3 bis : ce que « Supprimer mon compte » supprime ou garde. « Retirer » un membre suit les mêmes règles.
5. Les maquettes, dans `docs/maquettes/soleil/` (index : `docs/maquettes/LISEZMOI.md`) :
   - Réglages, **piste B retenue** : `ReglagesB`, `ReglagesBMembres`, `ReglagesBInviter`. `ReglagesA` n'est **pas retenue**, mais sa carte « Administration » donne le contenu de la sous-page Administration, qui n'a pas de maquette à elle.
   - Volets : `ReglagesRetirer`, `ReglagesDeleguer`, `ReglagesDeleguerConfirmer` (composant `ReglagesVolet`).
   - Accueil : `AccueilMenu` (lien « Réglages de la famille » pour l'admin), `AccueilMenuMembre`, `AccueilInviter`, `AccueilReclamer` (composant `AccueilVolet`), `AccueilAnnonces`, `AccueilAnnonceReprise`. Les nouveaux paramètres de `AccueilEmbleme` sont `role`, `invitation`, `reclamer`, `arrivee` et `passation`.
   - Pour l'étape suivante (6 duodecies) : `Compte` (paramètre `vue`) et ses écrans `MonCompte`, `SupprimerAvant`, `SupprimerResume`, `EffacerTout`, `SupprimerConfirmer`, `CompteSupprime`, `QuitterFamille`, `SuppressionPrevue`. Le menu de la famille et celui du choix de famille ont une entrée « Mon compte ».
   - Reprendre telles quelles les valeurs de style (couleurs, tailles, arrondis). `support.js` est absent, c'est normal.

## 2. Programme, en lots

**Lot 0 : passer le projet Supabase de l'Irlande à Paris** (décidé par Sylvain le 2026-12-01 : **première étape**). Le projet est en `eu-west-1` (Irlande) ; une région ne se change pas, il faut un **nouveau projet en `eu-west-3` (Paris)**. On repart d'une base vide : il n'y a que des données de test. Procédure complète : `roadmap.md`, « À faire sur l'ordinateur avec Supabase » → « Changer de région Supabase ».
- **Sylvain** crée d'abord le projet dans le tableau de bord (région West EU, Paris) et te donne sa référence ; **ne rien commencer avant**.
- Puis : lier le projet, appliquer toutes les migrations (vérifier que les tâches planifiées pg_cron existent), déployer `create-quiz-session` et ses secrets, recharger les données de référence, recopier les réglages d'authentification (URL du site et de redirection, modèles d'e-mails, Resend), mettre à jour le `.env` (clé `service_role` jamais dans le dépôt), **recréer la famille de test durable** avec `scripts/test-login.mjs`.
- Vérifier (`tsc`, tests, un passage à l'écran rapide), puis noter dans la roadmap la nouvelle région et ce qui a été vérifié. L'ancien projet est mis en pause, pas supprimé tout de suite.
- Pourquoi : la page « Confidentialité » et l'écran de création de famille diront « hébergées en France » (textes de Sylvain, `ecrans.md`, écran 14) ; il faut que ce soit vrai.

**Lot 0 bis : collecter les retours et le suivi d'utilisation** (étape 6 quattuordecies, 1re partie ; décidé par Sylvain le 2026-12-02 : **juste après le lot 0**, pour que les données s'accumulent dès le premier jour du test). Tout est dans `docs/backoffice.md`, points 1 et 2 ; maquettes `AvisFormulaire`, `AvisMerci`, `AvisQuestion`, et l'entrée « Donner mon avis » dans `AccueilMenu` et `ChoixFamilleMenu`.
- **Migration** : tables `feedback`, `feedback_survey`, `app_events`, `app_admins` (`data-model.md`, « Retours, suivi d'utilisation, Admin ») ; fonction `log_events(lot)` ; aucune lecture de ces tables par les clients ; `is_app_admin()` ; tâche planifiée qui efface le journal au-delà de 90 jours ; ajouter le compte de Sylvain dans `app_admins` **à la main par SQL**.
- **Appli** : le volet « Donner mon avis » (contexte joint automatiquement : écran, famille, version, plateforme, appareil) et sa confirmation ; la question unique après la 2e révélation du compte, une seule fois (« Pas maintenant » compte comme une réponse) ; l'envoi des événements par lots (liste validée dans `backoffice.md`), **jamais de contenu** dans le journal.
- **Pas de carte sur la mesure d'utilisation dans la page Confidentialité** (refusée par Sylvain le 2026-12-02).
- **Ne dépend pas du domaine.** En attendant les pages Admin, les données se lisent dans le tableau de bord Supabase ; noter dans `backoffice.md` deux ou trois requêtes prêtes à copier (derniers retours, résumé de la question unique, événements du jour).
- **Vérifier par SQL** : un compte ordinaire ne peut lire ni `feedback` ni `app_events` ; `log_events` refuse un lot avec un champ de texte libre inattendu ; la question unique n'est proposée qu'une fois.

**Lot A : arrivée des membres et changement d'admin (étape 6 undecies)**. C'est le gros morceau.

1. **Migration**, à faire avant tout écran :
   - `families.admin_user_id`, rempli avec `created_by` pour les familles existantes. **Tout ce qui est réservé au créateur passe à l'admin** : la règle de mise à jour de `families` (emblème, migration `20261126120000_family_emblem.sql`), les invitations, les réglages et le retrait des membres. `created_by` reste le créateur historique.
   - `families.invite_policy` : `'admin_only'` par défaut, ou `'all_members'`.
   - Invitations : `expires_at` toujours rempli, à 48 h. « Générer un nouveau lien » fait expirer l'ancien. Les liens existants sans date reçoivent une date d'expiration.
   - `family_bans` : `join_family_with_invite` et `claim_person_with_invite` refusent un compte bloqué, et un lien expiré.
   - `persons.last_seen_at` : mis à jour quand le compte ouvre l'appli sur cette famille, au plus une fois par heure.
   - `admin_change_events`, et de quoi afficher l'arrivée d'un membre (`persons.joined_at` + qui a invité).
   - La **lecture des annonces** par compte, sur le modèle de « Ça discute ! » : une annonce affichée sur l'accueil **ne revient plus** à la visite suivante.
2. **Fonctions serveur** (`security definer`, avec vérification des droits à l'intérieur) :
   - créer ou renouveler le lien, selon `invite_policy` ;
   - changer `invite_policy` (admin seulement) ;
   - **retirer** un membre, en deux modes (voir le point suivant) ;
   - **déléguer** (admin → un autre membre qui a un compte, immédiat) ;
   - **réclamer l'administration** : possible si l'admin n'a pas ouvert l'appli depuis 40 jours, et seulement pour un membre arrivé **avant la dernière visite de l'admin**. Si aucun membre ne remplit cette condition, c'est ouvert à tous. Le premier qui réclame l'emporte.
   - Chaque changement d'admin écrit un `admin_change_events`.
3. **Retirer un membre** : les règles viennent de `ecrans.md`, et la plomberie est la même que pour la future suppression de compte.
   - **« Retirer »** (un vrai membre) : ses réponses, rattrapages, commentaires et réactions sont supprimés. Les souvenirs qu'il a écrits restent, avec **« Ancien membre »** comme auteur. Dans les bilans figés, son nom devient « Ancien membre ». Il peut revenir avec un nouveau lien.
   - **« Retirer et bloquer »** (un intrus) : **tout est effacé**, souvenirs écrits compris, et il est inscrit dans `family_bans`. Un nouveau lien remplace l'ancien.
   - Dans les deux cas, un profil qu'il avait réclamé redevient « sans compte ».
   - **Écrire cette logique dans une fonction réutilisable, famille par famille** : « Quitter une famille », « Supprimer mon compte » et « Effacer toutes mes données » (étape 6 duodecies, conçue le 2026-12-01) s'en serviront. **Elle doit pouvoir travailler en deux temps** : déplacer les données dans une « corbeille » côté serveur, illisible par l'appli, puis soit les **restaurer**, soit les **purger** au bout de 7 jours. Voir `data-model.md`, « Départs et effacement », et la roadmap, étape 6 duodecies. Même si le retrait par l'admin efface tout de suite (question posée à Sylvain), concevoir la fonction pour qu'elle serve aux deux.
   - **Attention** : les clés étrangères vers `auth.users` n'ont pas de règle de suppression. Étudier d'abord comment représenter « Ancien membre » (colonne d'auteur rendue vide ? personne fictive ?) et **proposer la solution à Sylvain avant de la coder** si ce n'est pas évident.
4. **Écrans** :
   - **Réglages de la famille (piste B)** : en-tête, puis 4 rubriques. « Emblème et nom » mène à l'écran de personnalisation existant. Les autres : Invitations, Membres, Administration.
   - Les volets Retirer et Déléguer (deux étapes).
   - **Menu de la famille** : pour l'admin, « Réglages de la famille » sous le nom. Pour un membre, « Admin : Sylvain », l'encadré « Seul Sylvain peut inviter… » si besoin, et l'encadré « Réclamer l'administration » quand c'est permis, suivi de sa confirmation.
   - **Inviter** devient un volet (lien, temps restant, Partager, Copier, Générer un nouveau lien) au lieu de copier le lien directement.
   - **Annonces sur l'accueil** : arrivée d'un membre (toucher → sa fiche dans l'arbre), et nouvel admin, par délégation ou par reprise.
5. **Hors de ce lot**, mais à garder en tête :
   - **l'admin ne peut pas supprimer la famille** : aucun bouton pour ça ;
   - « Supprimer mon compte » (avec délégation obligatoire pour l'admin, ou suppression de la famille s'il est le seul compte) fait partie du chantier sécurité et RGPD, plus tard.

**Lot B : intro animée de la connexion** (reportée à l'étape 6 sexies). Maquette `ConnexionIntro.dc.html` (générée par `ConnexionIntro.gen.py`, boucle de 16 s sur le canvas). Chronologie et règles dans `ecrans.md`, écran 1 : elle ne joue qu'une fois, et un double toucher la passe.

**Lot C : rattrapage, avertissement en entrant dans l'arbre ou le bilan** (reporté à l'étape 6 nonies). Maquette `ArbreRattrapage.dc.html`. Spécification dans `ecrans.md`, « Arriver en cours de route ».

**Ensuite, après ce programme** (conçu et maquetté le 2026-12-01, pas encore à coder) :
- **étape 6 duodecies, « Mon compte »** (quitter une famille, supprimer son compte, effacer ses données, délai de 7 jours restaurable) : `ecrans.md`, écran 13, et roadmap, étape 6 duodecies. Ce qu'on a décidé, pourquoi, et la solution technique proposée y sont détaillés. **À lire dès maintenant** pour bien concevoir la fonction d'effacement du lot A ;
- **étape 6 quattuordecies, 2e partie : les 4 pages Admin** (sur ordinateur, dans la version web en ligne, donc après le domaine) : `docs/backoffice.md`, points 3 à 5. La 1re partie (la collecte) est le **lot 0 bis** ci-dessus.
- **étape 6 quindecies, « Questions phares »** (petite) : un faux premier thème dans « Ajouter un souvenir » ; `ecrans.md`, écran « Créer un fait » ;
- **étape 6 terdecies, « Confiance »** (messages rassurants aux textes de Sylvain, page « Confidentialité », signaler un souvenir avec ses règles de remontée, suppression de son propre souvenir même révélé) : `ecrans.md`, écran 14, et roadmap, étape 6 terdecies.

**Éléments sans maquette** : le bouton ⋯ d'un souvenir, la sous-page « Administration », « Annuler le retrait », « Revenir dans la famille », l'en-tête des « Questions phares » et les réponses annulées sont **décrits précisément dans `ecrans.md`, écran 16** : pas besoin de maquette, construire avec les composants existants.

**Plus tard, pas dans ce programme** :
- les communes françaises (report volontaire, à cause des homonymes) ;
- la liste des films et des personnalités depuis Wikidata ;
- le reste de la sécurité et du RGPD (politique de confidentialité complète, registre, juriste, page web de suppression pour Google).

**À faire par Sylvain, pas par Claude Code** : un passage sur un **vrai téléphone**. Il doit vérifier le glissement du doigt entre les cartes, et le filtre « Nouveaux commentaires » de l'Historique.

## 3. Pièges connus

- **La famille active** est explicite dans chaque lien (`src/lib/my-family.ts`) : ne pas réintroduire de requête qui devine la famille.
- **Créateur ≠ admin** désormais. Chercher tous les `created_by = auth.uid()` sur `families`, dans les migrations comme dans le code (par exemple le menu, où « Personnaliser l'emblème » était réservé au créateur). Décider pour chacun s'il devient « admin ».
- **Normalisation des réponses libres** : une seule fonction, partagée, à ne pas dupliquer.
- **Les clés étrangères vers `auth.users`** n'ont pas de règle de suppression (voir le lot A, point 3).
- **La question d'entrée est mise de côté** : ni colonnes, ni écran, ni étape dans « Rejoindre ».
- **Les tâches planifiées** sont désactivées pendant la phase de test (roadmap). La reprise d'administration ne doit pas dépendre d'une tâche planifiée : la règle des 40 jours se calcule au moment où on ouvre le menu.

## 4. Règles de travail

- **Une étape = un commit** (ou quelques-uns), avec les lignes d'attribution habituelles.
- **Mettre à jour la doc à chaque étape** :
  - la roadmap (état, date, ce qui a été vérifié et ce qui ne l'a pas été) ;
  - `ecrans.md` et `data-model.md` si le code s'écarte de la spécification, en le signalant.
- **Ne pas trancher seul une question de conception** : la noter dans « Points à décider » et la poser à Sylvain.
- **La clé `service_role`** reste dans le `.env` local : jamais dans l'appli, jamais dans le dépôt.

## 5. Message à coller à Claude Code pour démarrer

> Bonjour ! Mets-toi à jour du GitHub, puis lis `docs/brief-claude-code.md` en entier (il a été réécrit le 1er décembre) et les documents qu'il cite. **Première étape : le passage du projet Supabase à Paris (lot 0)** ; dis-moi quand tu es prêt et je crée le nouveau projet. Ensuite, **la collecte des retours et du suivi d'utilisation (lot 0 bis)**. Avant d'écrire du code, fais-moi un plan : les étapes, les migrations, comment tu représentes « Ancien membre » quand on retire quelqu'un, comment ta fonction d'effacement prépare la « corbeille » de 7 jours de l'étape suivante (6 duodecies), et surtout **comment tu vas regrouper et optimiser les tests** (comptes de test en plus, vérifications SQL, un seul passage à l'écran par lot). Attends mon accord avant de commencer.
