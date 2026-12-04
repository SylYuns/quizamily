# Écrans du MVP

Description fonctionnelle : ce que chaque écran affiche et ce qu'on peut y faire. La charte visuelle (couleurs, polices, styles de boutons) et le lien vers les maquettes sont dans `design.md`. L'interface reste volontairement simple, elle sera enrichie au fur et à mesure.

Les points marqués **À décider** sont des questions ouvertes.

## Règles communes

- **En-tête : titre de la page + emblème de la famille** (décidé le 2026-11-24, **fait le 2026-11-26** ; remplace l'ancien bandeau « nom de la famille + Inviter + menu burger tricolore », pour gagner de la hauteur). Une seule ligne collée en haut de chaque écran lié à une famille :
  - à gauche, la flèche retour (sauf sur l'accueil), puis le **titre de la page** en grand (« Ajouter un souvenir », « Répondre »…). **Sur l'accueil, le titre est le nom de la famille** (« Famille Dupont ») ;
  - à droite, l'**emblème de la famille** : un rond avec un symbole dessiné sur fond de couleur (ex. vache bleue, lézard jaune), bord blanc 3 px, et une **étiquette de 2 lettres** collée en bas du rond (brun foncé `#3B1F14`, lettres blanches, bord blanc, qui déborde de quelques pixels sous le rond pour ne pas cacher le dessin). Variante 1 « dessus », **sans liseré bleu-blanc-rouge** (choix de Sylvain parmi 5 placements × avec/sans liseré, planche `EmblemeVariantes.dc.html`) ;
  - toucher l'emblème ouvre le **menu de la famille** (panneau crème sous l'emblème, contenu validé « pour l'instant ») : en tête le grand emblème, le nom de la famille et le lien « Personnaliser l'emblème » (seulement pour le créateur de la famille) ; bouton « Inviter dans la famille » (lien à partager, copie ou partage) ; « Mes familles » (une ligne par famille avec son emblème, la famille active marquée ; remplace l'écran 3 quand on est déjà dans une famille) ; « + Créer une autre famille » ; puis « Créer une session maintenant (test) » et « Se déconnecter ». Plus tard : profil et réglages des notifications.
  - l'emblème distingue d'un coup d'œil les familles d'un même joueur (utile avec plusieurs familles, voir le bug « famille active » juste en dessous).
  - Maquettes : `AccueilEmbleme.dc.html` (accueil, paramètre `menu` pour ouvrir le panneau), `AccueilMenu.dc.html`, `Fait.dc.html` (« Ajouter un souvenir ») ; composants `Embleme.dc.html` et `Logo.dc.html`.
- **Arrivée des membres : invitations, réglages de l'admin, retrait** (décidé le 2026-11-26, pas encore maquetté — **confirmé le 2026-11-30** : Sylvain préfère attendre une maquette plutôt que de me laisser deviner l'écran « Réglages de la famille », voir `roadmap.md`, étape 6 undecies). L'**admin** est d'abord le créateur de la famille ; le rôle peut ensuite changer de main (voir « Changer d'admin » ci-dessous).
  - **Pourquoi pas de validation par l'admin** : il n'a aucun moyen réel de vérifier qu'une personne est bien qui elle prétend être. Il voit un prénom tapé par elle et une adresse e-mail qu'il ne connaît pas, et sur les applis natives ce serait pire. On s'appuie donc sur la famille elle-même : les alertes et le retrait.
  - **Un lien d'invitation à partager** dans la conversation de la famille (pas d'invitations nominatives). Il **expire au bout de 48 h** (à revoir plus tard) ; on peut en générer un nouveau.
  - **Réglage de l'admin, « Qui peut inviter ? »** : **« Seulement moi » (par défaut)** ou « Tous les membres ». Quand seul l'admin peut inviter, les autres membres trouvent l'info à la place du bouton « Inviter » du menu de la famille : « Seul Bernard peut inviter de nouveaux membres. Demande-lui le lien. »
  - **Réglage de l'admin, « Question d'entrée »** — **⏸ MIS DE CÔTÉ le 2026-12-01** : son utilité n'est pas claire pour Sylvain, **à rediscuter plus tard**. Ni maquettée ni codée d'ici là ; le parcours « Rejoindre » et le rattrapage se font sans elle. Idée telle que notée le 2026-11-26 (**désactivé par défaut**) : l'admin écrit une question que seuls les proches savent, avec sa réponse, par exemple « Comment s'appelait le chien de Mamie ? ». Le nouveau venu doit y répondre pour entrer, avec la même tolérance que les réponses libres (majuscules, accents…). Pas infaillible, mais un inconnu tombé sur le lien ne passe pas, et c'est dans l'esprit du jeu. Nombre d'essais limité, à préciser.
  - **Alerte à toute la famille** à chaque arrivée : « Claire a rejoint la famille, invitée par Bernard » (accueil ; plus tard, notification). Dans une famille, une arrivée bizarre se remarque vite.
  - **Retrait par l'admin** : depuis la liste des membres. **« Retirer »** ou **« Retirer et bloquer »**. Un compte bloqué ne peut plus rejoindre la famille, même avec un nouveau lien. Retirer et bloquer **génère aussi un nouveau lien d'invitation**, ce qui rend l'ancien inutilisable : l'intrus ne peut pas revenir avec une autre adresse e-mail par le même lien. **Ses contributions (décidé le 2026-12-01)**, selon le bouton choisi :
    - **« Retirer »** (un vrai membre) : comme « Supprimer mon compte » (`rgpd.md`, point 3 bis), **avec le même délai de 7 jours** (décidé le 2026-12-01) : la famille voit tout de suite le résultat, mais l'admin peut « Annuler le retrait » pendant 7 jours depuis la liste des membres (voir l'écran 13). Ses réponses, rattrapages, commentaires et réactions sont supprimés ; les souvenirs qu'il a écrits restent, avec **« Ancien membre »** comme auteur ; les souvenirs qui parlent de lui restent ; dans les bilans déjà figés, son nom devient « Ancien membre ».
    - **« Retirer et bloquer »** (un intrus) : **tout ce qu'il a fait est effacé**, souvenirs écrits compris.
    - Dans les deux cas, un profil qu'il aurait réclamé dans l'arbre redevient **« sans compte »**.
  - **Un seul admin par famille. Changer d'admin (décidé le 2026-12-01)** — au départ, l'admin est le créateur, mais le rôle peut changer de main :
    - **« Déléguer l'administration »** (Réglages de la famille) : l'admin choisit un autre membre **qui a un compte**. **Immédiat**, après un avertissement et une confirmation (« Claire deviendra l'admin de la famille. Tu ne pourras plus modifier les réglages, sauf si elle te rend le rôle. »). L'ancien admin redevient un membre comme les autres.
    - **« Réclamer l'administration »** : si l'admin **n'a pas ouvert l'appli depuis 40 jours**, un bouton apparaît dans le **menu de la famille** (emblème en haut à droite). Le premier qui appuie devient admin, immédiatement. **Qui peut réclamer** : seulement les membres **déjà présents dans la famille avant la dernière visite de l'admin**. Un nouveau venu (peut-être un intrus) ne peut donc pas prendre la main sur une famille dont l'admin est absent. **Exception** : si aucun membre n'était présent avant cette dernière visite (cas très rare), le bouton est ouvert à tous.
    - **« A ouvert l'appli »**, pas « s'est reconnecté » : les sessions restent ouvertes longtemps, il faut donc noter la dernière visite de chacun (`family_members.last_seen_at` ou équivalent, voir `data-model.md`).
    - **Le retour de l'ancien admin** ne lui rend rien : il n'était plus admin, il reste simple membre.
    - **Chaque changement d'admin est annoncé à toute la famille**, par une carte sur l'accueil, sur le modèle de « Ça discute ! » : « Claire est maintenant l'admin de la famille » (délégation : « …, à la place de Bernard » ; réclamation : « Bernard n'était pas passé depuis 40 jours, Claire a repris l'administration »). La carte disparaît une fois vue.
    - **L'admin qui veut supprimer son compte** (ou quitter la famille) **doit d'abord déléguer**. **S'il est le seul membre à avoir un compte** (personne à qui déléguer) : on lui propose de **supprimer la famille**, après avoir téléchargé ses souvenirs (décidé le 2026-12-01) — sans admin ni membre, plus personne ne pourrait inviter.
    - **Conséquence** : tout ce qui est aujourd'hui réservé au « créateur » (emblème, réglages, retrait) devient réservé à **l'admin**.
  - **Réglages de la famille** : un écran réservé à l'admin, ouvert depuis le menu de la famille (« Réglages de la famille »), avec « Qui peut inviter ? » (la question d'entrée est mise de côté), la liste des membres (retirer, bloquer), « Déléguer l'administration » et « Personnaliser l'emblème ».
  - **Maquetté le 2026-12-01** (`docs/maquettes/soleil/`, section « Réglages de la famille » du canvas) — **piste B retenue le jour même** (Sylvain : dans la piste A, trop d'éléments sur la même page, trop lourd) :
    - ~~Piste A, une seule page~~ (`ReglagesA`, **non retenue**, gardée pour mémoire ; ses cartes Invitations et Membres sont celles des sous-pages de B) : quatre cartes à la suite. Carte de la famille (emblème, nom, « 5 membres, 9 personnes dans l'arbre », lien « Personnaliser l'emblème ») ; **Invitations** (« Qui peut inviter ? » en deux choix, puis le lien avec sa durée restante, « Partager », « Copier », « Générer un nouveau lien — l'ancien lien ne marchera plus ») ; **Membres** (ceux qui ont un compte, rond + prénom + « Membre depuis… » ou « Arrivée hier, invitée par Bernard » sur fond doré pour un nouveau venu, pastille « Admin » ou bouton « Retirer » ; les profils sans compte se gèrent dans l'arbre) ; **Administration** (« Tu es l'admin », « Déléguer l'administration », rappel des 40 jours).
    - **Piste B, des rubriques (RETENUE)** (`ReglagesB`) : emblème centré et « Tu es l'admin de la famille », puis 4 lignes qui ouvrent chacune leur page : **Emblème et nom** (l'écran « Personnaliser l'emblème » existant), **Invitations**, **Membres** (pastille « 1 nouvelle » après une arrivée), **Administration** (« Tu es l'admin », « Déléguer l'administration », rappel des 40 jours — même contenu que la carte de la piste A, pas de sous-page maquettée). **Pas de « Supprimer la famille »** (voir plus bas). Sous-pages maquettées : `ReglagesBMembres`, `ReglagesBInviter` (montre aussi le **lien expiré** : lien barré, « Ce lien a expiré. Un lien ne dure que 48 h… », bouton « Générer un nouveau lien »).
    - **Retirer** (`ReglagesRetirer`) : volet qui monte du bas, deux choix qui disent ce qui est gardé ou effacé (« Retirer » / « Retirer et bloquer », ce dernier en rouge), bouton de confirmation dont le texte suit le choix (« Retirer et bloquer Claire »), « Annuler ».
    - **Déléguer** : volet 1 (`ReglagesDeleguer`) choix du membre parmi ceux qui ont un compte, « Continuer » ; volet 2 (`ReglagesDeleguerConfirmer`) « Odette deviendra l'admin » avec les trois conséquences (elle gérera emblème, invitations et membres ; tu deviens un membre comme les autres ; toute la famille sera prévenue), « Oui, Odette devient l'admin ».
    - **Menu de la famille** : pour l'admin, « Personnaliser l'emblème » sous le nom devient **« Réglages de la famille »** (l'emblème y est rangé). Pour un membre (`AccueilMenuMembre`) : « Admin : Sylvain » sous le nom ; si seul l'admin invite, l'encadré « Seul Sylvain peut inviter… » remplace le bouton ; si l'admin n'a pas ouvert l'appli depuis 40 jours, un encadré « Sylvain n'a pas ouvert l'appli depuis 42 jours. Tu peux reprendre l'administration de la famille. » avec le bouton **« Réclamer l'administration »**, puis une confirmation (`AccueilReclamer`).
    - **Inviter** depuis le menu (`AccueilInviter`) : volet avec le lien, sa durée restante (« Valable encore 31 h, jusqu'à jeudi 18 h »), Partager, Copier, Générer un nouveau lien. Remplace la copie directe du lien codée aujourd'hui.
    - **Annonces sur l'accueil** (`AccueilAnnonces`, `AccueilAnnonceReprise`) : cartes sur le modèle de « Ça discute ! », sous la carte de la question : « Claire a rejoint la famille — Invitée par Bernard, hier » (rond de Claire avec un petit « + » vert ; toucher → sa fiche dans l'arbre) ; « Odette est maintenant l'admin — Sylvain lui a passé le rôle » ou « Lucien est maintenant l'admin — Sylvain n'avait pas ouvert l'appli depuis 40 jours » (clé). **Une annonce disparaît une fois vue** (décidé le 2026-12-01) : affichée sur l'accueil, elle ne revient plus à la visite suivante — pas de croix. Même mécanisme de lecture que « Ça discute ! » (une lecture par compte).
    - **Pas de suppression de la famille sur un coup de tête** (décidé le 2026-12-01) : l'admin **ne peut pas supprimer la famille** tant que d'autres membres ont un compte — il faudrait l'accord des autres membres actifs (mécanisme non conçu, à voir plus tard si le besoin apparaît). Ce qu'il peut faire : **supprimer son compte**, ce qui l'oblige à **déléguer** l'administration d'abord. Seul cas où la famille peut être supprimée : **l'admin est le seul compte**, au moment de supprimer son compte (proposé après téléchargement des souvenirs).
- Un joueur peut appartenir à plusieurs familles (famille recomposée, belle-famille…). Il a une fiche par famille, avec un lien de parenté propre à chacune.
- **« Famille active » : bug critique corrigé le 2026-11-20, complété le 2026-11-23.** Chaque écran liée à une famille devait deviner la sienne (`persons.user_id` n'est pas unique : une ligne par famille) via une requête `.limit(1).maybeSingle()` sans tri — l'ordre renvoyé par Postgres sans `ORDER BY` n'est pas garanti, et rien ne reliait ce choix à la famille affichée ailleurs. Un joueur avec 2 familles pouvait cliquer depuis l'accueil de la famille A et atterrir sur les données de la famille B. Résolu par `src/lib/my-family.ts` : la famille active est explicite dans chaque lien de navigation (paramètre `?family=`) et mémorisée sur l'appareil (clé par compte) dès qu'elle est choisie ou déduite, pour que tous les écrans restent cohérents entre eux — y compris après création d'une famille supplémentaire ou jonction par invitation (`family-setup.tsx`, `join/[token].tsx`, corrigés le 2026-11-23 après une relecture complète de tous les liens et requêtes). **Jamais un risque de fuite entre comptes différents** : les fonctions serveur (`is_family_member()`, migration `20261106130000_rls_policies.sql`) vérifient toujours l'appartenance réelle à la famille, indépendamment de ce que devinait le client — voir `roadmap.md` pour le détail de la vérification.
- Les emails indiquent toujours la famille concernée dans l'objet (ex : « [Famille Dupont] Nouvelle question »).
- **Champ de réponse guidé (`AnswerInput`, `src/components/answer-input.tsx`)**, partagé par Ajouter un souvenir, Répondre, Mes faits et les corrections sur la Révélation : une **liste déroulante saisissable** (`src/components/searchable-dropdown.tsx`, 8 lignes visibles avant de défiler) pour l'année (1800-2800, positionnée sur 2000 à l'ouverture si le champ est vide), l'âge (0-125), le pays, et les types liste (métiers, films… — recherche serveur `search_list_items`, suggestions affichées dès le focus, pas seulement après la première lettre). Taper une valeur filtre la liste ; une valeur absente reste saisissable telle quelle (comparée ailleurs après normalisation, ou ajoutée pour la famille pour un type liste). **Décidé et codé le 2026-11-23**, à la demande de l'utilisateur (remplace le champ texte brut pour année/âge, et les chips pour pays) ; demande aussi que `search_list_items` accepte une requête vide (migration `20261123150000_search_list_items_empty_query.sql`). Le même composant remplace aussi, dans `src/app/add-fact.tsx`, les chips de choix du pays pour les questions à élément choisi (ex. « voyage en `<pays>` ») — oublié au premier passage (signalé par l'utilisateur), et 5 lignes visibles (220 px) jugées trop peu, passées à 8.

## Parcours

```
Connexion
→ Accueil - choix de famille (seulement si le joueur a au moins 2 familles)
→ Accueil - famille
   → Participer au quiz : Répondre / Ma question / Valider des réponses / Voir la révélation
   → Consulter les connaissances : Arbre → Récapitulatif d'une personne
   → Ajouter un souvenir / Historique / Mes faits
```


## 1. Connexion

But : se connecter sans mot de passe.

**Charte « Coucher de soleil » : piste B retenue le 2026-11-24, faite le 2026-11-30** (canvas, rangée « Arrivée : connexion » ; sources `docs/maquettes/soleil/Connexion*.dc.html`, paramètre `etat` = `email` | `envoye`). Dans les trois, l'état « lien envoyé » passe en prune (attente), comme sur l'accueil :
- **Intro animée (décidée le 2026-11-24, codée le 2026-12-04, `src/components/login-intro.tsx`)** — maquette `ConnexionIntro.dc.html` (tourne en boucle sur le canvas ; générée par `ConnexionIntro.gen.py`, qui contient la chronologie exacte). Jouée **à chaque arrivée sur l'écran de connexion** ; **un double toucher la passe** (affiche directement l'état final, `ConnexionB`) ; si le téléphone a « Réduire les animations », état final directement. Chronologie (secondes) :
  - 0 → 0,35 : le fond seul ;
  - 0,35 → 1,05 : un soleil (jaune `#FFD66B`, deux halos) grandit au centre de l'écran ;
  - 1 → 1,5 : « Quizamily » apparaît en très gros au milieu, sur le soleil ;
  - 1,85 → 2,45 : le nom monte à sa place en haut et rapetisse ; dans le même mouvement le soleil rétrécit et file à la place de la pastille « ? », qui le remplace (fondu) ;
  - 2,45 → 2,9 : la carte « Question de la semaine » monte en fondu ; puis l'étiquette ;
  - 3 → 4,2 : la question **s'écrit lettre par lettre** (26 ms par lettre, chaque lettre apparaît sur place en fondu de 60 ms, sans mouvement ni rebond — demande de Sylvain), mots insécables ;
  - ~4,3 : la petite conversation, façon messagerie (la carte grandit à chaque nouvelle ligne) : rond « O » (petit rebond), bulle « … » animée (quelqu'un écrit) ~0,8 s, puis la bulle de réponse s'élargit pendant que « Au bal du village » s'écrit lettre par lettre (30 ms par lettre) ; pareil pour « L » (« À l'usine, à Lyon ») ; enfin rond « ? » et « Et toi, tu dirais quoi ? » écrit lettre par lettre dans la bulle en pointillés, sans « … » ; fin de la carte vers 9,8 s ;
  - **seulement ensuite, l'un après l'autre** : le texte d'explication (~9,9 s, fondu en montant un peu), puis le formulaire (~10,5 s, monte du bas) ; tout est en place vers 11 s. *Retour de Sylvain le 2026-11-24* : dans une première version, le texte et le formulaire arrivaient dès la question écrite (~4 s), pendant la conversation, ce qui attirait l'œil « pour rien ». Si ça paraît trop long à l'usage : resserrer les temps (et le double toucher reste là).
  - **Pour le code (codé le 2026-12-04)** : Reanimated 4 (`withDelay`/`withTiming`/`withSequence`), seulement des changements d'opacité, de position et d'échelle ; un composant isolé (`login-intro.tsx`, styles partagés avec l'écran statique via `login-visuals.tsx`) ; les lettres = un élément par lettre dans des mots insécables (React Native ne permet pas d'animer les lettres d'un même texte) ; double toucher : le hook **`useTapGesture({ numberOfTaps: 2, onActivate })`** (react-native-gesture-handler) — **pas** `Gesture.Tap().numberOfTaps(2)`/`.onEnd()` comme supposé ci-dessus, cette API classe est dépréciée dans la version installée (3.3.0) et son remplaçant `onActivate` ; nécessite `GestureHandlerRootView` à la racine de l'appli (`src/app/_layout.tsx`) ; « Réduire les animations » : `useReducedMotion()` de Reanimated. L'agrandissement du nom (phase « très gros ») est plafonné d'après la largeur réelle de l'écran (mesurée par `onLayout`), pour ne jamais déborder sur un téléphone étroit.
- A « Soleil levant » (non retenue) : grand soleil derrière le nom « Quizamily », accroche, carte crème posée en bas comme un horizon ; une fois le lien envoyé, le soleil descend et pâlit, la carte devient prune (« Regarde tes e-mails », « Renvoyer le lien », « Changer d'adresse ») ;
- **B « Une question pour commencer » — retenue** : en haut, le nom de l'appli en grand (52 px, « Quiz » en brun, pastille « ? » jaune), descendu pour profiter de la hauteur (retour de Sylvain) ; une fausse carte « Question de la semaine » avec les réponses de la famille montre tout de suite le principe du jeu ; une phrase d'explication ; le formulaire (« Entrer dans le jeu »). Lien envoyé : la carte devient prune « Regarde tes e-mails », encart « Rien reçu ? », « Renvoyer le lien », « Changer d'adresse » ;
- C « La famille en ronds » (non retenue) : un petit arbre de ronds colorés flotte en haut, la connexion est un panneau qui monte du bas (comme le récapitulatif de l'arbre).

Affiche :
- un champ email
- le message « Un lien de connexion vous a été envoyé » après envoi

Actions :
- Recevoir le lien → clic dans l'email → Accueil - famille (dernière famille consultée), ou Accueil - choix de famille s'il a des questions en attente dans une autre famille (voir écran 3)
- Arrivée par un lien d'invitation → connexion, puis rejoindre la famille (écran 2)
- Aucune famille → Création de famille (écran 2)

Une personne centrale qui a un compte passe par le même parcours que les autres joueurs.


## 2. Créer ou rejoindre une famille

But : démarrer une famille, ou rejoindre celle où l'on a été invité.

### Créer une famille

**Confiance (exigence de Sylvain, 2026-11-25)** : insister ici sur la sécurité des souvenirs (« Vos souvenirs restent dans la famille… », lien vers la page « Confidentialité ») — message à concevoir, voir `concept.md`, « Confidentialité et confiance ». Idem à la connexion (écran 1) et sur le carton d'invitation (« Rejoindre une famille »).

**Charte « Coucher de soleil » : piste A retenue le 2026-11-24, faite le 2026-11-30** (canvas, rangée « Arrivée : créer une famille » ; sources `CreerA.dc.html`, paramètre `etape`, `CreerB.dc.html`, et `FamilleEmbleme.dc.html` avec `progression` pour l'étape 1). Les deux suppriment l'étape « Récapitulatif » (5 étapes au lieu de 6) :
- **A « Étapes » — retenue** : barre d'avancement en 5 pastilles (la famille, toi, personnes centrales, leurs enfants, inviter) ; une carte par étape ; les personnes déjà saisies se replient en tuiles « ✎ Modifier » ; la dernière étape fête la famille créée (emblème, confettis, ronds des personnes) et met le lien en avant (« Partager », « Copier ») ;
- B « La famille se dessine » (non retenue) : l'en-tête montre déjà le nom et l'emblème ; en haut, l'arbre se construit au fil de la saisie (le rond en cours de saisie en pointillés bruns) ; en bas, un panneau avec le formulaire de l'étape ; à la fin, les personnes pas encore inscrites restent en pointillés et le panneau devient l'invitation.
- Dans les deux : genre en deux pastilles (« une femme », « un homme »), « décédé(e) » en interrupteur ou en pastille, lien de parenté en liste.

Étapes :
1. Nom de la famille, et son **emblème** (décidé le 2026-11-24, maquette `FamilleEmbleme.dc.html`) : un emblème est proposé au hasard (bouton « Au hasard » pour en tirer un autre), modifiable : **symbole** (une vingtaine à dessiner : animaux et objets familiers ; deux faits pour l'instant, vache et lézard), **couleur** (8 couleurs : bleu, rouge, jaune, vert, orange, rose, violet, brun) et **lettres** (2 lettres, par défaut les 2 premières du nom, en majuscules, modifiables). **Seul le créateur de la famille pourra changer l'emblème ensuite** (lien « Personnaliser l'emblème » du menu de la famille, même formulaire).
2. Ses propres infos de base (prénom, nom, genre — ajouté à l'implémentation, nécessaire pour les conditions femme/homme du catalogue). **Corrigé le 2026-11-20** : sautée si le joueur a déjà une famille — son identité ne change pas d'une famille à l'autre (voir `concept.md`), elle est reprise de sa fiche existante plutôt que redemandée (modifier son prénom/nom/genre attend un écran de profil séparé, pas encore conçu).
3. La ou les personnes centrales (1 à 4) : prénom, nom, genre, vivante ou décédée, lien de parenté avec soi (choisi dans une liste : grand-mère, petit-fils, gendre…)
4. Pour chaque personne centrale : créer un profil sans compte. (**Simplifié pour l'implémentation initiale** : l'option "l'inviter directement" est repoussée — elle demande un mécanisme de rattachement d'un compte à un profil déjà créé, pas encore conçu.)
5. Lien d'invitation à partager aux autres membres — un seul lien, réutilisable par plusieurs personnes (pas à usage unique)
→ Accueil - famille

### Rejoindre une famille (depuis un lien d'invitation)

**Charte « Coucher de soleil » : piste A retenue le 2026-11-24, faite le 2026-11-30** (canvas, rangée « Arrivée : rejoindre » ; sources `RejoindreA.dc.html`, paramètres `etape` = `invite` | `choix` | `nouveau` et `selection` = `aucune` | `bernard`, et `RejoindreB.dc.html`, non retenue) :
- **A « Carton d'invitation » — retenue** : l'emblème de la famille en grand sur un carton crème à bord pointillé, « Tu es invité·e dans la Famille Dupont, par Sylvain », les ronds des membres et « déjà 24 souvenirs », puis l'e-mail pour se connecter. Ensuite « Es-tu l'une de ces personnes ? » (retours de Sylvain le 2026-11-24) :
  - une tuile par profil à réclamer (rond, nom, « Enfant de Marie et Jean »), et **en dernier, au même niveau, une tuile « Je ne suis pas dans cette liste »** (rond « + » en pointillés, « Je me présente », flèche) qui ouvre directement « Présente-toi » ;
  - **aucun bouton tant que personne n'est choisi** ; dès qu'on touche une fiche, elle se marque (bord brun, coche) et **un panneau monte du bas** avec un grand bouton brun « C'est moi, Bernard → » (avec le rond de la personne, léger halo jaune pour attirer l'œil) et « Tu reprendras sa place dans l'arbre et ses souvenirs. » ; toucher une autre fiche change le prénom du bouton ;
  - « Présente-toi » : prénom, nom, genre en deux pastilles, « Rejoindre la famille », « Retour à la liste » ;
- B « Trouve ta place » (non retenue) : l'arbre de la famille, les profils pas encore réclamés en pointillés ; on se choisit en touchant son rond (« Oui, c'est moi » / « Je ne suis pas dans l'arbre »).
- **Demande côté serveur** (les deux pistes) : l'aperçu de l'invitation (`get_invite_family_name`) ne renvoie aujourd'hui que le nom ; il faudrait aussi l'emblème, le prénom de qui a créé le lien, et quelques ronds (initiales des personnes centrales, nombre de membres et de souvenirs) — sans rien dévoiler d'autre à un visiteur pas encore membre. 

Étapes :
1. « Vous êtes invité dans la famille X »
2. Ses infos de base (prénom, nom, genre)
→ Accueil - famille

**Simplifié pour l'implémentation initiale** : l'étape "son lien de parenté avec chaque personne centrale" est repoussée — `relationship_label` n'est aujourd'hui qu'un champ simple posé par le créateur de la famille (sa propre perception), pas une relation par paire (créateur, joueur, personne centrale). Une vraie capture par paire attend l'étape "mini arbre familial".


### Arriver « en cours de route » : rattraper les questions passées (décidé et maquetté le 2026-11-26, fait le 2026-11-30)

Un membre qui rejoint une famille qui joue déjà peut avoir envie de **jouer quand même** avec les questions posées avant son arrivée (idée et décisions de Sylvain, 2026-11-26).

- **Maquettes** (`docs/maquettes/soleil/`) : `RattrapageBienvenue.dc.html` (le choix), `HistoriqueRattrapage.dc.html` (`Historique` avec `mode=rattrapage`), `ArbreRattrapage.dc.html` (l'avertissement), `RevelationRattrapage.dc.html` et `RevelationRattrapageLibre.dc.html` (`Revelation` avec `rattrapage=true` ou `etat=libre`).
- **Quand** : à sa première arrivée dans la famille, juste après l'avoir rejointe (et après la question d'entrée si l'admin l'a activée). La validation par l'admin, d'abord envisagée, a été abandonnée le 2026-11-26 : voir « Arrivée des membres » dans les « Règles communes ».
- **Le choix** : « 24 questions ont déjà été posées dans la famille Dupont avant ton arrivée » → **« Les rattraper »** (« Réponds à ton rythme, pour le plaisir. ») ou **« Voir directement les réponses »** ; en bas : « La question de cette semaine t'attend déjà. » et « Tu pourras tout dévoiler à tout moment… ».
- **Ton, pas de compétition** (Sylvain, 2026-11-26) : on rejoint d'abord pour partager des souvenirs avec sa famille ; **aucune mention de score** dans les textes du rattrapage (« ça ne compte pas dans les scores », « elle, elle compte »… retirés). La règle reste : les rattrapages ne comptent dans aucune statistique, mais on ne le dit pas.
- **Mode rattrapage** :
  - dans l'**Historique**, les questions qu'il n'a pas encore faites montrent **la question sans la réponse**, avec un bouton « Répondre » ; il répond comme à une question normale ; ensuite il voit la **révélation comme d'habitude** (bonne réponse, sa carte trouvé/raté, anecdote, qui avait trouvé, réactions, discussion — il peut commenter) ;
  - la révélation indique discrètement que c'était un **rattrapage** : l'étiquette de la carte devient « Rattrapage » (au lieu de « Révélation de la semaine »), un bandeau d'une ligne avec une horloge, « Rattrapage du dimanche 8 novembre », et le bouton du bas devient « Question suivante à rattraper » ;
  - dans l'Historique, en haut, une carte prune « Ton rattrapage » (« 1 trouvée sur 2 · encore 21 questions », barre d'avancement, « Tout dévoiler ») ; les questions à faire n'ont ni la bonne réponse ni « qui a trouvé », juste « Répondre » et « Passer et voir la réponse » ; les questions rattrapées gardent une petite étiquette avec une **icône d'horloge** (pas le mot « Rattrapage » répété) : « trouvé ✓ », « tu avais dit Grenoble », « tu avais dit « sa tarte aux pommes » » ;
  - **réponses en saisie libre** : pas de validation par l'auteur ; la réponse est comparée (même tolérance qu'en jeu normal, voir écran 7, « Décisions appliquées aux réponses identiques ») à la bonne réponse et aux réponses **déjà jugées** par l'auteur : identique à une réponse acceptée → **trouvé** ; identique à une réponse refusée → **raté** ; identique à aucune → on affiche simplement sa réponse à côté de la bonne, **sans gagné ni perdu** ;
  - **« Passer et voir la réponse »** sur chaque question, et **« Tout dévoiler »** (dans le menu ou en haut de l'Historique) s'il en a assez de rattraper ;
  - un **score de rattrapage** pour lui seul : « Rattrapage : 8 trouvées sur 12 » (Historique, et carte « Toi » du bilan) ;
  - **les réponses de rattrapage ne comptent nulle part** : ni bilan du mois, ni podium, ni palmarès, ni titres, ni jauge de la famille (elles sont arrivées en retard) ;
  - **arbre et récapitulatifs** : il peut toujours consulter les souvenirs — c'est le cœur de l'appli, on ne bloque pas — mais on l'**avertit** en entrant dans l'arbre : « Attention, en consultant les souvenirs, tu vas voir les réponses aux questions pour lesquelles tu es en retard. » (avec « Continuer » / « Plutôt rattraper d'abord ») ; idem pour la liste des questions du bilan du mois.
- **Questions qui portent sur lui** (il a réclamé un profil qui existait déjà) : montrées directement avec leur réponse, pas de rattrapage (il la connaît forcément). Dans l'Historique, **les questions qui portent sur soi** ont une petite étiquette **« Sur toi »** avec son rond, en haut à droite de la carte (pour tout le monde, pas seulement en rattrapage).
- **Question de la semaine en cours** : s'il arrive **avant sa révélation**, il la reçoit comme un vrai joueur, et sa réponse compte normalement.

## 3. Accueil - choix de famille

But : choisir dans quelle famille aller. N'existe que si le joueur appartient à au moins 2 familles.

Affiche :
- la liste de ses familles
- mises en avant en tête de liste : les familles où il a des questions à répondre ou des réponses à valider, avec le nombre (« 2 questions à répondre »)

Actions :
- Choisir une famille → Accueil - famille
- Créer une nouvelle famille → écran 2

À la connexion (règle précisée par Sylvain le 2026-11-24) :
- par défaut, le joueur arrive directement sur la dernière famille consultée ;
- il arrive sur cet écran de choix si **plusieurs familles ont une question en attente**, ou si **une famille autre que la dernière consultée a une question en attente** ;
- une fois dans une famille, on change de famille par le menu de l'emblème (« Mes familles », voir Règles communes) : l'écran de choix ne sert qu'à l'arrivée.
- **Charte « Coucher de soleil » : maquetté le 2026-11-24 (piste A retenue), faite le 2026-11-30** — maquette `docs/maquettes/soleil/ChoixFamille.dc.html` :
  - en haut « Bonjour <prénom> », « Du nouveau dans tes familles. » (pas d'emblème en en-tête : on n'est encore dans aucune famille) ; à droite, le **menu bleu-blanc-rouge** (le rond blanc à trois barres de l'ancien accueil, gardé pour cet écran sans famille ; maquette `ChoixFamilleMenu.dc.html`) : prénom, nom et e-mail du joueur, « + Créer une autre famille », « Mon profil » et « Notifications » (plus tard), « Se déconnecter » ;
  - **une carte par famille**, **teintée de la couleur de son emblème** (fond clair de la couleur, bord 3 px de la couleur franche, ombre pleine de la couleur foncée), avec le logo de la famille (le symbole seul, **sans l'étiquette des 2 lettres** : inutile ici à côté du nom, et elle chevauchait la ligne du dessous), le nom et une flèche ; pas de mention « Dernière visite » (retours de Sylvain le 2026-11-24) ;
  - dans la carte, **les actions**, une ligne chacune, avec le **code couleur de l'accueil quelle que soit la couleur de la famille** : brun + soleil = à faire (« Une question t'attend », « N réponses à valider », « La révélation est là », « Une correction proposée sur un de tes souvenirs »), prune + lune = on attend (« Réponse envoyée », « Ta question est en jeu ») ; **valider des réponses est une action, pas une alerte** (précision de Sylvain) ;
  - puis **les alertes**, en bandeau rose-orangé avec un triangle : pour l'instant « Plus que N questions en réserve — Et si tu passais voir Mamie ? » (même seuil et même logique que l'accueil : moins de 5, relance tournée vers la rencontre) ; plus tard les alertes sur l'arrivée des membres (voir `roadmap.md`, « Points à décider ») ;
  - famille sans rien : une ligne « Rien à faire pour l'instant · prochaine question <jour> » ;
  - **toucher une ligne = aller directement à l'action** (répondre, valider, révélation, Mes faits, ajouter un souvenir) ; **toucher l'en-tête de la carte = accueil de la famille** ;
  - ordre : familles avec une action, puis avec une alerte, puis les autres ; en bas « + Créer une autre famille ».


## 4. Accueil - famille

But : point d'entrée dans une famille. Le but de l'app est de proposer des quiz pour en apprendre plus sur sa famille : l'écran met donc en avant **jouer** et **apprendre**, puis contribuer.

### Organisation (refonte décidée le 2026-11-10)

Du haut vers le bas, par ordre d'importance :

1. **En-tête** (voir Règles communes) : le nom de la famille en titre, l'emblème de la famille à droite (menu de la famille, avec « Inviter »).
2. **Deux gros boutons centraux** :
   - **« Participer au quiz »** : mène à la bonne action selon la phase du jeu (voir États ci-dessous). Son libellé, une icône ou un badge indiquent l'état.
   - **« Consulter les connaissances »** (bouton blanc à liserés bleu et rouge, jamais rouge plein) : ouvre l'arbre familial en mode consultation (écran 10). En touchant une personne, on lit le récapitulatif de ce qu'on sait d'elle (écran 11).
     **Décidé le 2026-11-19, codé le 2026-11-20 (nouvelle charte « Coucher de soleil », voir `design.md` ; tirage dans `src/lib/home-profiles.ts`)** : la carte affiche aussi **4 profils** en carré 2 × 2 à gauche, le titre et le sous-titre à droite (ronds colorés avec l'initiale, sans prénom, étoile sur les personnes centrales), tirés au hasard à chaque affichage de l'accueil : **en priorité les personnes qui ont au moins un souvenir révélé**, poids ×1,5 pour les personnes centrales (comme la pioche), complétés par les autres personnes s'il en manque (une petite famille en affiche moins de 4). Toucher un profil ouvre directement l'arbre centré sur cette personne avec son récapitulatif ouvert (écran 10 + panneau de l'écran 11) ; toucher n'importe où ailleurs sur la tuile ouvre l'arbre normalement.
3. **« Ajouter un souvenir »** (écran 5) : moins important, mais mis en avant. **Alerte** quand il reste moins de 5 faits jamais posés dans la pioche, **tournée vers la rencontre** (décidé le 2026-11-25, voir `concept.md`, « Un prétexte pour se voir ») : « Plus que 3 questions en réserve. Et si tu passais voir Mamie ? » — la personne citée est une personne centrale qui a peu de souvenirs, ou dont on n'a rien appris depuis longtemps.
4. **« Historique »** (écran 12) : la liste de toutes les questions passées. **« Bilan du mois »** (écran 12 bis, ajouté le 2026-11-25) : **bouton pleine largeur juste sous « Ajouter un souvenir », au-dessus d'« Historique » et « Mes faits »** (plus intéressant pour un joueur, décision de Sylvain), plus vivant : couronne jaune sur rond brun, « Bilan de novembre », une phrase qui félicite (« Lucien mène la danse ») et le podium du mois en miniature (maquette `AccueilEmbleme.dc.html`).
5. **« Mes faits »** (écran 5, Mes faits), avec un **badge** quand une proposition de correction attend la décision du joueur sur l'un de ses faits.

### États du bouton « Participer au quiz »

Deux styles (détail dans `design.md`) : **bleu plein** quand une action t'attend, **blanc à liserés bleu et rouge** quand il n'y a rien à faire et qu'on attend. Chaque état est dessiné dans la maquette de l'accueil (lien dans `design.md`).

| État | Style | Ce que le bouton affiche | Où il mène |
|---|---|---|---|
| Une question t'attend | Bleu plein, badge « 1 » | « Une question t'attend » + deadline (« À répondre avant dimanche 15 novembre ») | Répondre (écran 6) |
| Tu as répondu, en attente de la révélation | Blanc à liserés | « Réponse envoyée » + date de la révélation, lien « Voir ou modifier ma réponse » | Répondre (consulter / modifier sa réponse jusqu'à la deadline) |
| Tu es l'auteur de la question en cours | Blanc à liserés | « Ta question est en jeu » + nombre de réponses reçues et date de la révélation, lien « Voir ma question » | Ma question (écran 6, vue de l'auteur) |
| Réponses à valider | Bleu plein, badge du nombre | « N réponses à valider » + rappel de la question | Valider (écran 7) |
| Révélation disponible | Bleu plein, badge « 1 » | « La révélation est là ! » + « Découvre qui avait trouvé » | Révélation (écran 8) |
| Entre deux quiz | Blanc à liserés | « Quiz terminé » + date du prochain quiz (« Prochaine question lundi 16 novembre ») ; en phase de test, sans tâche planifiée : « En attente du prochain quiz » ; lien « Revoir la dernière révélation » | Revoir la dernière révélation (écran 8) |
| Plus aucun fait à piocher | Blanc à liserés | « Pas de prochain quiz » + « Il n'y a plus de souvenirs à piocher », lien « Ajouter des souvenirs » | Ajouter un souvenir (écran 5) |

Le bouton n'a pas d'icône. L'étiquette « PARTICIPER AU QUIZ » est en première ligne, avec le badge éventuel aligné à droite.

Si plusieurs états s'appliquent en même temps (ex : l'auteur doit valider des réponses), le plus urgent l'emporte : valider > répondre > révélation disponible > en attente.

### Famille qui démarre (aucun quiz n'a encore eu lieu)

Le bouton « Participer au quiz » n'est pas affiché. Il est remplacé, au même endroit, par une carte **« Lancer votre premier quiz »** :
- les étapes à franchir, avec leur avancement (ex : « ✓ 2 joueurs sur 3 », « 1 souvenir ajouté ») ;
- deux boutons dans la carte : **« Inviter des membres »** et **« Ajouter un souvenir »**.

Dès le premier quiz, la carte laisse sa place au bouton « Participer au quiz ». « Consulter les connaissances » reste affiché : l'arbre sert aussi à construire la famille au démarrage.

### Existant (`src/app/home.tsx`)

**Fait le 2026-11-11**, d'après la maquette validée (charte dans `docs/design.md`, polices Fredoka/Nunito ajoutées au projet) :
- bandeau : nom de famille (menu déroulant pour changer de famille ou en créer une autre, bouton « Inviter » à côté de la famille courante), menu burger (« Créer une session maintenant » pour les tests, déconnexion) — **extrait le 2026-11-20 en composant partagé** `src/components/family-header.tsx` (lien d'invitation : `src/lib/use-invite-link.ts`), repris par l'écran « Ajouter un souvenir » ;
- bouton « Participer au quiz » avec ses 8 états (7 de la maquette + le cas rare « tu as rejoint après la pioche », en style atténué) ; distingue « La révélation est là ! » de « Quiz terminé » via un repère mémorisé sur l'appareil (`AsyncStorage`, posé par `reveal.tsx` à la consultation) — pas de notion de "vu" côté serveur ;
- carte « Lancer votre premier quiz » tant qu'aucune session n'a jamais eu lieu pour la famille ;
- « Consulter les connaissances » (ouvre l'arbre) avec le sous-titre « N souvenirs sur M personnes » ;
- « Ajouter un souvenir » avec l'alerte réserve bientôt vide (moins de 5 faits jamais posés) ;
- tuiles « Historique » (écran 12, pas encore construit — ne fait rien pour l'instant) et « Mes faits » (badge si une correction proposée sur l'un de mes faits attend ma décision, via `get_my_pending_corrections_count`).

**Pas d'icônes vectorielles** (comme pour l'arbre) : glyphes en caractères ou petites formes dessinées (View), en attendant de vraies icônes. Le choix de famille (écran 3) et « Créer une autre famille » sont une liste déroulante simplifiée dans le bandeau, pas un écran dédié.

### Pioche et création de session (`create-quiz-session`)

Edge Function (`supabase/functions/create-quiz-session`), appelée par un membre de la famille avec `{ family_id }`. Logique :

1. Vérifie que l'appelant est bien membre de la famille (sinon 403).
2. Refuse si une session est déjà `open` pour cette famille (sinon 409) — une seule session active à la fois.
3. Pioche **un seul fait** parmi ceux de la famille.
   - **Règle (décision du 2026-11-10)** : seuls les faits **jamais posés** sont piochés. Un fait déjà posé ne peut être repioché que s'il ne reste plus aucun fait jamais posé, et les joueurs en sont alors prévenus (forme à définir).
   - Pondération entre les faits jamais posés : bonus ×1.5 si le sujet est une personne centrale (priorité, pas exclusivité).
   - Un fait déjà posé dans une session encore `open` est exclu (pas de double-pioche concurrente).
   - **Corrigé le 2026-11-10** dans les deux implémentations, gardées alignées : `supabase/functions/create-quiz-session/pioche.ts` (testé par `pioche.test.ts`, `npm run test:pioche`) et `create_quiz_session_for_family()` (migration `20261110130000_pioche_never_posed_first.sql`, testée sur Postgres local). Le résultat renvoie aussi `reused` (fait déjà posé repioché, faute de faits jamais posés) et `neverPosedLeft` (faits jamais posés restants, pour l'alerte de l'accueil sous 5). En attendant la refonte de l'accueil, le message affiché après « Créer une session » le signale.
4. Crée la session (`opens_at` = maintenant, `closes_at` = +7 jours), une `quiz_questions` pour le fait retenu (avec `answer_value_snapshot`, et `validator_person_id` = auteur si le type est `free_text`), et les `question_recipients` associés : tous les joueurs de la famille sauf l'auteur du fait.

**Déclenchement** : deux voies coexistent.
- **Manuelle** (bouton dans l'app, Edge Function `create-quiz-session`) : c'est la voie utilisée pendant la phase de test.
- **Automatique** : `auto_create_quiz_sessions()`, programmée par `pg_cron` chaque lundi à 8 h (migration `20261109240000_automatic_triggering.sql`), ne pioche que pour les familles d'au moins 3 joueurs. La migration programme la tâche dès qu'elle est appliquée : si on veut rester en manuel, il faut la désactiver (`cron.unschedule`), et vérifier ce qui tourne avec `select * from cron.job;`.

**À revoir** : le timing de la tâche planifiée (jour et heure de la pioche).

L'Edge Function utilise la clé `service_role` (`ctx.supabaseAdmin`) pour écrire dans `quiz_sessions`/`quiz_questions`/`question_recipients`, qui n'ont pas de policy RLS d'écriture pour les joueurs (ces tables sont gérées par le système, voir `supabase/migrations/20261106130000_rls_policies.sql`).


## 5. Ajouter un fait

But : renseigner une information sur un membre de la famille, et retrouver les faits qu'on a déjà créés.

### Mes faits

Affiche la liste des faits créés par le joueur (les plus récents en premier), avec leur état : pas encore posé, posé dans la session en cours, révélé.

Pour chaque fait : la question (sujet inclus), la réponse donnée, l'anecdote si renseignée, et la date d'ajout.

**Propositions de correction** : quand quelqu'un propose une correction sur un de ses faits, le joueur la voit ici (badge sur le bouton « Mes faits » de l'accueil) et l'accepte ou la refuse. Notification par email en attendant les notifications push (phase 2, applis mobiles).

Actions :
- Modifier ou supprimer un fait **pas encore posé** (réponse, anecdote) — suppression avec confirmation
- Un fait posé ou révélé ne se modifie plus et ne se supprime plus : il passe par le mécanisme de correction (voir écran 8, Corrections)

**Simplifié pour l'implémentation initiale** : le statut (« pas encore posé » / « posé dans la session en cours » / « révélé ») est calculé en vérifiant l'existence d'une ligne `quiz_questions` liée et le statut de sa session — modifier/supprimer ne sont proposés que pour un fait « pas encore posé » (cohérent avec la RLS, qui bloque déjà l'écriture une fois posé). Modifier la **personne liée** ou l'**élément choisi** d'un fait n'est pas encore possible depuis « Mes faits » : ils sont affichés, mais seules la réponse et l'anecdote se modifient. L'UI de choix d'une personne liée existe maintenant à la création (voir Nouveau fait), elle pourrait être réutilisée ici.

**Refonte « Coucher de soleil » codée le 2026-11-23** (`src/app/my-facts.tsx`) — pas de maquette dédiée (comme pour l'écran 7) : bandeau famille partagé, une carte par fait avec une pastille de statut colorée, modifier/supprimer repris pour un fait pas encore posé.

**Trou comblé à cette occasion** : la ligne « Propositions de correction » ci-dessus décrivait une fonctionnalité jamais construite — l'accueil affichait déjà un badge sur « Mes faits » (`get_my_pending_corrections_count`), mais cet écran n'affichait rien du tout à son sujet, et aucune fonction ne renvoyait le détail d'une correction en attente (`facts.pending_correction` n'est plus lisible par une requête directe depuis la migration `20261110140000_hide_answers_from_direct_reads.sql`, qui a retiré ces colonnes des privilèges de lecture — le commentaire de `20261109220000_corrections.sql` affirmant le contraire est resté périmé). Ajouté : `get_my_pending_corrections(p_family_id)` (`security definer`, voir `supabase/migrations/20261123140000_my_pending_corrections_detail.sql`) renvoie la question, la réponse actuelle, la proposition et le commentaire ; affiché en haut de l'écran dans une carte brune par correction, avec « ✓ Accepter » / « ✗ Refuser » (`validate_correction`, inchangée).

**Vérifié à l'écran** (famille jetable, 1 auteur + 1 autre joueur, 3 faits dans les 3 statuts + 1 correction proposée par l'autre joueur sur le fait révélé) : affichage des 3 statuts avec leur pastille, modifier/annuler sur le fait pas encore posé, acceptation de la correction (la carte disparaît, le fait révélé affiche la nouvelle valeur).

### Nouveau fait

#### Forme de la réponse choisie par l'auteur (décidé le 2026-11-24, **fait le 2026-11-26** — communes françaises non construites, voir `roadmap.md`)

Pour certaines questions, c'est **l'auteur du fait qui choisit la forme de la réponse** : une date précise ou juste l'année, un âge ou une année, une commune ou un pays (ou une adresse ou une commune). Exemple : « Quand Marie a-t-elle pris sa retraite ? » → date précise, année ou âge, selon ce que l'auteur sait.

- **Catalogue** (`docs/question-templates.toml`, complété le 2026-11-24) : champ `formes` (types possibles, le premier = celui par défaut, égal à `kind`), `text_neutre`, et pour chaque autre type un bloc `[template.forme.<type>]` avec son `text` et son `recap`. 17 questions concernées :
  - **date / année / âge** : naissance (date, année), retraite (date, année, âge), mariage (date, année, âge), rencontre (année, date, âge), permis (année, âge, date), emménagement (année, date) ;
  - **âge / année** : fin de l'école, apprendre à nager, départ du domicile, premier ordinateur (âge, année) ; premier concert, premier avion, voyage dans un pays (année, âge) ;
  - **lieu** : mariage (commune, pays), voyage de noces (pays, ville), service militaire (ville, pays), adresse de naissance (adresse en saisie libre, commune).
  Ne changent pas : questions dont la forme découle de la question (âge de l'aîné à la naissance, télévision à la maison, pays étrangers, listes, saisie libre).
- **Deux formulations** (décision du 2026-11-24) :
  - **dans la liste** de « Ajouter un souvenir », tant que l'auteur n'a rien choisi : la question **neutre** (`text_neutre`), ex. « Quand Marie a-t-elle pris sa retraite ? », « Où s'est-elle mariée ? » ;
  - **une fois la forme choisie** (dans la tuile ouverte, dans « Mes questions », pour les joueurs, à la révélation) : la question **précise** de cette forme, ex. « À quelle date… », « En quelle année… », « À quel âge… », « Dans quel pays… » ;
  - **récapitulatif** : la phrase de la forme choisie (« … le 3 mars 2001 », « … en 2001 », « … à 62 ans »).
- **Dans la tuile ouverte** — **même principe que les éléments choisis** (`<pays>`, `<conjoint>`), décidé le 2026-11-24 pour prendre moins de place. Maquette : `docs/maquettes/soleil/Fait.dc.html` avec `etat="forme"` et `forme` = `aucune` / `year` / `date` / `age` (écrans `FaitFormeChoix`, `FaitFormeAnnee`, `FaitFormeDate`, `FaitFormeAge`, rangée « Forme de la réponse » du canvas) :
  1. **à l'ouverture**, la question est en forme **neutre** (« Quand Marie a-t-elle pris sa retraite ? ») et une ligne compacte **« Répondre par : [Date précise] [Année] [Âge] »** (pastilles en pointillés, comme le choix d'un élément) apparaît sous la question ; le champ de réponse est grisé (« Choisis d'abord la forme de la réponse »), « Enregistrer » inactif ;
  2. **une fois la forme choisie**, la ligne disparaît, la question prend la formulation précise et **sa partie « forme » est soulignée en pointillés et cliquable** (« **En quelle année** Marie a-t-elle officiellement pris sa retraite ? », « **À quelle date**… », « **À quel âge**… », « **Dans quel pays**… ») ; le champ de réponse correspondant s'active ;
  3. **toucher la partie soulignée** rouvre le choix de la forme sans annuler le reste de la saisie (anecdote, élément choisi) ; la réponse est gardée si elle se convertit sans ambiguïté (date → année), sinon effacée.
  - Une question avec un élément choisi **et** une forme (voyage dans un pays : `<pays>` + année/âge) a deux parties soulignées, chacune modifiable séparément.
  - Choisir une forme ne compte pas comme « saisie commencée » (la tuile reste « ouverte pour voir » tant qu'aucune valeur n'est saisie).
  - Dans « Mes questions modifiables », la question s'ouvre directement avec sa forme enregistrée (partie soulignée, modifiable tant que le fait n'est pas posé).

**Vérifié à l'écran le 2026-11-27, conforme à la maquette** (`Fait.dc.html`, états `forme="aucune"`/`year`/`date`/`age`) : porte d'entrée avec les pastilles en pointillés et le champ grisé tant que rien n'est choisi, « Enregistrer » inactif (vide, pas de logique séparée) ; une fois choisie, seul le repère interrogatif en tête de phrase est souligné et cliquable (coupe générique : tout template s'écrit « <repère> <sujet> … », donc couper juste avant `<sujet>` suffit, pas besoin d'un repère par template) ; toucher le repère rouvre la même rangée de pastilles, celle en cours surlignée ; une question avec élément choisi et forme (voyage dans un pays) a bien ses deux parties soulignées séparément ; un fait déjà créé s'ouvre directement avec sa forme, sans porte d'entrée. **Simplification assumée** : la réponse est toujours effacée en changeant de forme (pas de conversion automatique date→année/âge, jugée trop incertaine sans plus de contexte).

- **⚠ Calendrier (type « date ») à revoir** (signalé par Sylvain le 2026-11-24) : la dernière fois qu'il l'a testé, le sélecteur de date **ne fonctionnait pas**. À vérifier et corriger avec Claude Code avant ou avec ce chantier, puisque la forme « date précise » va être proposée pour bien plus de questions (dans « Ajouter un souvenir », « Mes faits », « Répondre » et les corrections, tous via `AnswerInput`). Tester sur web et sur téléphone.
- **Pour les joueurs** : ils répondent avec le **même type** que celui choisi par l'auteur (champ adapté dans « Répondre »), et la comparaison juste/faux se fait dans ce type. Pas d'écart affiché pour une date précise (décision du 2026-11-24 ; l'écart « à N ans près » reste pour les années, et les nombres/âges).
- **Préposition de lieu** : `{réponse_lieu}` (dans `recap`) et `<pays_lieu>` (dans `text` et `recap`) ajoutent la bonne préposition : « à Lyon » (commune ou ville), « en Italie », « au Portugal », « aux États-Unis » (pays). Il faut donc connaître la préposition de chaque pays de `src/constants/countries.ts` (féminin ou commençant par une voyelle → « en », masculin → « au », pluriel → « aux » ; quelques exceptions : « à Cuba », « à Malte », « à Singapour »…). Corrige au passage « en <pays> » de la question du voyage, faux pour « au Portugal ».
- **À faire côté serveur** (migration) :
  - `question_templates` : `answer_forms`, `template_text_neutral`, `form_texts` (voir `data-model.md`), remplis depuis le catalogue (et `supabase/seed.sql` à resynchroniser) ;
  - `facts.answer_kind` (null = type par défaut) ; `quiz_questions.answer_kind_snapshot` copié à la pioche ;
  - `submit_answer` compare avec le type du fait ; `get_revealed_question` (et ce qui affiche une question : Répondre, Ma question, Mes faits, récapitulatif) renvoie le type et le texte de la forme choisie ; `substitute_question_text` doit savoir prendre le texte d'une forme et gérer `<pays_lieu>` ;
  - vérifier que les faits déjà créés (sans `answer_kind`) gardent exactement leur comportement actuel.
- **Type « commune » (`city`)** — **décidé le 2026-11-24** : une **liste des communes françaises**, avec **saisie libre toujours possible** si on ne trouve pas (ville étrangère comme « Venise », lieu-dit, orthographe d'époque). Même fonctionnement qu'une liste de référence : nouvelle liste `communes` dans `list_items` (recherche serveur `search_list_items`, champ `SearchableDropdown`), la valeur tapée hors liste est acceptée telle quelle (comparée après normalisation).
  - **Source** : Wikidata est possible, mais la source officielle est plus simple et plus fiable : l'**API Découpage administratif** de l'État (`https://geo.api.gouv.fr/communes?fields=nom,codeDepartement&type=commune-actuelle,commune-deleguee,commune-associee`, gratuite, sans clé), ou le fichier du Code officiel géographique de l'INSEE. Un script comme `scripts/wikidata-listes.mjs` (ex. `scripts/communes.mjs`) écrit `data/listes/communes.txt`, puis `build-list-items.mjs` en fait une migration ; à lancer sur l'ordinateur (l'environnement de Claude n'a pas accès à ces sites). Environ 35 000 communes actuelles + quelques milliers d'anciennes.
  - **Communes anciennes** : inclure les communes déléguées et associées (anciennes communes fusionnées), puisque les souvenirs de famille remontent souvent avant les fusions (ex. une commune nouvelle née en 2016).
  - **Homonymes** (des centaines de « Saint-Martin… ») : afficher le département pour distinguer — format **« Nom (numéro du département) »**, ex. « Reventin-Vaugris (38) », « Saint-Martin-de-Ré (17) » (décidé le 2026-11-24 ; Corse : 2A/2B, outre-mer : 971 à 976). `list_name = 'communes'` est à ajouter à la contrainte de `list_items.list_name` et à `KNOWN_LISTS` de `build-list-items.mjs`.
  - Tant que la liste n'est pas chargée, le champ commune reste une saisie libre (comme aujourd'hui).
- `place` n'est plus utilisé par le catalogue (remplacé par `formes` : commune + pays) ; le type reste accepté par la base.

**Refonte décidée le 2026-11-20, codée le 2026-11-20** (`src/app/add-fact.tsx`, charte Soleil) — remplace la description « 4 zones » ci-dessous. Maquette : rangée « B · Créer un fait » du canvas « Quizamily – Pistes chaleureuses » (lien dans `design.md`), source dans `docs/maquettes/soleil/` (`Fait.dc.html`, paramètres `etat` et `repere`). Répartition des questions par thème calculée par `src/lib/add-fact-catalog.ts` (module pur, testé par `add-fact-catalog.test.ts`, `npm run test:add-fact-catalog`).

**Écarts avec la description ci-dessous, et simplifications** :
- la tuile s'agrandit sur place **sans animation de hauteur** (affichage conditionnel), dans l'esprit des autres écrans MVP (comme `respond.tsx`/`validate.tsx`) ;
- **corrigé le 2026-11-23** (signalé par l'utilisateur) : la tuile ouverte s'affiche **exactement à la place de la question touchée**, dans la liste où elle se trouvait (« à renseigner » ou « Mes questions modifiables ») — pas hissée en haut de la carte comme décrit plus bas. En étant scrollé plus bas dans la carte, la hisser en haut la faisait sortir de l'écran sans que le scroll suive, donnant l'impression qu'elle avait disparu ; et même avec un défilement automatique, revenir en arrière après avoir cliqué par erreur aurait demandé de redescendre dans la liste. Rester à sa place évite les deux ;
- **ajouté le 2026-11-23** (demandé par l'utilisateur), pour une question à élément choisi (conjoint, pays) : une fois choisi, l'élément s'affiche **souligné en pointillés dans le texte de la question** (en cours de création seulement, pas pour une question déjà créée via « Mes questions modifiables ») ; le toucher efface juste ce choix et rouvre son sélecteur, sans toucher au reste de la saisie (réponse, anecdote) — jusque-là, se tromper obligeait à « Annuler » toute la tuile. Nécessite un découpage du texte en segments (`buildQuestionSegments`, à côté de `previewQuestionText`) plutôt qu'une simple chaîne, pour isoler l'élément cliquable. **Corrige au passage** un effet de bord du sélecteur de pays saisissable (passé de chips à `SearchableDropdown` le même jour) : le sélecteur se refermait dès la première lettre tapée, la valeur devenant alors « non vide » — `onFocusChange` sur `SearchableDropdown` garde le sélecteur affiché tant qu'il a le focus, indépendamment du contenu tapé ;
- « toucher ailleurs referme la tuile » n'est implémenté que pour les actions qui changent explicitement de contexte (toucher une autre tuile, une autre personne, un autre thème) : il n'y a pas de zone de fond cliquable dédiée pour fermer une tuile « ouverte pour voir » en touchant un espace vide de la carte ;
- le bandeau famille (barre du haut) est le composant partagé `src/components/family-header.tsx`, extrait de l'accueil à cette occasion (voir aussi `src/lib/use-invite-link.ts`) ;
- **pas encore vérifié à l'écran** : le geste de glissement réel entre deux cartes de thème (l'automatisation ne sait pas simuler un vrai glissement, limitation déjà connue pour l'arbre) — vérifié en revanche par le repère des thèmes (saut direct) et par défilement à la souris/clic, qui empruntent le même code de positionnement.

- **Haut de page** : barre de la famille (comme l'accueil), puis flèche retour + titre « Ajouter un souvenir ».
- **Personnes** : rangée de ronds qui défile horizontalement ; la personne choisie est encadrée. Ordre de tri : à décider plus tard.
- **Récapitulatif rapide** de la personne choisie : « 12 souvenirs connus · 4 en réserve » (connus = révélés ; en réserve = faits créés pas encore posés, par n'importe qui).
  **Changé le 2026-11-24** (pour laisser plus de hauteur à la carte du thème et à la question) : plus de ligne séparée sous les personnes — les chiffres sont **dans le cadre de la personne choisie**, à droite de son rond et de son prénom, sur deux lignes courtes : « **12** souvenirs » / « **4** en réserve » (nombre en gras). Seul ce cadre s'élargit (≈ 150 px au lieu de ≈ 64), la rangée garde **la même hauteur**, et on voit toujours plusieurs autres personnes à côté. En changeant de personne, le cadre passe à la nouvelle (petite animation) et **la rangée défile automatiquement pour que la personne choisie soit entièrement visible**. Maquette : `docs/maquettes/soleil/Fait.dc.html`.
- **Repère des thèmes** au-dessus de la carte, qu'on touche pour aller directement à un thème : doit rester discret mais immédiatement compréhensible. **Retenu le 2026-11-20 : une rangée de noms de thèmes qui défile** (thème actif en brun plein, les autres translucides ; pendant une recherche, un petit chiffre jaune sur les thèmes qui ont des résultats). La variante en points (`FaitPoints.dc.html`) n'est pas retenue. Les thèmes complets pour la personne vont en fin de liste.
- **Carte du thème** : une grande carte par thème, on glisse horizontalement pour passer au suivant (on voit le bord de la carte suivante). En-tête : nom du thème + bouton « Surprends-moi » (une question au hasard du thème). Dedans, défilement vertical :
  1. les questions **à renseigner** (sans intertitre) ; les questions qu'on peut renseigner plusieurs fois (voyage par pays, mariage par conjoint) y restent toujours ;
  2. **« Mes questions (modifiables) »** : mes faits pas encore posés, ouvrables pour modifier ma réponse ou supprimer le fait (avec confirmation). Tuile pleine (fond crème, bordure brune légère) : la question, puis une ligne avec « Ta réponse : … » dans une pastille (coupée par « … » si trop longue) et « ✎ Modifier » à droite ;
  3. **« Déjà renseignées »** : faits créés par d'autres ou déjà posés — la question seule, jamais la réponse, grisée et **désactivée** (pas cliquable). Voir les questions des autres ne pose pas de problème.
  Thème complet : un message « Tout est renseigné pour <personne> dans ce thème », puis les groupes 2 et 3.
- **« Questions phares »** (demandé par Sylvain le 2026-12-02, pas maquetté ni codé) : un **faux premier thème**, placé **avant tous les autres** (première carte, premier nom du repère des thèmes ; c'est celui qu'on voit en arrivant sur l'écran). Il contient **les 10 questions les plus saisies sur l'ensemble des familles** de la base, **parmi celles qui sont encore « à renseigner » pour la personne choisie** (aucun souvenir avec ce modèle pour elle). La liste change donc quand on change de personne, et une question renseignée sort de la liste (la suivante du classement prend sa place).
  - **Classement (précisé par Sylvain le 2026-12-02)** : les modèles **les plus saisis** (nombre de souvenirs `facts` créés avec ce modèle, toutes familles confondues) — ça reflète ce que les gens ont envie de poser, sans le hasard du tirage. Égalités départagées au hasard.
  - **Démarrage** : **tant qu'il y a moins de 10 familles ou moins de 100 souvenirs** dans la base, les 10 questions sont **tirées au hasard** parmi celles à renseigner pour la personne (pas de classement).
  - Les questions qu'on peut renseigner plusieurs fois (voyage par pays, mariage par conjoint) peuvent y figurer.
  - **Confidentialité** : seul le classement des modèles sort de la base (fonction serveur qui renvoie des identifiants de modèles dans l'ordre), jamais un souvenir ni le nombre de questions d'une autre famille.
  - Même présentation que les autres cartes (« Surprends-moi », recherche), mais **sans** les groupes « Mes questions (modifiables) » et « Déjà renseignées » (ils restent dans leur vrai thème).
- **Recherche** : champ fixe en bas de l'écran, filtre les questions du thème affiché. Si le thème affiché n'a aucun résultat mais que d'autres en ont : le repère des thèmes l'indique (nombre de résultats par thème) et la carte propose « N questions dans <thème> » pour y aller.
- **Choisir une question** : la tuile s'agrandit sur place (pas de changement d'écran) avec les champs (réponse, anecdote) et « Annuler » / « Enregistrer ». Si elle est trop haute, elle s'ouvre en haut de la liste et défile dans la carte. Deux états :
  - **ouverte pour voir** (juste touchée, rien de saisi) : toucher ailleurs, faire défiler, glisser ou changer de personne la referme aussitôt ; la recherche reste visible ;
  - **saisie en cours** (une valeur dans n'importe quel champ : réponse, anecdote, conjoint, pays…) : la question reste ouverte, **on ne peut plus glisser entre les thèmes ni changer de personne** jusqu'à « Enregistrer » ou « Annuler » ; la recherche est masquée et la tuile remonte au-dessus du clavier. Si on efface tout, elle redevient « ouverte pour voir ».
- **Après « Enregistrer »** : la tuile se referme et **disparaît des questions à renseigner** (son statut change) pour **réapparaître dans « Mes questions (modifiables) »**, avec un bref « Ajouté ! » ; le récapitulatif (« N en réserve ») se met à jour ; on reste sur l'écran (plus d'écran de confirmation). Exception : une question qu'on peut renseigner plusieurs fois (voyage par pays, mariage par conjoint) reste aussi dans les questions à renseigner.
- Plus tard : flèches gauche/droite sur ordinateur, ordre des personnes.

**Version actuelle (avant la refonte)** :

Un seul écran (pas un assistant multi-étapes), avec 4 zones :

1. **Choix du sujet** : des cases représentant des personnes (photo ou, par défaut, un placeholder — initiales/icône), les personnes centrales en premier. La première est présélectionnée à l'arrivée sur l'écran. Une dernière case "autre" ouvre la liste complète de la famille. Le sujet n'est plus limité aux personnes centrales (elles restent juste prioritaires, y compris pour la pioche plus tard — voir `concept.md`). Le dernier sujet et le dernier thème choisis sont mémorisés en local sur l'appareil (par joueur, pas partagé avec le reste de la famille), pour retrouver le même contexte à la prochaine ouverture de l'écran.
2. **Thèmes** : des chips filtrant le catalogue par catégorie, calculées dynamiquement à partir des questions encore disponibles pour le sujet choisi (pas un nombre figé) — les plus pertinentes affichées, un "+" pour voir les autres. Optionnel : sans thème choisi, la recherche porte sur tout le catalogue éligible.
3. **Recherche** : un champ de recherche textuelle dynamique (ex: taper "école" pour trouver les questions liées à l'école), qui filtre en direct la liste des questions (déjà filtrée par thème si un thème est choisi, et par les conditions du sujet : femme/homme/vivant/a des frères et sœurs — et par les questions déjà posées pour ce sujet, qu'on ne peut pas créer deux fois). Un lien « Réinitialiser les filtres » apparaît dès qu'un thème ou une recherche est actif. Un bouton « Surprends-moi » choisit une question au hasard parmi les résultats actuellement filtrés, pour réduire le temps de décision. Un compteur rappelle combien de faits ont déjà été ajoutés sur le sujet et combien de questions restent disponibles.
4. **Question + réponse** : une fois une question choisie, l'écran se réduit (sujet/thèmes/recherche se replient derrière un bouton « Modifier les filtres », qui les rouvre sans perdre la sélection en cours) pour mettre en avant la question, son champ de réponse adapté au type (y compris un vrai sélecteur calendrier pour les dates), et l'anecdote/contexte optionnelle juste en dessous (+ pièce jointe, hors MVP).
→ Confirmation, puis « Ajouter un autre fait » (le sujet et le thème restent sélectionnés) ou retour à l'accueil

Cas particuliers :
- Type liste : champ de recherche au fil de la frappe (8 propositions, insensible aux accents) ; si la valeur tapée n'est pas dans la liste, elle est ajoutée telle quelle pour la famille à l'enregistrement du fait (visible tout de suite dans la famille, base globale après validation). Une question peut limiter les propositions à une catégorie (premier concert → seulement des artistes de musique).
- Type lieu : choix entre pays et commune

**Unicité** : une question ne peut être créée qu'une fois pour la combinaison question + sujet + personne liée ou élément choisi. Par exemple, « voyage en <pays> » peut être créée une fois par pays, et « date de mariage » une fois par conjoint en cas de remariage.

**État de l'implémentation** : les 32 templates sont proposés, y compris ceux avec une personne liée (`<conjoint>` : détectée automatiquement si déjà connue, sinon choisie parmi les personnes existantes ou créée à la volée), avec un élément à choisir (`<pays>`) et les types commune et lieu (migration `20261109250000_linked_person_and_slot_templates.sql`).

**À tester** : les questions avec personne liée, élément à choisir, commune ou lieu n'ont pas encore été testées en conditions réelles.

Photos des personnes : placeholder pour l'instant, le vrai upload est un chantier séparé.


## 6. Répondre

But : répondre à une question de la session en cours.

**Refonte décidée le 2026-11-23, codée le 2026-11-23** (`src/app/respond.tsx`) — charte « Coucher de soleil ». Maquette : rangée « B · Répondre et révélation » du canvas (lien dans `design.md`), source `docs/maquettes/soleil/Repondre.dc.html` (paramètre `etat` : `question`, `envoyee`, `auteur` ; écrans `RepondreEnvoyee` et `MaQuestion` = mêmes avec un autre `etat`).

**Écarts avec la description ci-dessous, et implémentation** :
- bandeau famille partagé (`src/components/family-header.tsx`), comme les autres écrans repris dans cette charte ;
- l'avancement et l'anecdote modifiable demandent deux nouvelles fonctions `security definer` : `get_question_progress` (compteur + noms des retardataires seulement à partir de 65 % de réponses — `null` avant ce seuil, tableau vide une fois tout le monde répondu) et `update_fact_context` (l'auteur modifie son anecdote tant que la question est en jeu, sans toucher à sa réponse) — voir `supabase/migrations/20261123120000_respond_and_reveal_rpcs.sql` et le correctif `20261123130000_question_progress_everyone_answered.sql` (le premier jet renvoyait `null` au lieu d'un tableau vide une fois tout le monde répondu, trompeur à l'écran : repéré en testant avec un compte jetable) ;
- **vérifié à l'écran** (famille jetable à 1 auteur + 3 destinataires) : carte brune → prune après réponse, modification de sa réponse, compteur et seuil des 65 % (bascule de « les noms s'afficheront… » à la liste des retardataires avec « toi », puis à « Tout le monde a répondu ! »), vue de l'auteur (bonne réponse, anecdote modifiable via `update_fact_context`, grille « Qui a répondu ? », déclenchement de la révélation).

*Vue du joueur*
- **Haut de page** : bandeau famille partagé (`src/components/family-header.tsx`), puis flèche retour + titre « Question de la semaine ».
- **Carte de la question** (brun-orangé, décor de soleil, comme le bouton « action » de l'accueil) : rond de la personne concernée + « Une question sur <prénom> », la question en grand, pastille « Il reste N jours · jusqu'au <jour date> », puis sur fond crème le champ de réponse (même champ guidé qu'aujourd'hui, `AnswerInput`) et le bouton « Valider ma réponse ».
- **Réponse envoyée** : la carte passe en **prune** (décor de lune, comme l'état « attente » de l'accueil) : « Réponse envoyée », la question, « Ta réponse » en grand + bouton « Modifier », puis « Révélation <jour date> · modifiable jusque-là ». Règles de modification et de verrouillage inchangées (voir plus bas).
- **Teaser** sous la carte : « Qui a posé cette question ? Réponse à la révélation… ».
- **Avancement — compteur seulement** (décision du 2026-11-23) : « X ont répondu · Y attendus » + une barre d'autant de cases que de destinataires. **Jamais la liste de ceux qui ont répondu** : l'auteur ne reçoit pas sa propre question, il serait la seule personne absente de la liste, donc immédiatement identifié.
  - **Retardataires** : quand **au moins 65 % des destinataires** ont répondu (destinataires = joueurs qui ont reçu la question, donc sans l'auteur ; le joueur qui regarde compte), on affiche aussi **les noms des retardataires seulement** (« On attend encore : toi, Luc, Camille. N'hésite pas à les relancer ! » — « toi » si le joueur lui-même n'a pas répondu). Avant ce seuil : « Les noms des retardataires s'afficheront quand la plupart auront répondu. » Ça ne révèle pas l'auteur : il n'est ni parmi les répondants (jamais affichés) ni parmi les retardataires.
  - **Côté serveur, obligatoire** : ces informations doivent venir d'une nouvelle fonction `security definer` (ex. `get_question_progress(p_quiz_question_id)` → nombre de destinataires, nombre de réponses, et les noms des retardataires **seulement si** le seuil de 65 % est atteint, `null` sinon). Ne pas envoyer la liste complète au client pour filtrer côté app : elle serait lisible dans les outils réseau du navigateur. `get_question_participants` reste réservée à l'auteur.

*Vue de l'auteur (« Ma question »)*
- Même haut de page, titre « Ma question » ; carte **prune** « Ta question est en jeu » : la question, puis sur fond crème la **bonne réponse** et **ton anecdote**, avec un bouton **« Modifier l'anecdote »** et la phrase « Profite de la semaine pour enrichir ton souvenir : elle sera dévoilée à la révélation. (Photo et enregistrement : bientôt.) » — décision du 2026-11-23 : ça donne à l'auteur quelque chose à faire pendant la semaine de sa question. Photo et audio : plus tard (`fact_attachments`, prévu dans le modèle, hors MVP).
  - **Côté serveur** : la policy actuelle n'autorise l'auteur à modifier que ses faits **pas encore posés** ; il faut une fonction dédiée (ex. `update_fact_context(p_fact_id, p_context_text)`, `security definer`) qui ne touche **que** l'anecdote (`facts.context_text`), réservée à l'auteur, autorisée tant que la question est en cours. La révélation lit déjà `facts.context_text` en direct (pas de copie figée), la nouvelle version y apparaîtra donc.
  - **Après la révélation** : à revoir avec la future discussion entre membres sur une question révélée (étape 5 de la roadmap) ; pour l'instant, modification réservée à la semaine de la question.
- **« Qui a répondu ? »** (réservé à l'auteur) : les ronds des destinataires avec une coche pour ceux qui ont répondu, grisés sinon, « N sur M », « On attend encore : … », et une note « Ce détail n'est visible que par toi… ».
- « Valider les réponses (N) » quand il y en a (écran 7, inchangé, sa refonte est une étape à part), et « Révéler maintenant (test) » avec « Ceux qui n'ont pas répondu compteront faux. »

**Version actuelle (avant la refonte)** :

Affiche :
- le texte de la question (« En quelle année Mamie M a-t-elle pris l'avion pour la première fois ? »)
- le champ de réponse du type de la question
- la deadline (« Il reste 3 jours »)

L'auteur du fait n'est pas affiché : il n'est dévoilé qu'à la révélation.

Actions :
- Valider la réponse → question suivante de la session, ou retour à l'accueil
- Passer → la question reste « pas répondu » jusqu'à la deadline
- Modifier sa réponse jusqu'à la deadline. Exception : pour une question en saisie libre, si tout le monde a répondu avant la deadline et que l'auteur a validé les réponses, elles sont verrouillées.

Cas particuliers :
- Type liste : même champ de recherche que l'auteur, mais seulement les valeurs de la liste globale (pas les ajouts de la famille, pour ne pas révéler la réponse) ; si la réponse n'y est pas, le joueur la tape en entier (comparée après normalisation).
- Le joueur est le sujet de la question (personne centrale avec un compte) : dans l'idéal, la question est formulée à la 2e personne (« En quelle année avez-vous pris l'avion… »). Pas prioritaire, même chantier technique que l'accord au féminin.

**Simplifié pour l'implémentation initiale** (`src/app/respond.tsx`) : pas de notion de « question suivante » (une session n'a qu'une seule question, voir `concept.md`) — après validation, retour à l'accueil. Pas de notification. Pas de retour immédiat juste/faux : le résultat n'est connu qu'à la révélation (écran 8).

**Blocage des réponses** (corrigé le 2026-11-10, migration `20261110100000_reveal_waits_validation_and_answer_lock.sql`) : `submit_answer` refuse toute réponse une fois la deadline passée ou la session clôturée, et refuse la modification d'une réponse libre une fois que tout le monde a répondu et que l'auteur a validé (verrouillage prévu plus haut). Une réponse modifiée avant ce verrouillage repart de zéro : une validation précédente est effacée. Le message de refus du serveur s'affiche tel quel sur l'écran.

### Vue de l'auteur (« Ma question »)

L'auteur du fait posé n'est pas un destinataire (il ne répond jamais à sa propre question), mais accède depuis l'accueil à un lien « Voir ma question » (plutôt que « Répondre ») qui affiche :
- la question et sa réponse (lecture seule, pas de modification ni suppression possible une fois posée)
- l'anecdote, si renseignée
- **qui, dans la famille, a déjà répondu ou non** (juste le statut — jamais le contenu de la réponse de chacun, pour ne pas gâcher la révélation)

Implémenté via une fonction `get_question_participants(p_quiz_question_id)` (`security definer`, voir `supabase/migrations/20261109180000_question_participants_rpc.sql`) plutôt qu'un assouplissement de la policy RLS sur `question_recipients` — une policy plus large aurait aussi exposé `answer_given`/`result` de chacun.


## 7. Valider les réponses libres

But : pour l'auteur d'un fait en saisie libre (ou celui qui a pris la main), accepter ou refuser les réponses non identiques.

La validation est **anonyme** : le validateur ne voit pas qui a donné chaque réponse.

Affiche :
- la question et la bonne réponse
- les réponses à valider, **regroupées par valeur identique** (« Durant » : 3 réponses), pour ne valider qu'une fois
- les réponses déjà validées automatiquement, pour information

**Décisions appliquées aux réponses identiques** (décidé le 2026-11-26, **fait le même jour**) : quand l'auteur accepte ou refuse une réponse, **la même décision s'applique automatiquement à toutes les réponses identiques**, y compris celles qui arrivent **après** sa décision (et aux rattrapages, voir « Arriver en cours de route » — pas encore codé). Moins de travail pour l'auteur. « Identique » = après normalisation : **sans tenir compte des majuscules, des accents, des espaces en trop, de la ponctuation ni des articles en début de réponse** (« Un vélo bleu » = « vélo bleu » = « Le vélo bleu ») ; **pas de tolérance aux fautes de frappe** (« velo bleux » ≠ « vélo bleu ») pour ne jamais valider une mauvaise réponse proche. Le regroupement de l'écran de validation utilise la même normalisation. **Vérifié à l'écran** (famille de test durable, 2 destinataires) : une première réponse libre part en attente, l'auteur l'accepte ; une seconde réponse du second destinataire, identique après normalisation (casse/accents différents), est acceptée automatiquement sans repasser par l'écran de validation.

Actions :
- Accepter ou refuser chaque réponse (ou groupe de réponses)
- Une fois tout validé → la question sera révélée à la deadline, ou tout de suite si la deadline est passée

Implémenté (`src/app/validate.tsx`) via `get_pending_validations`/`validate_pending_answers` (`security definer`, voir `supabase/migrations/20261109200000_validate_free_text_answers.sql` et `20261109210000_gate_validation_anonymity.sql`) : ces fonctions ne renvoient jamais qui a donné quelle réponse (juste la valeur, son nombre d'occurrences, et les ids de ligne nécessaires pour appliquer la décision), pour respecter l'anonymat documenté ci-dessus. Accessible depuis « Ma question » (écran 6) via un lien « Valider les réponses (N en attente) » dès qu'il y en a ; `reveal_current_question` refuse maintenant explicitement de révéler tant qu'il en reste (plus d'auto-résolution silencieuse en "incorrect").

**Refonte « Coucher de soleil » codée le 2026-11-23** — pas de maquette dédiée (étape à part de celle de « Répondre »/« Révélation », voir `roadmap.md`) : bandeau famille partagé, panneau « À valider » (une carte par groupe, pilule du nombre de réponses, boutons « ✓ Accepter » plein / « ✗ Refuser » en liséré rouge), panneau « Déjà validées automatiquement » en lecture seule, carte « Tout est validé ! » quand il n'y a plus rien à faire, avec un bouton « Retourner à Ma question ». Comportement inchangé, aucun nom de joueur affiché (toujours anonyme). **Vérifié à l'écran** (famille jetable, 1 auteur + 3 destinataires, 1 réponse exacte + 2 variantes orthographiques) : 2 groupes à valider affichés une fois le seuil d'anonymat atteint, accepter et refuser chacun, retour à « Ma question » qui reflète l'état à jour.

**Anonymat contre la corrélation temporelle** (2026-11-09, repéré par l'utilisateur) : l'écran « Ma question » montre « qui a répondu » par nom, en temps réel. Si les groupes à valider apparaissaient eux aussi au fil de l'eau, un groupe de taille 1 apparaissant juste après qu'un ✓ s'affiche pour une personne lui serait trivialement attribuable — cassant l'anonymat malgré le regroupement par valeur. Solution retenue : les groupes (en attente **et** déjà auto-validés, même risque sur les deux) ne sont visibles qu'une fois que **plus des 2/3 des destinataires ont répondu**, ou que le moment de la première relance à l'auteur est atteint (pas de vraies notifications encore, mais le même calcul que `concept.md` : dès que tout le monde a répondu, ou au plus tard 24h avant la deadline). Avec un petit nombre de destinataires, les 2/3 arrondissent de fait à « tout le monde » (fuite fermée complètement) ; avec une famille plus nombreuse, la validation « au fil de l'eau » reste possible un peu plus tôt, sur un groupe assez grand pour rester anonyme.

**Simplifié pour l'implémentation initiale** : pas de « prise de main » (un autre joueur prenant le relais après 7 jours si l'auteur ne valide pas) — auteur uniquement pour l'instant. Pas de vraies notifications/relances (le calcul du seuil des 24h avant deadline est réutilisé pour le déblocage de la validation, mais aucun email n'est envoyé).


## 8. Révélation

But : découvrir la bonne réponse et les résultats d'une question.

**Refonte décidée le 2026-11-23, codée le 2026-11-23** (`src/app/reveal.tsx`) — charte « Coucher de soleil ». Maquette : `docs/maquettes/soleil/Revelation.dc.html` (paramètres `etat` : `suspense`, `trouve`, `rate` ; `exemple` : `annee` ou `artiste` pour une réponse longue) ; écrans `RevelationTrouve`, `RevelationRate`, `RevelationTexte`.

**Écarts avec la description ci-dessous, et implémentation** :
- `get_revealed_question` renvoie maintenant `personId` par participant (même migration que ci-dessus, `20261123120000_respond_and_reveal_rpcs.sql`) : sert à isoler « ma réponse » dans sa propre carte et à colorer chaque rond comme ailleurs dans l'app (`avatarColorFor`) ;
- les animations de la maquette (suspense qui scintille, bonne réponse qui surgit, confettis, tremblement) tournent en boucle sur le canvas pour qu'on les voie (voir `docs/maquettes/LISEZMOI.md`) ; dans l'app, elles ne jouent qu'une fois, au toucher de « Découvrir la réponse » — **codées le 2026-11-23** avec l'API `Animated` native (pas Reanimated, jamais utilisé dans le code existant — voir `src/app/family-tree.tsx` pour la même convention, pilote natif désactivé sur web via `USE_NATIVE_DRIVER`) : la bonne réponse surgit (spring avec léger dépassement), confettis si trouvé, tremblement de la carte si raté. Ne jouent que si le suspense a été affiché à cette ouverture (jamais en rouvrant une révélation déjà vue sur l'appareil, vérifié à l'écran) ;
- **vérifié à l'écran** (famille jetable, 1 auteur + 3 destinataires dont 1 juste et 1 faux) : suspense à la première consultation (sur l'appareil, pas par compte — comme documenté dans « Règles communes »), bonne réponse, carte « Bravo, tu as trouvé ! » et carte « Raté, de peu ! » (avec l'écart « à N ans près »), anecdote de l'auteur affichée en citation, résultats des autres groupés par résultat (sans répéter ma propre réponse), lien de correction (non-auteur) et absence de ce lien pour l'auteur.

- **Haut de page** : bandeau famille, flèche retour + titre « Révélation ».
- **Suspense** (seulement pour la **révélation de la semaine**, la première fois que le joueur l'ouvre) : carte prune « Révélation de la semaine » avec le rond de la personne et la question, un cadre en pointillés « ? ? ? ? » qui scintille, et un gros bouton jaune **« Découvrir la réponse »** qui pulse doucement ; dessous : « N joueurs ont tenté leur chance… et qui a posé la question ? ». Rouverte plus tard (accueil, archives, déjà vue sur cet appareil) : tout s'affiche directement, sans suspense ni animation. Le repère « déjà vue » peut réutiliser celui que l'accueil pose déjà (`AsyncStorage`, posé par `reveal.tsx`).
- **Au toucher de « Découvrir la réponse »** (animations jouées **une seule fois** ; sur le canvas elles tournent en boucle pour qu'on les voie) :
  - la **bonne réponse surgit** dans un cartouche crème (petit rebond : agrandissement puis retour à la taille normale avec une légère rotation) ; en grand pour une réponse courte (année), plus petit et sur plusieurs lignes pour une réponse longue (« Les Compagnons de la chanson ») ;
  - **trouvé** : pluie de **confettis** aux couleurs de la charte (jaune, brun, menthe, lavande, orange, rose, et une touche de bleu et rouge) ;
  - **raté** : pas de confettis, la carte de ma réponse **tremble** brièvement.
- **Ma réponse, à part et bien distincte** (décision du 2026-11-23), juste sous la question :
  - trouvé : carte jaune, coche dans un rond brun, « Bravo, tu as trouvé ! » + « Ta réponse : … » ;
  - raté : carte crème bordée de rouge, croix, « Raté, de peu ! » + « Tu avais dit … » ;
  - pour les réponses **année ou nombre** : l'écart avec la bonne réponse (« à 4 ans près », « à 3 près ») ; rien pour les autres types ;
  - l'auteur (qui n'a pas répondu) et un joueur qui n'a pas répondu n'ont pas cette carte (pour ce dernier : « Tu n'as pas répondu cette fois »).
- **« Question posée par <auteur> »** : son rond + son anecdote présentée comme une citation (guillemet orange, italique).
- **Résultats des autres joueurs, groupés par résultat** (ma réponse n'y est pas répétée) : titre « X joueurs sur Y ont trouvé » (Y = tous les destinataires, moi compris), puis « Ont trouvé » (rond, prénom, pastille jaune avec coche et la réponse), « Se sont trompés » (pastille rose avec la réponse, **pas barrée** ; l'écart en dessous du prénom pour une année ou un nombre), « N'ont pas répondu » (rond grisé, « compté faux »). Les pastilles passent à la ligne pour une réponse longue. Réponses « annulées » (après une correction acceptée) : voir l'écran 16 (barrée, pastille « annulée », sans maquette).
- **« N'ont pas répondu »** : rond et prénom seulement, **sans « compté faux »** (inutile, retiré à la demande de Sylvain le 2026-11-25).
- **« Tous les souvenirs de <prénom> »** (tuile rose) : ouvre l'arbre centré sur la personne, récapitulatif ouvert (`/family-tree?person=<id>&recap=1`, existe déjà), avec « Celui-ci vient de s'y ajouter ».
- « Retour à l'accueil » (bouton brun), puis un lien discret « Une erreur dans la réponse ? Proposer une correction » (formulaire de correction inchangé dans son fonctionnement, à restyler ; la carte de correction en attente garde « Accepter » / « Refuser » pour l'auteur).
- **Score cumulé** : toujours pas affiché, il viendra avec l'écran Historique (écran 12).
- **Côté serveur** : `get_revealed_question` renvoie les participants sans identifiant ; il faudra y ajouter `personId` (ou un indicateur « c'est moi ») pour isoler ma réponse et afficher les ronds avec la bonne couleur.

**Version actuelle (avant la refonte)** :

Affiche :
- la question et la bonne réponse
- l'auteur du fait, son anecdote ou contexte, et ses pièces jointes le cas échéant (hors MVP)
- qui a eu juste, qui a eu faux, qui n'a pas répondu
- la réponse donnée par chaque joueur, y compris les fausses (souvent drôles, elles lancent la discussion)
- les scores de la session et le score cumulé (« X bonnes / Y posées »)

Actions :
- Question suivante de la session
- Retour à l'accueil

**Réactions et discussion (conçu le 2026-11-25, faites le 2026-11-30)** — maquettes `docs/maquettes/soleil/RevelationDiscussion.dc.html` (page de révélation avec `discussion=true`) et `AccueilDiscussion.dc.html`. Rappel de Sylvain : après la révélation, chacun doit pouvoir réagir et commenter (surprise qu'untel n'ait pas trouvé, complément à l'anecdote…). Ouvert à toute la famille, **sans limite de temps** (`concept.md`), **seulement après la révélation** (avant, on risquerait de dévoiler la réponse). La page de révélation sert aussi de détail d'une question depuis l'Historique : la discussion y est donc toujours accessible.
- **Réactions**, en bas de la carte « Question posée par » (sous l'anecdote) : **6 emojis fixes** sur une ligne — 😮 surpris, 😂 drôle, ❤️ émouvant, 👏 bravo, 🤔 j'en doute, 👍 j'ai aimé / d'accord (le 👍 remplace 🥲 « nostalgie », trop proche d'« émouvant » : avis de Sylvain). Pastille avec le nombre ; la mienne en jaune bordée de brun ; un emoji que personne n'a mis : pastille en pointillés, sans nombre. Un toucher ajoute ou retire ma réaction (plusieurs emojis différents possibles, chacun une fois) ; **appui long** = les ronds de ceux qui ont réagi. Liste fixe plutôt que le clavier d'emojis : plus simple pour les grands-parents, plus joli.
- **Discussion « On en parle »**, après les résultats (avant « Tous les souvenirs de… ») : **un seul fil sur la question entière** (pas de réaction ni de fil par réponse de joueur — décision de Sylvain : les joueurs peuvent se répondre entre eux dans le fil) ; chaque message : rond, prénom, « il y a 2 h », texte dans une bulle (les miens en jaune, avec « Modifier » / « Supprimer ») ; étiquette **« auteur / auteure »** sur les messages de l'auteur du souvenir (c'est souvent lui qui complète l'anecdote) ; en bas, « Écrire un commentaire… » et un bouton d'envoi brun. **Texte seul** pour l'instant.
- **Photos** : pas dans les commentaires. Plus tard, elles seront ajoutées **directement au souvenir et à son anecdote** (`fact_attachments`), pas à la discussion (Sylvain, 2026-11-25).
- **Signaler du nouveau** (commentaires écrits depuis ma dernière lecture) : sur l'**accueil**, un cadre « Ça discute ! » (rond brun à bulle, pastille rouge avec le nombre), entre la carte du quiz et « Consulter les connaissances », seulement s'il y a du nouveau (précisé par Sylvain le 2026-11-25) : **sur une seule réponse** → « 3 nouveaux commentaires », le toucher ouvre cette question, à la discussion ; **sur plusieurs** → « 5 nouveaux commentaires sur 2 réponses » (« réponses » : les commentaires portent surtout sur la réponse), le toucher ouvre l'**Historique filtré sur les nouveaux commentaires** (maquettes `AccueilDiscussion.dc.html`, `AccueilDiscussionPlusieurs.dc.html`) ; dans l'**Historique**, sur chaque question, le nombre de commentaires (bulle) et une pastille rouge « 3 nouveaux ». Plus tard : notification par e-mail (avec les autres e-mails).
- La page de révélation prend aussi le **nouvel en-tête** (titre + emblème de la famille, voir « Règles communes »).

### Déclenchement

**Règles (décisions du 2026-11-10)** :
- **Les joueurs qui n'ont pas répondu ne bloquent jamais la révélation**, ni automatique ni manuelle : leurs réponses manquantes comptent faux.
- **Seules les réponses libres encore à valider bloquent la révélation** (type saisie libre, seul type où une réponse peut être « en attente de validation »). La question attend que l'auteur valide, ou qu'un joueur prenne la main 7 jours après la deadline (voir `concept.md`) : celui qui prend la main veut faire avancer le jeu, on part du principe qu'il validera ou refusera les réponses.
- **Toutes les validations faites avant la deadline** : révélation normale, à la deadline.
- **Toutes les validations faites après la deadline** : la question n'attendait plus que ça, elle est révélée immédiatement, dès la dernière validation (l'app ouvre directement la révélation).

**Révélation automatique** : `auto_reveal_expired_sessions()`, programmée par `pg_cron` toutes les heures (migration `20261109240000_automatic_triggering.sql`), clôture toute session dont la deadline est dépassée et qui n'a plus de réponse à valider. La révélation « à la deadline » a donc lieu au plus tard une heure après celle-ci. La migration programme la tâche dès qu'elle est appliquée : pour rester en manuel pendant les tests, la désactiver (voir « À faire sur l'ordinateur avec Supabase » dans `roadmap.md`).

**Révélation manuelle** : n'existe que pour la phase de test. Bouton « Déclencher la révélation » affiché à l'auteur sur l'écran « Ma question » (voir écran 6), utilisable à tout moment tant qu'il ne reste pas de réponse à valider, même si certains joueurs n'ont pas répondu (l'écran prévient que leurs réponses compteront faux).

**Implémentation** (migrations `20261110100000_reveal_waits_validation_and_answer_lock.sql` et `20261110110000_reveal_timing_rules.sql`) : les trois chemins (automatique, manuel, dernière validation après la deadline) passent par une même fonction de clôture, `close_quiz_session()`. `validate_pending_answers()` renvoie `true` quand la validation a déclenché la révélation. Le blocage des réponses après la deadline est décrit à l'écran 6.

**Simplifié pour l'implémentation initiale** (`src/app/reveal.tsx`) : une seule question par session (voir `concept.md`), donc pas de « question suivante ». Pas de score cumulé inter-sessions (demande d'agréger plusieurs sessions passées, pas construit). Pas de réactions/commentaires (hors MVP).

**Sécurité** : la bonne réponse (`quiz_questions.answer_value_snapshot`) n'est plus jamais envoyée au client avant la révélation — jusqu'ici, `respond.tsx` la recevait dans la réponse de l'API pour comparer côté client, visible par n'importe qui ouvrant les outils réseau du navigateur avant même d'avoir répondu. Le calcul juste/faux se fait maintenant entièrement côté serveur via la fonction `submit_answer` (voir `supabase/migrations/20261109190000_reveal_and_secure_answers.sql`), qui remplace l'écriture directe du joueur sur `question_recipients` (la policy correspondante a été retirée : elle aurait permis à un joueur de s'auto-attribuer « juste » sans vraiment répondre correctement). La révélation elle-même passe par `reveal_current_question` (auteur uniquement, vérifie que tout le monde a répondu, bascule `quiz_sessions.status` à `closed`) et `get_revealed_question` (lisible par toute la famille une fois la session fermée).

### Corrections

Affichée sur l'écran de révélation, qui sert aussi de vue détaillée d'une question depuis les archives (écran 9) : on peut donc proposer une correction juste après la révélation comme plus tard depuis les archives. N'importe quel membre de la famille **sauf l'auteur du fait** peut proposer une correction (nouvelle valeur + commentaire facultatif, même champ guidé que la réponse). L'auteur accepte ou refuse :
- **Acceptée** : la valeur canonique du fait change, l'ancienne reste visible dans l'historique (« Corrigé le [date] : ancienne → nouvelle »), et les scores de **toutes les sessions passées** ayant utilisé ce fait sont recalculés (un même fait peut être repioché plus tard, voir « Pioche et création de session ») : les joueurs ayant répondu l'ancienne valeur passent en « annulée » (ne compte ni pour ni contre), ceux ayant répondu la nouvelle passent en « juste », les autres ne changent pas.
- **Refusée** : les deux versions restent visibles comme une note sur le fait, sans trancher qui a raison.

Implémenté via `propose_correction`/`validate_correction` (`security definer`, voir `supabase/migrations/20261109220000_corrections.sql`). Une seule correction à la fois peut être en attente par fait.

**Simplifié pour l'implémentation initiale** : pas de « sans réponse » automatique (la règle du concept prévoit que l'absence de réponse de l'auteur transforme aussi la proposition en note, mais ça suppose des relances/notifications, pas encore construites) — seule une décision explicite de l'auteur (accepter/refuser) fait sortir une correction de l'état « en attente ».


## 9. Archives (fusionnées dans l'arbre, décision du 2026-11-10)

L'écran « Archives » disparaît en tant que tel. Ses deux usages sont repris ailleurs :
- **les connaissances accumulées sur une personne** : arbre en mode consultation (écran 10) → récapitulatif de la personne (écran 11) ;
- **les questions déjà posées** : Historique (écran 12).

Règle conservée : les mêmes informations pour tout le monde. Les faits pas encore posés n'apparaissent nulle part, y compris pour leur auteur (ils ne sont visibles que dans « Mes faits »).

**Ancien écran Archives** (`src/app/archive.tsx`, choix de la personne centrale puis liste des questions révélées la concernant) : **supprimé le 2026-11-30**, remplacé entièrement par les écrans 10 à 12 — le détail d'une question (et les propositions de correction) s'ouvre désormais depuis une phrase du récapitulatif (écran 11) ou depuis l'Historique (écran 12), toujours via `src/app/reveal.tsx`.

**Repris dans les écrans 11 et 12** (anciennes pistes d'enrichissement des archives) : regroupement par catégorie, auteur et anecdote de chaque fait, taux de bonnes réponses, recherche par mot-clé, frise chronologique de la vie d'une personne.


## 10. Arbre familial

But : **porte d'entrée vers les connaissances** de la famille (bouton « Consulter les connaissances » de l'accueil), et gestion des membres et des relations.

### Deux modes

- **Consultation** (mode d'arrivée) : l'arbre généalogique, épuré. Sur chaque personne, un petit compteur : « 5 souvenirs », plus « 2 à découvrir » pour ses faits pas encore posés (le nombre ne dévoile rien et donne envie de jouer). Toucher une personne → son récapitulatif (écran 11).
- **Modification** (bouton « Modifier » dans l'écran) : ajouter des membres, créer des relations (formulaire existant + nouveaux types ci-dessous). La modification reste dans l'écran de l'arbre, pas dans le menu de la famille.
- **En-tête** (décidé le 2026-11-24) : l'emblème de la famille se place **à droite du bouton « Modifier »** (voir Règles communes).

### Existant (`src/app/family-tree.tsx`)

- Une carte par personne centrale avec son conjoint, ses parents, ses frères et sœurs et ses enfants, puis la liste des autres membres.
- Un formulaire pour lier deux personnes (« conjoint » ou « parent »), avec création à la volée d'une personne manquante.
- Lecture et ajout seulement : pas de suppression ni de modification d'une relation ou d'une personne.

### Quelle partie de la famille est affichée (décision du 2026-11-10)

La famille de l'appli, ce sont **les descendants d'un ancêtre commun, avec leurs conjoints**. Les conjoints (« pièces rapportées ») n'ont pas d'ascendance dans cette famille : ils l'auront dans leur propre famille.
- **Un couple n'a qu'un seul couple de parents** renseigné. Pas de « + Ajouter ses parents » sur un conjoint.
- **L'arbre affiché** est celui de l'ancêtre commun : on part de la première personne centrale, on remonte de parent en parent jusqu'au plus haut, puis on affiche toute sa descendance avec les conjoints (oncles, tantes, cousins compris). Si l'ancêtre le plus haut a des adelphes liés directement (`sibling_of`, sans parents connus), ils sont sur sa ligne, avec leurs descendants.
- **Tout le reste n'est pas affiché** : personnes sans aucune relation, petits groupes reliés entre eux mais pas à l'arbre principal, personnes centrales sans lien avec la première. Un **bouton avec alerte** (« 3 personnes sans relation ») les signale ; en mode Modifier, un encart les liste avec un bouton « Relier ».
- Cas limite : si les parents des deux conjoints sont quand même renseignés, l'arbre suit ceux du conjoint qui descend de l'ancêtre commun.
- Un seul conjoint par personne pour l'instant (pas de remariage). Rien de particulier pour les personnes décédées pour l'instant.

### Affichage et navigation (décision du 2026-11-10)

**Maquette** : « Quizamily – Arbre familial », lien et charte dans `design.md`, source dans `docs/maquettes/arbre/` (famille fictive sur 4 générations, 5 écrans : ouverture, déplacements, mode Modifier).

- **3 lignes visibles** : la génération centrée au milieu de l'écran (cartes en taille normale, sur une bande blanche), la génération précédente au-dessus et la suivante en dessous (cartes plus petites).
- **Glisser vers le haut ou le bas** change de génération, avec des **crans** : l'écran s'arrête sur une génération bien centrée en hauteur. Des points sur le bord droit indiquent la génération affichée.
- **Glisser à gauche ou à droite** parcourt la génération centrée, avec des crans **personne par personne** : à chaque cran, une personne est au centre de l'écran.
- **La ligne du dessus suit** : les parents de la personne centrée sont centrés au-dessus. Tant qu'on passe d'un adelphe à l'autre, elle ne bouge pas ; en passant à une autre fratrie, elle glisse jusqu'à centrer les nouveaux parents.
- **La ligne du dessous suit** : les enfants de la personne (du couple) centrée sont centrés en dessous.
- **Le conjoint** est juste à côté de la personne. Centrer l'un ou l'autre centre les mêmes parents (ceux du couple).
- **Placement** : tout l'arbre est calculé d'un bloc, chaque couple centré au-dessus de ses enfants, chaque descendance occupant sa propre largeur, même écartement sur toutes les lignes. Conséquence : une génération nombreuse élargit l'arbre et laisse des espaces entre les familles des autres lignes.
- **Traits de filiation** pour **toutes** les familles entre deux lignes visibles, toujours **à angle droit** (descente depuis le couple, barre horizontale, descente vers chaque enfant), **jamais obliques**. Ils sont persistants : tracés même s'ils sortent en partie de l'écran.
- **Amorces** : un petit trait vertical au-dessus de chaque personne ou couple de la ligne du haut qui a des parents, et sous chaque personne ou couple de la ligne du bas qui a des enfants, pour montrer que l'arbre continue.
- **Sur chaque personne** : initiale dans un rond de couleur, prénom, nombre de souvenirs ; sur la ligne centrale, en plus, « N à découvrir » (faits pas encore posés). La personne centrée a un contour bleu ; une personne centrale a une petite étoile bleue.
- **Ouverture** : centrée sur la première personne centrale, puis sur la dernière personne consultée (mémorisée sur l'appareil, par famille ; en changeant d'appareil, on revient sur la première personne centrale).
- **Mode Modifier** : titre « Modifier l'arbre », bouton « Terminé » ; un crayon sur chaque personne (toucher = la modifier) ; boutons en pointillés « + Frère ou sœur » (au bout de la fratrie centrée) et « + Enfant » (au bout des enfants du couple centré) ; encart des personnes à placer en bas.

**À tester en conditions réelles** : une génération de 8 ou 9 enfants, chacun avec un conjoint et plusieurs enfants (largeur de l'arbre, longueur des traits, confort du défilement).

### À faire

**Calcul du placement : fait le 2026-11-10** dans `src/lib/family-tree-layout.ts`, module pur (sans React, Expo ni Supabase), testé par `src/lib/family-tree-layout.test.ts` (`npm run test:layout`, 19 tests : famille d'exemple, personnes non reliées, ascendance d'un conjoint ignorée, adelphes `sibling_of`, relations incohérentes, grande fratrie de 9 enfants avec conjoints et 27 petits-enfants, 200 familles aléatoires, navigation, traits). Il fournit :
- `buildFamilyTree(personnes, relations, personneDeDépart)` : générations, couples, ancêtre commun, personnes non reliées ;
- `layoutFamilyTree(arbre)` : position horizontale de chaque personne et de chaque couple ;
- `rowOffsetsFor(placement, personneCentrée, milieuDeLÉcran)` : décalage de chaque ligne (crans) ;
- `moveFocus(placement, personne, "left" | "right" | "up" | "down")` : personne centrée après un cran ;
- `connectorSegments(placement, lignes, décalages)` : traits de couple, de filiation et amorces, à angle droit.

**Écran réécrit le 2026-11-10** (`src/app/family-tree.tsx`), avec ce module, et type de relation `sibling_of` ajouté en base (migration `20261110120000_sibling_relation.sql`). **Pas encore testé à l'écran** (voir la liste « À faire sur l'ordinateur avec Supabase » dans `roadmap.md`).

Ce qui est fait :
- 3 lignes, bande blanche sous la génération centrée, points de génération à droite, « Haut de l'arbre » en génération 0 ;
- glissement horizontal (crans personne par personne ; un glissement long fait plusieurs crans) et vertical (crans par génération), avec une animation qui repart de la position sous le doigt ;
- traits de couple, de filiation pour toutes les familles visibles et amorces, calculés par le module ;
- compteurs « N souvenirs » (faits révélés) et « N à découvrir » (faits pas encore posés) ;
- dernière personne consultée mémorisée sur l'appareil, par famille ;
- alerte « N personnes sans relation » (ouvre le mode Modifier) ;
- **touche une personne (2026-11-11)** : pas de navigation — l'arbre est poussé sur la gauche (~20 % de l'écran, le reste redevient plein écran en touchant « Modifier » ou en fermant le panneau) et un panneau apparaît à droite avec son récapitulatif (écran 11, voir plus bas), chargé via `get_archive_summary` (`src/lib/recap.ts` pour l'assemblage) ;
  - **À revoir (2026-11-18)** : les ~20 % ont été choisis au hasard ; sur un téléphone (390 px), l'arbre ne ferait plus qu'environ 80 px de large, moins d'une carte. Prévoir une autre présentation sur petit écran (voir « Points à décider » dans `roadmap.md`).
- mode Modifier : toucher une personne la sélectionne (ferme le panneau de consultation s'il était ouvert) ; boutons « + Conjoint·e » (si elle n'en a pas), « + Enfant » (enfant du couple), « + Frère ou sœur » (rattaché aux parents s'ils sont connus, sinon lien `sibling_of` ; pas proposé pour un conjoint), « Relier à une personne… » (conjoint·e / parent / enfant / frère ou sœur de, personnes sans relation en tête) ; encart des personnes à placer.

Écarts avec la maquette, à reprendre si besoin :
- les boutons d'ajout sont dans un panneau sous l'arbre, pas en cartes pointillées dans l'arbre ;
- pendant un glissement horizontal, seule la ligne centrale glisse de façon continue ; les lignes du dessus et du dessous se recalent d'un coup ;
- polices système : Fredoka et Nunito sont dans le projet depuis l'accueil (2026-11-11), mais l'écran de l'arbre ne les utilise pas encore ; icônes en caractères (★, ✎, ⚠, ‹) en attendant de vraies icônes ;
- le bandeau famille (nom, inviter, menu) existe sur l'accueil (2026-11-11) mais pas encore sur l'écran de l'arbre.

La condition « a des frères ou sœurs » du catalogue (écran 5) tient compte des liens `sibling_of` (`src/app/add-fact.tsx`).

**Plus de types de relation à la création** :
- ajouter « enfant » aux choix actuels (« conjoint », « parent »). Le résultat est le même que « parent » dans l'autre sens (`parent_of` avec les deux personnes inversées), mais c'est plus naturel selon la personne depuis laquelle on part ;
- ajouter « frère / sœur » (adelphe), pour lier directement deux personnes dont on ne connaît pas les parents (ex : les frères et sœurs d'une grand-mère). Demande un nouveau type de relation `sibling_of`, symétrique comme `spouse_of`. Dans l'arbre, les adelphes d'une personne sont alors ceux liés directement, plus ceux qui partagent un parent enregistré. La condition « a des frères ou sœurs » du catalogue (écran 5) doit tenir compte des deux cas.


## 11. Récapitulatif d'une personne

But : lire ce que la famille sait d'une personne, sous une forme agréable, et non comme une liste de faits l'un après l'autre.

**Fait le 2026-11-11.** Accès : depuis l'arbre en mode consultation (écran 10), en touchant une personne — panneau latéral, sans changer d'écran (voir écran 10).

**Nouveau comportement décidé et codé le 2026-11-20** (maquette « Coucher de soleil », voir `design.md` ; code dans `src/app/family-tree.tsx`, paramètres d'URL `?person=<id>&recap=1`) — remplace le panneau latéral, en particulier sur petit écran :
- le récapitulatif s'ouvre en **panneau qui monte du bas de l'écran** ; en même temps, la ligne de la personne touchée **remonte d'un cran** (à la place de la génération du dessus, qui sort de l'écran) pour laisser presque les deux tiers de l'écran au texte. C'est un simple décalage d'affichage, pas un défilement : à la fermeture, tout **redescend d'un cran** et on retrouve la disposition de départ ;
- les **traits de filiation restent dessinés** : ceux qui partent de la ligne remontée vers les enfants descendent et passent sous le panneau ; une amorce au-dessus de la ligne montre que l'arbre continue vers les parents ;
- panneau ouvert, **glisser la ligne à gauche ou à droite** change de personne et **met à jour le panneau** (feuilleter une fratrie, un couple) ;
- panneau ouvert, **pas de glissement vers le haut ou le bas** (pas de changement de génération) : on ferme d'abord le panneau, avec la croix ou en touchant en dehors du panneau, puis on navigue ;
- panneau ouvert, **toucher une autre personne visible de la même génération ouvre directement son récapitulatif** (pas besoin de fermer le panneau d'abord) ; **corrigé le 2026-11-23** (signalé par l'utilisateur) : un calque invisible plein écran, posé pour fermer le panneau au toucher d'une zone vide, était par-dessus les cartes de personnes et interceptait aussi leurs touches — cliquer sur une autre personne fermait donc juste le panneau au lieu d'ouvrir le sien. Le calque reste maintenant sous les cartes dans l'ordre d'empilement (`pointerEvents="none"`/`"box-none"` sur les éléments décoratifs ou conteneurs au-dessus, pour que les touches sur une zone vide les traversent) ;
- le texte du panneau **défile** quand la personne a beaucoup de souvenirs ;
- ouvert directement depuis un profil de l'accueil (écran 4), l'arbre arrive centré sur la personne, panneau déjà ouvert.

Affiche :
- en tête : le nom de la personne, bouton pour fermer le panneau ;
- une **mini-biographie rédigée**, regroupée par catégorie du catalogue (naissance et enfance, jeunesse, couple et installation, culture et premières fois, retraite, voyages et loisirs), dans l'ordre du catalogue (`sort_order`, pas la date de révélation). Exemple : « Juliette est née le 12/04/1950. Elle a eu chat comme animal de compagnie pendant son enfance. » ;
- uniquement les faits **déjà révélés** (mêmes informations pour tout le monde) ;
- s'il reste des faits pas encore posés : « N souvenir(s) à découvrir dans les prochains quiz ».

Rédaction sans IA : chaque template du catalogue a une **phrase de récapitulatif** (champ `recap` dans `question-templates.toml`, ex : « {Sujet} est {né|née} le {réponse}. »), et `src/lib/recap.ts` assemble les phrases par catégorie. Accord au féminin géré pour `recap` (`{forme_homme|forme_femme}`, `{Sujet}`/`{sujet}` → « Il »/« il » ou « Elle »/« elle ») ; **simplification actée le 2026-11-11** par rapport à la convention `<sujet>` d'origine : le pronom en tête de la toute première phrase de la bio est remplacé par le prénom (ex : « Juliette est née... » puis « Elle a... » pour la suite), plutôt que de répéter le prénom partout. Les textes de question (`text`) restent au masculin (chantier séparé, voir `question-templates.toml`).

**Questions accordées aussi (2026-11-18)** : les textes de question (`template_text`) utilisent la même notation `{forme_homme|forme_femme}` ; la règle est partagée dans `src/lib/gender.ts` (questions et récapitulatif côté app) et `apply_gender_tokens()` côté base (textes assemblés par `get_revealed_question` et `get_archive_summary`). Masculin si le genre est inconnu.

Actions :
- **Fait le 2026-11-30** : toucher une phrase → le détail de la question (même contenu que la révélation, écran 8) : réponses de chacun, auteur, anecdote, et proposition de correction. Chaque phrase du panneau est un segment touchable à part (soulignement pointillé), gardé séparé côté données (`src/lib/recap.ts`, `RecapSentence`) plutôt que fusionné en un seul texte par catégorie ; ouvre `/reveal?questionId=...`. L'ancien écran Archives (`src/app/archive.tsx`), qui était le seul accès à ce détail, est supprimé.

Pistes pour plus tard : frise chronologique construite à partir des faits de type date et année ; photos et enregistrements (pièces jointes).


## 12. Historique

**Redéfini le 2026-11-25** (décision de Sylvain) : **simplement la liste de toutes les questions passées**. Le podium, les titres, etc. sont dans le **Bilan du mois** (écran 12 bis, ci-dessous). Maquettes : `docs/maquettes/soleil/Historique.dc.html` (paramètre `filtre`) et `HistoriqueFiltre.dc.html`.

- Questions **regroupées par mois** (« Novembre 2026 », « Octobre 2026 »…), de la plus récente à la plus ancienne, **tous les mois** depuis le début de la famille.
- Chaque carte (même contenu que dans le bilan) : date de révélation, question, bonne réponse (pastille jaune), qui a trouvé (ronds si 3 ou moins, sinon le nombre ; « La question piège ! » si personne), nombre de commentaires et pastille rouge « N nouveaux ». Toucher une carte → la révélation de la question (détail, réactions, discussion, correction).
- **Un seul filtre** pour l'instant : la pastille **« Nouveaux commentaires (N) »** en haut ; active (brune, avec ✕), elle ne garde que les questions qui ont des commentaires non lus, avec « 5 nouveaux commentaires sur 2 réponses » et « Voir toutes les questions » en bas. Elle est activée d'office quand on arrive depuis « Ça discute ! » (accueil) avec du nouveau sur plusieurs réponses.
- Remplace l'ancien écran Archives (`src/app/archive.tsx`).

## 12 bis. Bilan du mois

**Séparé de l'Historique le 2026-11-25** (décision de Sylvain) : ce qui suit était d'abord l'écran « Historique » ; c'est maintenant le **« Bilan du mois »**, ouvert par un bouton pleine largeur sur l'accueil, juste sous « Ajouter un souvenir » (écran 4). L'Historique (écran 12, ci-dessus) liste simplement toutes les questions passées.

But : revoir le mois et les scores, avec **un petit côté compétition pour donner envie de trouver les bonnes réponses, mais qui reste familial** : chacun peut briller dans quelque chose, on se compare surtout à soi-même, la famille gagne ensemble, et **on ne montre jamais une liste du premier au dernier** (décisions de Sylvain le 2026-11-24).

**Maquette (2026-11-24, faite le 2026-11-30)** : `docs/maquettes/soleil/BilanMois.dc.html` (paramètre `moment` = `milieu` | `debut` | `choix`), `BilanMoisDebut.dc.html`, `BilanMoisChoix.dc.html`. Du haut vers le bas :

0. **Choix du mois** (ajouté le 2026-11-25) : sous l'en-tête, un sélecteur « ‹ Novembre 2026 ⌄ › » (flèches = mois précédent / suivant, la suivante grisée sur le mois en cours) ; toucher le nom du mois ouvre un panneau **« Choisir un mois »** : les mois depuis le début de la famille, par année, en grille de 3, chacun avec le rond de son champion (le mois en cours en jaune, « en cours ») ; les lignes du palmarès ouvrent aussi le mois correspondant. Un mois passé affiche son bilan figé (archive).

1. **Podium du mois** (carte jaune soleil) : **mois calendaire** (choisi plutôt que « 5 dernières semaines glissantes » : plus simple à comprendre, crée un rendez-vous de fin de mois et un palmarès ; les semaines glissantes faisaient perdre sa place sans rien faire). **Seulement les bonnes réponses** ; **3 marches seulement** (pas de 4ᵉ, 5ᵉ…) ; **égalité = marche partagée** (« Sylvain et Lucien, 3 bonnes réponses ») ; couronne sur le 1ᵉʳ ; titre qui félicite (« Odette mène la danse », « Bravo Odette ! »).
   - **Encadré « Les auteurs de <mois> »**, sous le podium : les auteurs des questions du mois n'ont pas répondu à leur propre question et ont donc moins de chances d'être sur le podium ; on les remercie à part (idée de Sylvain). **1 ou 2 auteurs** : message personnel avec leurs ronds (« Merci Hélène et Bernard ! Ils ont mis en jeu les 4 souvenirs du mois. ») ; **3 ou plus** : leurs ronds et « N auteurs ont fait jouer la famille ce mois-ci ». Pas de point compensatoire dans le podium (proposé, refusé : compter sa propre question comme une bonne réponse « n'a pas de sens »).
   - **Début de mois** : tant que moins de 2 questions du mois sont révélées, on montre **les champions du mois précédent**, avec un bandeau « Décembre commence : 1 question révélée. Le podium de décembre s'affichera dès la 2ᵉ. »
2. **Titres du mois** (3 tuiles) : pour que presque tout le monde ait le sien, même sans être le meilleur aux réponses :
   - **Coup de maître** : seul à avoir trouvé une question (« Seul à trouver le métier de Papi Jean ») ;
   - **Plume d'or** : le plus de souvenirs ajoutés dans le mois ;
   - **Toujours présent** : a répondu à toutes les questions du mois (plusieurs personnes possibles).
   - Écartés : « Fin limier » (le plus de bonnes réponses : fait doublon avec le podium) et « Spécialiste de <personne> » (pas convaincant, avis de Sylvain).
   - Les souvenirs ajoutés et la participation **ne comptent pas dans le podium** (il resterait flou : « pourquoi il est 1ᵉʳ avec moins de bonnes réponses ? ») : ils sont récompensés par les titres.
3. **« Toi, ce mois-ci »** : progression personnelle, toujours formulée positivement (« Beau mois : déjà mieux qu'en octobre ! ») : bonnes réponses du mois (« 3/4 »), meilleure série de bonnes réponses d'affilée, souvenirs ajoutés ; total depuis le début, sans classement.
4. **« Toute la famille »** (carte prune) : la jauge commune, « Ensemble, 12 bonnes réponses sur 18 ce mois-ci » (67 %), et « Depuis le début, 31 souvenirs révélés ». Le contrepoids collectif à la compétition.
5. **Les questions du mois** (gardées dans le bilan, décision du 2026-11-25), de la plus récente à la plus ancienne : date de révélation, question, bonne réponse (pastille jaune), qui a trouvé, et le **nombre de commentaires** (bulle) avec une pastille rouge « N nouveaux » s'il y en a depuis ma dernière lecture (**pas l'auteur dans la liste** : « Souvenir de <auteur> » laissait croire que le souvenir parlait de cette personne — retiré à la demande de Sylvain ; l'auteur se voit dans le détail, « Question posée par <auteur> » comme sur la révélation) — **les ronds de ceux qui ont trouvé s'ils sont 3 ou moins** (« Seul à trouver ! » s'il n'y en a qu'un), **sinon le nombre** (« 4 sur 5 ont trouvé ») ; une question que personne n'a trouvée a l'étiquette **« La question piège ! »** (ton amusé, pas un échec). La révélation montre déjà qui a eu juste ou faux, ce n'est donc pas un problème de montrer les ronds. Toucher une question → son détail (réponses de chacun, anecdote, proposer une correction : remplace l'ancien écran Archives). Tout en bas de l'écran (après le palmarès), un bouton **« Revenir en haut »** (le choix du mois étant déjà en haut, un bouton « Choisir un autre mois » en bas faisait doublon — Sylvain, 2026-11-25).
6. **Les champions des mois passés** (palmarès) : mois, rond(s) et prénom(s) du 1ᵉʳ (égalités comprises), nombre de bonnes réponses.

**Données** : tout se calcule avec les tables existantes (`question_recipients.result`, `quiz_questions`, `quiz_sessions`, `facts`), plus une colonne `quiz_sessions.revealed_at` à ajouter ; les mois terminés sont **figés le 1er du mois** dans deux tables d'archive (`monthly_person_stats`, `monthly_family_stats`) — détail et règles de calcul dans `data-model.md`.

**À construire côté serveur** : rien n'agrège encore les résultats sur plusieurs questions. Il faut, par famille et par mois : bonnes réponses par joueur (podium, palmarès, « Toi »), questions trouvées par un seul joueur (Coup de maître), souvenirs ajoutés par joueur (Plume d'or), réponses données par joueur (Toujours présent), total de la famille (jauge), et la meilleure série par joueur. Une fonction serveur par écran (ou une vue) plutôt que des calculs dans l'appli ; le mois se calcule sur la **date de révélation** des questions (fuseau Europe/Paris).

## 13. Mon compte : quitter l'appli et effacer ses données (maquetté le 2026-12-01)

Règles : `rgpd.md`, point 3 bis (deux niveaux), et « Arrivée des membres » ci-dessus (délégation obligatoire de l'admin, pas de suppression de la famille sur un coup de tête). Maquettes : `Compte.dc.html` (paramètre `vue`) et ses écrans `MonCompte`, `SupprimerAvant`, `SupprimerResume`, `EffacerTout`, `SupprimerConfirmer`, `CompteSupprime`, `QuitterFamille`, `SuppressionPrevue`.

- **Accès** : « Mon compte » dans le **menu de la famille** (au-dessus de « Se déconnecter ») et dans le **menu du choix de famille** (remplace « Mon profil (bientôt) »). Le compte est commun à toutes les familles.
- **Page « Mon compte »** (`MonCompte`) :
  - carte d'identité : rond, prénom, adresse e-mail ;
  - **Mes familles** : une ligne par famille (emblème, nom, « Admin · 5 membres » ou « Admin · tu es le seul à avoir un compte »), avec un bouton **« Quitter »** (**validé le 2026-12-01** : quitter une seule famille sans supprimer le compte ; mêmes effets que « Retirer » pour cette famille ; l'admin doit d'abord déléguer, ou la famille est supprimée s'il en est le seul compte) ;
  - **Mes souvenirs** : « Télécharger mes souvenirs » (ceux qu'on a écrits et ceux qui parlent de soi, dans un fichier ; **données brutes**, décidé le 2026-12-01 — par exemple du JSON ou du CSV, à préciser au codage) — droit d'accès et de portabilité ;
  - « Se déconnecter » ;
  - en bas, **« Quitter Quizamily »** : « Supprimer mon compte » (« Tu quittes l'appli. Les souvenirs restent à la famille. ») et « Effacer toutes mes données » (« Aussi les souvenirs qui parlent de toi et ta fiche dans l'arbre. »), en rouge.
- **Parcours de suppression**, en 3 étapes (pastille « 1 / 3 » dans l'en-tête), le même pour les deux niveaux :
  1. **« Avant de partir »** (`SupprimerAvant`), seulement si le compte est admin d'au moins une famille. Une carte par famille :
     - d'autres membres ont un compte → « À faire » et le bouton **« Déléguer l'administration »** (le volet de délégation des Réglages) ; une fois fait, la carte passe à « Odette est maintenant l'admin » ;
     - il est le seul compte → « Sera supprimée » (« La famille disparaîtra avec toi : l'arbre, les 18 souvenirs et les réponses. ») et **« Télécharger ses souvenirs »** ;
     - « Continuer » reste grisé tant qu'une délégation manque (« Délègue d'abord l'administration de la famille Dupont. »).
  2. **« Ce qui va se passer »** :
     - **« Supprimer mon compte »** (`SupprimerResume`) : carte **« Effacé »** (compte et adresse e-mail ; réponses et rattrapages ; commentaires et réactions) et carte **« Gardé pour la famille »** (les souvenirs sur toi ; ta fiche dans l'arbre, comme pour quelqu'un qui n'a pas l'appli ; les souvenirs que tu as écrits, signés « Ancien membre » ; les bilans passés, avec « Ancien membre ») ; puis l'interrupteur **« Effacer aussi les 12 souvenirs que j'ai écrits »** (« Dans une petite famille, on peut deviner qui les a écrits. », désactivé par défaut) ; puis le lien « Tu veux aussi effacer les souvenirs sur toi ? Effacer toutes mes données ».
     - **« Effacer toutes mes données »** (`EffacerTout`) : les souvenirs sur soi et la fiche dans l'arbre (avec ses liens de parenté) passent dans « Effacé » ; même interrupteur ; avertissement « Tes proches perdront les 34 souvenirs qui parlent de toi. Pense à les prévenir, ou télécharge-les d'abord. ».
     - « Continuer » ou « Annuler, je reste ».
  3. **Confirmation** (`SupprimerConfirmer`) : « Supprimer ton compte ? Tu disparais tout de suite de l'appli. Tu as 7 jours pour changer d'avis : reconnecte-toi avant le 8 décembre et tout revient comme avant. Ensuite, c'est définitif. », le résumé par famille (« Odette est maintenant l'admin. Tu pars, les souvenirs restent. » / « Supprimée avec ton compte. »), la case **« J'ai compris : après le 8 décembre, c'est définitif »** (le bouton rouge « Supprimer mon compte » ne s'active qu'une fois cochée), « Annuler, je reste ».
- **Après** (`CompteSupprime`) : « Au revoir, Sylvain. Ton compte est supprimé. Merci pour tous les souvenirs partagés : ils restent dans la famille Dupont. » et l'encadré « Tu as changé d'avis ? Reconnecte-toi avant le 8 décembre pour tout récupérer. », bouton « Fermer » → écran de connexion.
- **Quitter une seule famille** (`QuitterFamille`, validé le 2026-12-01) : « Quitter » sur la page Mon compte ouvre le même parcours, limité à cette famille (étape 1 « Avant de partir » si on en est l'admin, puis l'étape « Que deviennent tes données ? », pastille « 2 / 2 »). Deux choix : **« Quitter la famille »** (réponses, commentaires et réactions effacés ; souvenirs sur soi et fiche gardés) ou **« Quitter et effacer mes données de cette famille »** (aussi les souvenirs sur soi et la fiche avec ses liens de parenté ; « Tes proches les perdront »). Même interrupteur pour les souvenirs écrits dans cette famille. Encadré : « Tu disparais tout de suite de la famille. Tu as 7 jours pour revenir : tout reviendra comme avant. Tes autres familles ne changent pas. » Bouton rouge « Quitter la famille Dupont ». Pendant les 7 jours, la famille quittée apparaît sur la page Mon compte et sur le choix de famille avec « Revenir dans la famille (jusqu'au 8 décembre) » (pas maquetté).
- **Délai de 7 jours avant l'effacement définitif** (décidé le 2026-12-01, analyse dans `rgpd.md`, point 3 ter), pour « Supprimer mon compte », « Effacer toutes mes données » et « Quitter » une famille :
  - **dès la confirmation, l'appli montre la famille comme après l'effacement** : réponses, commentaires et réactions disparaissent ; souvenirs écrits signés « Ancien membre » (ou disparus si l'option est cochée) ; fiche redevenue « sans compte » (ou disparue au niveau 2, avec les souvenirs sur soi) ; nom remplacé par « Ancien membre » dans les bilans ;
  - **les données sont gardées 7 jours à l'abri**, sans être affichées ni utilisées. **Proposition technique** : une « corbeille » côté serveur — au clic, les lignes concernées sont déplacées dans des tables que l'appli ne peut pas lire (avec ce qu'il faut pour défaire l'anonymisation « Ancien membre ») ; la restauration les remet à leur place ; une tâche planifiée vide la corbeille au bout de 7 jours. Ça évite d'ajouter un filtre « compte en suppression » à chaque requête ;
  - **si la personne se reconnecte** (`SuppressionPrevue`) : « Ton compte sera supprimé le 8 décembre. Tu as demandé à le supprimer le 1er décembre. Pour l'instant, rien n'est perdu… », boutons **« Restaurer mon compte »** et « Se déconnecter, je confirme mon départ » ;
  - **ce qui ne revient pas à la restauration** : le rôle d'admin (déjà délégué) ; les bilans figés pendant l'absence (calculés sans la personne) ; les révélations passées pendant l'absence (sa réponse réapparaît dans l'Historique, mais le résultat affiché à la famille ne change pas) ;
  - **sa fiche ne peut pas être réclamée pendant les 7 jours** : elle apparaît « sans compte », mais pas dans la liste « Es-tu l'une de ces personnes ? » d'une invitation ;
  - **pas d'annonce de départ** : il reste discret ; l'admin le voit seulement dans la liste des membres ;
  - la famille supprimée avec l'admin seul compte suit le même délai (cachée 7 jours, restaurée s'il revient).
- **Code** : la logique d'effacement est celle du retrait d'un membre (étape 6 undecies, fonction réutilisable) ; il faut en plus supprimer le compte `auth.users` (fonction serveur avec la clé `service_role`, jamais dans l'appli), ce qui demande d'abord les règles de suppression des clés étrangères vers `auth.users`. Google exige aussi une **page web** pour demander la suppression sans l'appli (`deploiement-test.md`).

## 14. Confiance : messages rassurants, page « Confidentialité », signaler un souvenir (maquetté le 2026-12-01)

Étape 6 terdecies de la roadmap. Règles : `rgpd.md` (points 1 à 3) ; décisions de Sylvain du 2026-12-01.

### Messages de confiance (textes de Sylvain, à reprendre mot pour mot)

Une ligne discrète (13 px, cadenas ou « i » brun) ; « Confidentialité » est un lien vers la page ci-dessous.

| Écran (maquette) | Emplacement | Texte |
|---|---|---|
| Connexion (`ConnexionB`) | sous « On t'envoie un lien par e-mail, sans mot de passe. » | « Ton adresse sert seulement à te connecter. En savoir plus : Confidentialité » |
| Carton d'invitation (`RejoindreA`) | sous « Sans mot de passe. Le lien te ramènera ici. » | « Les souvenirs de la famille Dupont ne sont visibles que par ses membres. En savoir plus : Confidentialité » |
| Créer une famille, étape 1 (`CreerAFamille`, composant `FamilleEmbleme` avec `progression`) | encart sous le bouton « Suivant » | « Seuls les membres que tu invites voient les souvenirs. Toutes les données sont protégées et hébergées en France. En savoir plus : Confidentialité » — **vrai seulement après le passage du projet Supabase à Paris** (voir la roadmap, « Changer de région Supabase ») |
| Créer une famille, étape 3 (`CreerACentrales`) et arbre en mode Modifier (`ArbreModifier`, et le futur formulaire d'ajout de personne) | sous « + Ajouter une personne centrale » ; en bas du panneau du mode Modifier | « Tu dois avoir l'accord des personnes dont tu crées les fiches. » |
| Créer une famille, étape 5 (`CreerAFin`) | dans la carte « Invite les autres », sous l'explication | « Seuls ceux qui ont ce lien peuvent rejoindre la famille. Il expire au bout de 48 h. » |
| Ajouter un souvenir (`Fait`, visible dans `FaitApercu`) | sous le champ « Anecdote (facultatif) » | « Prends soin de ne pas écrire d'informations de santé ou trop intimes sans l'accord de la personne. » |

Au passage : la phrase de l'étape 1 « Seul le créateur de la famille pourra changer l'emblème ensuite » devient « Seul l'admin de la famille… » (le rôle d'admin peut changer de main).

### Page « Confidentialité » (`Confidentialite`)

Ouverte par les liens ci-dessus et depuis Mon compte. En-tête « Tes souvenirs restent dans la famille », puis 6 cartes : **Qui voit quoi** (seuls les membres de la famille ; les autres familles ne voient rien) ; **Ce qu'on ne fera jamais** (rien n'est revendu ni utilisé à d'autres fins que le jeu ; l'e-mail sert seulement à se connecter) ; **Où sont les données** (protégées et hébergées en France, à Paris, chez Supabase — **après la migration**) ; **Un souvenir qui gêne** (texte de Sylvain, voir « Signaler un souvenir » ci-dessous) ; **Ceux qui n'ont pas l'appli** (préviens Mamie ; elle ou un proche peut demander à voir, corriger, retirer) ; **Tes droits** (tout depuis Mon compte). Bouton « Mon compte », contact (**adresse à créer avec le domaine** ; `bonjour@quizamily.fr` est un exemple) et lien « Politique de confidentialité complète » (texte juridique **à écrire**, `rgpd.md`, point 4). **Ne promettre que ce qui est vrai** au moment de la mise en ligne.

### Signaler un souvenir (décidé le 2026-12-01)

**Règles** (Sylvain, 2026-12-01) :
- **Qui, quoi** : tout membre, sur n'importe quel souvenir, depuis le menu ⋯ de la carte du souvenir (révélation, détail du récapitulatif ; bouton ⋯ pas maquetté). **Un seul signalement par membre et par souvenir.**
- **Raisons** (facultatives, alignées sur la page Confidentialité) : « C'est trop intime », « C'est blessant ou offensant », « Autre ». Pas de « C'est faux » : une erreur se corrige avec les corrections, ce n'est pas un signalement.
- **Anonyme** : ni l'admin ni l'auteur ne savent qui a signalé. Le gestionnaire de l'appli le voit (back-office).
- **Dès le 1er signalement → alerte à l'admin** : carte sur l'accueil qui **reste tant qu'il n'a pas décidé**.
- **L'admin décide** : **« Retirer le souvenir »** (définitif, pas de corbeille) ou **« Garder le souvenir »** (signalement classé).
- **Si retiré** : l'**auteur est prévenu avec la raison**, sans savoir qui a signalé (carte « Ton souvenir sur Marie a été retiré — Raison du signalement : trop intime », qui disparaît une fois vue). **Proposé** : le ou les membres qui ont signalé sont aussi prévenus (« Le souvenir que tu as signalé a été retiré »).
- **Remontée à l'équipe Quizamily** (back-office) dans trois cas :
  1. **au moins 2 membres différents** ont signalé le même souvenir ;
  2. **l'admin a choisi « Garder »** et un membre qui l'avait signalé **fait appel** : il voit la carte « L'admin a gardé le souvenir que tu as signalé » avec **« Demander à l'équipe Quizamily »** ou « C'est bon » ; l'anonymat vis-à-vis de l'admin est préservé ;
  3. **aucune décision de l'admin au bout de 8 jours** (tâche planifiée).
- **Souvenir écrit par l'admin lui-même** : pas de règle spéciale (couverte par l'appel et le délai de 8 jours). Mais Sylvain demande que **tout auteur puisse supprimer son propre souvenir, même déjà révélé** : aujourd'hui « Mes faits » ne permet de supprimer qu'un fait **pas encore posé** (`src/app/my-facts.tsx`) — **à ajouter** (avec ses réponses, réactions et commentaires).
- **Ce que fait l'équipe** : lire le souvenir signalé et, si besoin, le retirer (depuis le tableau de bord Supabase pour l'instant ; e-mail au gestionnaire quand le domaine existera ; vrai back-office plus tard).

**Écrans** :
- **Volet** (`SignalerSouvenir`) : rappel du souvenir (question, réponse, anecdote), « Pourquoi ? (facultatif) » avec les 3 raisons, encart « C'est anonyme : personne ne saura que c'est toi. L'admin de la famille pourra retirer le souvenir ; s'il le garde, tu pourras demander à l'équipe Quizamily de regarder. », « Envoyer le signalement », « Annuler ».
- **Alerte à l'admin** (`AccueilSignalement`) : carte rouge pâle « Un souvenir a été signalé — Sur Marie · à toi de décider », admin seulement.
- **Décision de l'admin** (`SouvenirSignale`) : le souvenir en entier (auteur, date de révélation), « Signalé : c'est trop intime — Hier, par un membre de la famille (anonyme). Sans décision de ta part d'ici 8 jours, l'équipe Quizamily sera alertée. », puis « Retirer le souvenir » (« Il disparaît pour toute la famille. Lucien est prévenu, avec la raison. ») ou « Garder le souvenir » (« Le signalement est classé. Celui qui l'a fait pourra demander à l'équipe Quizamily de regarder. »).
- **Vue du signalant si l'admin garde** (`AccueilSignalementGarde`) et **vue de l'auteur si retiré** (`AccueilSouvenirRetire`) : cartes sur l'accueil (nouveaux paramètres `garde` et `retire` de `AccueilEmbleme`).
- **Texte de la page Confidentialité** (Sylvain) : « Tout membre peut signaler un souvenir qu'il juge blessant, offensant ou trop intime, de manière anonyme. L'admin de la famille peut alors décider de le retirer. Si un souvenir est signalé plusieurs fois, ou si l'admin le garde malgré tout, l'équipe Quizamily peut être alertée. »

## 15. Retours des testeurs, suivi d'utilisation et Admin (maquetté le 2026-12-02)

Spécification complète, indicateurs et règles de sécurité : **`docs/backoffice.md`**. Maquettes : `Avis` (`AvisFormulaire`, `AvisMerci`, `AvisQuestion`) et `Admin` (`AdminTableau`, `AdminRetours`, `AdminSignalements`, `AdminListes`, format ordinateur 1280 px).

- **« Donner mon avis »** dans le menu de la famille (au-dessus de « Mon compte », en brun avec une bulle) et dans le menu du choix de famille.
- **Question unique** « Comment trouves-tu Quizamily jusqu'ici ? » après la 2e révélation du compte, une seule fois.
- **Page Confidentialité** : **inchangée** — la carte « Mesurer pour améliorer » proposée a été refusée par Sylvain (2026-12-02).
- **Admin** : partie réservée de la version web, sur ordinateur (tableau de bord, retours, signalements, listes à valider).

## 16. Petits éléments sans maquette (précisés le 2026-12-02)

Décidé avec Sylvain : ces éléments **n'ont pas besoin de maquette**, ils se construisent avec les composants existants. Les précisions ci-dessous remplacent la maquette ; les textes sont des **propositions**, à ajuster si besoin.

- **Bouton ⋯ d'un souvenir** (étapes 6 terdecies) : un petit bouton rond ⋯ en haut à droite de la carte du souvenir, sur la **révélation** et dans le **détail du récapitulatif** d'une personne. Il ouvre un menu sur le modèle du menu de la famille (carte crème, entrées de 44 px) :
  - **« Signaler ce souvenir »** pour tout membre sauf l'auteur → le volet `SignalerSouvenir` ; « Déjà signalé » (grisé) si ce membre l'a déjà fait ;
  - **« Supprimer mon souvenir »** pour l'**auteur** (même déjà révélé, décidé le 2026-12-02), en rouge → confirmation dans un volet : « Supprimer ce souvenir ? Il disparaît pour toute la famille, avec les réponses, les réactions et les commentaires qui vont avec. C'est définitif. », boutons « Supprimer » (rouge) et « Annuler » ;
  - l'admin n'a pas d'entrée en plus ici : il agit depuis l'alerte de signalement.
- **Sous-page « Administration »** des Réglages (piste B) : même contenu que la carte « Administration » de `ReglagesA` (« Tu es l'admin de la famille », « Tu gères l'emblème, les invitations et les membres. », bouton « Déléguer l'administration » → les volets `ReglagesDeleguer` puis `ReglagesDeleguerConfirmer`, rappel des 40 jours), sous l'en-tête « Administration ».
- **« Annuler le retrait »** (corbeille de 7 jours, étape 6 duodecies) : dans la liste des membres (`ReglagesBMembres`), le membre retiré reste affiché pendant 7 jours, rond grisé, texte « Retiré le 1er décembre · effacé le 8 », et un bouton **« Annuler le retrait »** à la place de « Retirer ». Un membre retiré **et bloqué** n'apparaît pas (effacement immédiat).
- **« Revenir dans la famille »** (après « Quitter », 7 jours) : sur la page **Mon compte**, la famille quittée reste dans « Mes familles », grisée, avec « Quittée · jusqu'au 8 décembre pour revenir » et un bouton **« Revenir »** à la place de « Quitter » ; sur le **choix de famille**, une carte grisée plus petite avec le même texte et le même bouton. Toucher « Revenir » : confirmation simple « Revenir dans la famille Dupont ? Tout revient comme avant. ».
- **« Questions phares »** : le premier nom du repère des thèmes s'appelle **« Questions phares »**, précédé d'une petite étoile ; la carte est identique aux autres thèmes, avec sous le titre la ligne « Les questions que les familles aiment le plus poser » (ou « Quelques idées pour commencer » tant que la liste est tirée au hasard).
- **Réponses annulées après une correction acceptée** (révélation, détail) : la réponse concernée reste à sa place dans les résultats, **barrée**, avec une petite pastille grise « annulée » ; son joueur passe dans le groupe qui correspond au nouveau résultat. Pas de groupe à part.
