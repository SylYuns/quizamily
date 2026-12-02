# Retours des testeurs, suivi d'utilisation et Admin

Conçu le 2026-12-02 avec Sylvain (étape 6 quattuordecies de la roadmap). Maquettes : `docs/maquettes/soleil/` — côté appli `Avis*`, côté Admin `Admin*` (section « Retours des testeurs, suivi d'utilisation et Admin » du canvas). Rien n'est encore codé.

## Pourquoi

Sylvain veut faire tester l'appli à plusieurs familles de proches. Pendant ce test, il lui faut :

1. **recueillir les retours** des testeurs sans qu'ils se perdent dans les messages ;
2. **suivre ce que font les utilisateurs** (qui joue, où ça décroche) ;
3. **un vrai tableau de bord** pour lire tout ça et agir (signalements remontés, valeurs ajoutées aux listes de référence).

## Décisions (Sylvain, 2026-12-02)

- **« Donner mon avis »** dans le menu de la famille et dans celui du choix de famille.
- **Une question unique** « Comment trouves-tu Quizamily jusqu'ici ? », posée **une seule fois par compte**, après **sa 2e révélation**.
- **Suivi d'utilisation complet** : les indicateurs calculés à partir des données existantes **et** un petit **journal d'utilisation** (écrans ouverts, étapes terminées ou abandonnées).
- **Option A : une partie « Admin » dans la version web de l'appli**, réservée au compte du gestionnaire (Sylvain). Écartée : un outil de tableau de bord extérieur (Grafana, Metabase…) — un service de plus, chez un tiers, et pas d'actions possibles.
- **L'Admin se consulte sur ordinateur** : maquettes en format écran large (1280 px), pas de version téléphone.
- **Ordre de codage (2026-12-02)** : la **collecte** (retours, question unique, journal) est le **lot 0 bis du brief**, juste après le passage de Supabase à Paris, pour que les données s'accumulent dès le premier jour du test ; elle ne dépend pas du domaine. Les **pages Admin** viennent après, avec la version web en ligne ; en attendant, les données se lisent dans le tableau de bord Supabase.

## 1. Côté appli : recueillir les retours

### « Donner mon avis » (`AvisFormulaire`, `AvisMerci`)

- **Entrée** : dans le menu de la famille, au-dessus de « Mon compte », avec une icône de bulle, en brun (mise en avant pendant le test) ; dans le menu du choix de famille, au-dessus de « Mon compte ».
- **Volet** : « Donner mon avis » — « Un bug, une idée, un coup de cœur ? Tout m'aide à améliorer Quizamily. » ; 5 choix (🐞 Un bug, 💡 Une idée, ❤️ J'aime, 👎 Je n'aime pas, Autre ; un seul, obligatoire) ; un champ de texte (obligatoire) ; la note « Pour m'aider à comprendre, l'écran où tu étais, ta famille et ton modèle de téléphone sont joints au message. » ; « Envoyer », « Annuler ».
- **Joint automatiquement** : l'écran d'où le volet a été ouvert, la famille active, la version de l'appli, la plateforme (iOS, Android, web) et le modèle de téléphone ou le navigateur.
- **Confirmation** : « Merci ! Sylvain lira ton message. », « Fermer ».
- Pas de pièce jointe (capture d'écran) pour l'instant : demanderait le stockage de fichiers.

### Question unique (`AvisQuestion`)

- Volet par-dessus la révélation, **la 2e révélation que voit le compte** (toutes familles confondues), **une seule fois** : « Comment trouves-tu Quizamily jusqu'ici ? », 3 visages (😀 J'adore, 😐 Bof, 🙁 Pas trop), un mot facultatif, « Envoyer » ou « Pas maintenant », et « On ne te le demandera qu'une fois. Tu peux toujours « Donner mon avis » depuis le menu. »
- « Pas maintenant » compte comme une réponse (ignorée) : la question ne revient pas.

## 2. Le journal d'utilisation

- **Ce qu'on note** : des **événements** (liste ci-dessous), **jamais de contenu** (ni souvenirs, ni réponses, ni commentaires, ni texte saisi).
- **Où** : dans la base Supabase (Paris), table `app_events`. **Aucun outil extérieur** (pas de Google Analytics, pas de Firebase).
- **Combien de temps** : **90 jours**, puis effacement automatique (tâche planifiée).
- **Page Confidentialité** : **pas de carte sur la mesure d'utilisation** — le texte proposé (« Mesurer pour améliorer ») a été **refusé par Sylvain le 2026-12-02** et retiré de la maquette. À rediscuter avant l'ouverture au public (information des utilisateurs, `rgpd.md`).
- **Envoi** : l'appli met les événements en attente et les envoie par lots (au plus toutes les 30 secondes et à la mise en arrière-plan), par une fonction serveur `log_events(lot)` ; les clients ne peuvent **pas lire** la table.

### Liste des événements (validée le 2026-12-02, à compléter au codage)

| Événement | Quand | Détails (`props`, jamais de texte libre) |
|---|---|---|
| `app_open` | ouverture ou retour au premier plan | — |
| `screen_view` | ouverture d'un écran clé | `screen` (accueil, arbre, ajouter, répondre, révélation, valider, historique, bilan, réglages, mon_compte…) |
| `creer_famille_etape` / `creer_famille_fin` | chaque étape du parcours de création / fin | `etape` (1 à 5) |
| `rejoindre_carton_ouvert` / `rejoindre_connecte` / `rejoindre_fin` | parcours d'invitation | `choix` (profil existant ou nouveau) ; avant connexion, identifiant anonyme de l'appareil |
| `souvenir_commence` / `souvenir_theme` / `souvenir_enregistre` | ajout d'un souvenir | `theme`, `forme` |
| `question_vue` / `reponse_envoyee` / `revelation_vue` / `rattrapage_fait` | le jeu | `quiz_question_id` |
| `invitation_partagee` / `lien_copie` / `lien_regenere` | invitations | — |
| `avis_ouvert` / `avis_envoye` / `question_unique` | retours | `type`, `note` |

**Abandons** (calculés, pas notés) : `souvenir_commence` sans `souvenir_enregistre` dans les 30 minutes ; `creer_famille_etape` sans `creer_famille_fin` dans les 24 heures (avec la dernière étape atteinte) ; `rejoindre_carton_ouvert` sans `rejoindre_fin` dans les 7 jours.

## 3. Les indicateurs (page « Tableau de bord »)

Période au choix : cette semaine, 30 jours, depuis le début. Calculés côté serveur par des fonctions réservées au gestionnaire.

| Indicateur | Définition |
|---|---|
| **Familles actives** | familles dont au moins un membre a ouvert l'appli dans la période (`app_open`, ou `persons.last_seen_at`) / familles existantes |
| **Joueurs actifs** | comptes avec au moins un `app_open` dans la période / comptes existants |
| **Taux de réponse à la question** | réponses envoyées / joueurs attendus (membres ayant un compte au lancement de la question, hors auteur), sur les questions révélées dans la période |
| **Souvenirs ajoutés** | `facts` créés dans la période |
| **Réactions et commentaires** | lignes créées dans la période |
| **Réponses en attente de validation** | réponses libres non validées, avec leur âge (alerte au-delà de 4 jours) |
| **Courbes par semaine** | taux de réponse ; souvenirs ajoutés (8 dernières semaines) |
| **Démarrage des familles** (entonnoir) | familles créées → au moins 1 souvenir → au moins 1 question posée → au moins 1 révélation → au moins 1 invité a rejoint (un compte autre que le créateur) |
| **Fidélité** | part des joueurs actifs la semaine S encore actifs la semaine S+1 ; et la semaine S+4 |
| **Abandons** | voir le journal ci-dessus, sur 30 jours, du plus fréquent au moins fréquent |
| **Tableau des familles** | membres actifs / membres avec compte, taux de réponse de la semaine, réserve (souvenirs jamais posés), réponses à valider, dernière activité, et **« À surveiller »** : réserve ≤ 3 (« Réserve presque vide ») ; aucun membre actif depuis 7 jours ou taux < 30 % deux semaines de suite (« Famille qui décroche ») |

## 4. Les pages Admin (ordinateur)

Adresse réservée dans la version web, par exemple `/admin`. Barre latérale (Tableau de bord, Retours, Signalements, Listes à valider, avec des pastilles de compte) ; mention « Données hébergées à Paris ».

- **Tableau de bord** (`AdminTableau`) : 6 chiffres clés avec leur évolution, les deux courbes, l'entonnoir et la fidélité, les abandons, le tableau des familles.
- **Retours** (`AdminRetours`) : résumé de la question unique (😀 / 😐 / 🙁) ; filtres (Tous, Non lus, Bugs, Idées, J'aime, Je n'aime pas) ; liste (type, message, qui et famille, écran, appareil, date, point rouge si non lu) ; à droite, le détail avec le contexte joint, une **note privée** pour Sylvain, **« Marquer comme traité »** et **« Voir son parcours »** (les 30 dernières entrées du journal de ce testeur, pour reproduire un bug). Pas de réponse au testeur depuis l'Admin (il faudrait des e-mails) : Sylvain répond de vive voix pendant le test.
- **Signalements** (`AdminSignalements`) : liste (état : Remonté, Chez l'admin, Gardé, Retiré ; raison ; famille ; nombre de signalants ; ancienneté, avec « remonte dans N jours »). **Le contenu d'un souvenir signalé n'est visible que s'il a été remonté à l'équipe** (2 membres ou plus, appel après « Garder », 8 jours sans décision), comme promis sur la page Confidentialité ; avant, seuls l'état et la raison apparaissent. Détail : le souvenir, l'historique (avec les **noms des signalants**, visibles ici seulement), **« Retirer le souvenir »** ou **« Laisser à la famille »**.
- **Listes à valider** (`AdminListes`) : les valeurs ajoutées par les familles (`list_items` en attente), avec la liste, la famille, le nombre d'utilisations et une **remarque automatique** quand la valeur ressemble à une valeur existante (« Proche de « Georges Brassens » », « Existe déjà : … »). Actions : **Valider** (rejoint la liste commune), **Refuser** (reste utilisable dans la famille qui l'a ajoutée), **Fusionner** avec la valeur existante (les réponses qui l'utilisent pointent vers la valeur commune).

## 5. Sécurité (point sensible)

Ces pages lisent des données **de toutes les familles**. Règles à respecter et à **vérifier par des requêtes SQL** :

- **Le rôle de gestionnaire** : une table `app_admins(user_id)` que les clients ne peuvent ni lire ni modifier ; Sylvain y est ajouté **à la main**, par SQL (jamais depuis l'appli). Fonction `is_app_admin()` (`security definer`).
- **Toutes les lectures et actions de l'Admin passent par des fonctions serveur** (`admin_…`, `security definer`) qui **commencent par vérifier `is_app_admin()`** et refusent sinon. Aucune règle d'accès des tables n'est élargie pour l'Admin.
- La page `/admin` vérifie aussi le rôle côté appli (pour l'affichage), mais **la vraie barrière est côté serveur**.
- Les noms des signalants ne sortent que par les fonctions `admin_…` ; les fonctions de l'appli ne les renvoient jamais.
- Le journal d'utilisation n'est lisible que par ces fonctions.

## 6. Ce qui reste ouvert

- ~~Le texte de la carte « Mesurer pour améliorer »~~ : **refusé** par Sylvain le 2026-12-02, carte retirée de la page Confidentialité.
- ~~La liste des événements~~ : **validée** le 2026-12-02, et codée le même jour (voir `roadmap.md`, étape 6 quattuordecies).
- ~~La collecte (point 1 et 2)~~ : **codée le 2026-12-02** (migration `20261202170000_feedback_usage_tracking.sql`). **Report volontaire** : `screen_view` générique (mécanique, faible valeur tant que les pages Admin n'existent pas) ; `lien_regenere` (le bouton n'existe pas encore, étape 6 undecies).
- Les **pages Admin** (points 3 à 5) : toujours pas codées, comme prévu — après la version web en ligne.
- Sylvain pas encore dans `app_admins` : attend que le SMTP soit branché sur le projet Paris pour avoir un compte réel (voir `roadmap.md`, « Changer de région Supabase »).
- Une réponse au testeur depuis l'Admin : plus tard, avec les e-mails ou les notifications.
