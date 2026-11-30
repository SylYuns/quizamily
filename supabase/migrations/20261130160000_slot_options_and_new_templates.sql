-- Étape 6 octies (docs/roadmap.md) : généralise les éléments choisis (jusqu'ici seulement
-- <pays>, en dur côté app) à des listes fermées décrites dans le catalogue (slot_options, voir
-- l'en-tête de docs/question-templates.toml), puis envoie les deux nouveaux modèles en base
-- (cadeau-diplome, mvp ; cadeau-bapteme-communion, a_trancher — voir rgpd.md, point 3).
--
-- Réinsère tout le catalogue (comme supabase/seed.sql, dont ce bloc est une copie) plutôt que
-- seulement les deux nouveaux modèles : les deux s'insèrent à leur place logique dans l'ordre
-- narratif du récapitulatif (sort_order, voir l'en-tête du catalogue), ce qui décale de 1 ou 2
-- le sort_order de tous les modèles qui les suivent.
alter table question_templates add column if not exists slot_options jsonb;

insert into question_templates (id, category, status, template_text, answer_input_kind, list_name, related_role, slots, slot_options, condition, note, recap, sort_order) values

-- ---------- Naissance et enfance ----------
('naissance-date', 'naissance-enfance', 'mvp', 'Quelle est la date de naissance de <sujet> ?', 'date', null, null, null, null, null, null, '{Sujet} est {né|née} le {réponse}.', 1),
('nom-jeune-fille', 'naissance-enfance', 'mvp', 'Quel est le nom de jeune fille de <sujet> ?', 'free_text', null, null, null, null, 'femme', null, '{Sujet} a pour nom de jeune fille {réponse}.', 2),
('nom-jeune-fille-mere', 'naissance-enfance', 'mvp', 'Quel est le nom de jeune fille de la mère de <sujet> ?', 'free_text', null, null, null, null, null, null, 'Le nom de jeune fille de sa mère était {réponse}.', 3),
('naissance-adresse', 'naissance-enfance', 'mvp', 'À quelle adresse vivait <sujet> à sa naissance ?', 'free_text', null, null, null, null, null, null, '{Sujet} a vécu, à sa naissance, à {réponse}.', 4),
('naissance-age-aine', 'naissance-enfance', 'mvp', 'Quel âge avait l''aîné de ses frères et sœurs à la naissance de <sujet> ?', 'age', null, null, null, null, 'a des frères ou sœurs', 'la condition ne vérifie que l''existence d''un frère/sœur enregistré, pas l''ordre de naissance', 'À sa naissance, l''aîné de ses frères et sœurs avait {réponse} ans.', 5),
('ecole-age-fin', 'naissance-enfance', 'mvp', 'Jusqu''à quel âge <sujet> est-{il|elle} {allé|allée} à l''école ?', 'age', null, null, null, null, null, null, '{Sujet} a quitté l''école à {réponse} ans.', 6),
('enfance-animal', 'naissance-enfance', 'mvp', 'Quel animal de compagnie <sujet> a-t-{il|elle} eu pendant son enfance ?', 'list', 'animaux', null, null, null, null, 'la liste doit contenir « aucun »', '{Sujet} a eu {réponse} comme animal de compagnie pendant son enfance.', 7),
('cadeau-bapteme-communion', 'naissance-enfance', 'a_trancher', 'Quel cadeau <sujet> a-t-{il|elle} reçu pour <ceremonie> ?', 'free_text', null, null, '["ceremonie"]', '{"ceremonie": [{"label": "Baptême", "texte": "son baptême"}, {"label": "Communion", "texte": "sa communion"}]}'::jsonb, null, 'idée de Sylvain (2026-11-25). À TRANCHER : une question sur un baptême ou une communion peut révéler les convictions religieuses d''une personne, donnée sensible au sens de l''article 9 du RGPD (voir docs/rgpd.md, point 3) — à valider avec le juriste avant de la proposer, ou à reformuler autour d''une occasion non religieuse.', 'Pour <ceremonie>, {sujet} a reçu {réponse}.', 8),

-- ---------- Jeunesse ----------
('enfance-sport', 'jeunesse', 'mvp', 'Quel était le sport favori de <sujet> pendant son enfance ?', 'list', 'sports', null, null, null, null, null, '{Sujet} pratiquait {réponse} pendant son enfance.', 9),
('cadeau-diplome', 'jeunesse', 'mvp', 'Quel cadeau <sujet> a-t-{il|elle} reçu pour <diplome> ?', 'free_text', null, null, '["diplome"]', '{"diplome": [{"label": "Certificat d''études", "texte": "son certificat d''études"}, {"label": "Brevet", "texte": "son brevet"}, {"label": "CAP", "texte": "son CAP"}, {"label": "BEP", "texte": "son BEP"}, {"label": "Bac", "texte": "son bac"}, {"label": "BTS", "texte": "son BTS"}, {"label": "DUT / BUT", "texte": "son DUT"}, {"label": "Licence", "texte": "sa licence"}, {"label": "Master", "texte": "son master"}, {"label": "Diplôme d''ingénieur", "texte": "son diplôme d''ingénieur"}, {"label": "Doctorat", "texte": "son doctorat"}]}'::jsonb, null, 'idée de Sylvain (2026-11-25) ; l''auteur choisit le diplôme (élément choisi, comme <pays>) ; un fait par diplôme (unicité template + sujet + élément choisi)', 'Pour <diplome>, {sujet} a reçu {réponse}.', 10),
('premiere-voiture-conduite', 'jeunesse', 'mvp', 'Quelle a été la première voiture conduite par <sujet> après avoir passé son permis ?', 'list', 'voitures', null, null, null, null, null, 'Sa première voiture a été une {réponse}.', 11),
('permis-annee', 'jeunesse', 'mvp', 'En quelle année <sujet> a-t-{il|elle} obtenu son permis de conduire ?', 'year', null, null, null, null, null, null, '{Sujet} a obtenu son permis de conduire en {réponse}.', 12),
('premier-metier', 'jeunesse', 'mvp', 'Quel a été le premier métier rémunéré de <sujet> ?', 'list', 'metiers', null, null, null, null, null, 'Son premier métier rémunéré a été {réponse}.', 13),
('nage-age', 'jeunesse', 'mvp', 'À quel âge <sujet> a-t-{il|elle} appris à nager ?', 'age', null, null, null, null, null, null, '{Sujet} a appris à nager à {réponse} ans.', 14),
('metier-reve', 'jeunesse', 'mvp', 'Quel métier <sujet> rêvait-{il|elle} de faire quand {il|elle} était enfant ?', 'list', 'metiers', null, null, null, null, null, 'Enfant, {sujet} rêvait de devenir {réponse}.', 15),

-- ---------- Couple et installation ----------
('depart-domicile-age', 'couple-installation', 'mvp', 'À quel âge <sujet> a-t-{il|elle} quitté le domicile de ses parents ?', 'age', null, null, null, null, null, null, '{Sujet} a quitté le domicile de ses parents à {réponse} ans.', 16),
('rencontre-annee', 'couple-installation', 'mvp', 'En quelle année <sujet> a-t-{il|elle} rencontré <conjoint> ?', 'year', null, 'conjoint', null, null, null, null, '{Sujet} a rencontré <conjoint> en {réponse}.', 17),
('mariage-date', 'couple-installation', 'mvp', 'Quelle est la date de mariage de <sujet> ?', 'date', null, 'conjoint', null, null, null, null, '{Sujet} {s''est marié|s''est mariée} avec <conjoint> le {réponse}.', 18),
('mariage-commune', 'couple-installation', 'mvp', 'Dans quelle commune <sujet> s''est-{il|elle} {marié|mariée} ?', 'city', null, 'conjoint', null, null, null, null, '{Sujet} {s''est marié|s''est mariée} {réponse_lieu}.', 19),
('voyage-noces', 'couple-installation', 'mvp', 'Où <sujet> et <conjoint> sont-ils partis en voyage de noces ?', 'place', null, 'conjoint', null, null, null, null, 'Leur voyage de noces les a menés {réponse_lieu}.', 20),
('mariage-voiture', 'couple-installation', 'mvp', 'Quelle voiture a conduit les mariés le jour du mariage de <sujet> ?', 'list', 'voitures', 'conjoint', null, null, null, null, 'Le jour du mariage, les mariés sont arrivés en {réponse}.', 21),
('service-militaire-ville', 'couple-installation', 'mvp', 'Où <sujet> a-t-{il|elle} fait son service militaire ?', 'place', null, null, null, null, 'homme', null, '{Sujet} a fait son service militaire {réponse_lieu}.', 22),
('adresse-actuelle-annee', 'couple-installation', 'mvp', 'En quelle année <sujet> a-t-{il|elle} emménagé à son adresse actuelle ?', 'year', null, null, null, null, 'vivant', null, '{Sujet} a emménagé à son adresse actuelle en {réponse}.', 23),

-- ---------- Culture et premières fois ----------
('premier-concert-annee', 'culture-premieres-fois', 'mvp', 'En quelle année <sujet> est-{il|elle} {allé|allée} voir un concert pour la première fois ?', 'year', null, null, null, null, null, null, '{Sujet} est {allé|allée} à son premier concert en {réponse}.', 24),
('premier-concert-artiste', 'culture-premieres-fois', 'mvp', 'Quel artiste <sujet> est-{il|elle} {allé|allée} voir lors de son premier concert ?', 'list', 'personnalites', null, null, null, null, null, 'Le premier concert de {sujet} était celui de {réponse}.', 25),
('television-annee', 'culture-premieres-fois', 'mvp', 'En quelle année <sujet> a-t-{il|elle} eu une télévision à la maison ?', 'year', null, null, null, null, null, null, '{Sujet} a eu la télévision à la maison en {réponse}.', 26),
('premier-film-cinema', 'culture-premieres-fois', 'mvp', 'Quel film <sujet> a-t-{il|elle} vu la première fois qu''{il|elle} est {allé|allée} au cinéma ?', 'list', 'films', null, null, null, null, null, 'Le premier film vu par {sujet} au cinéma était {réponse}.', 27),
('ordinateur-age', 'culture-premieres-fois', 'mvp', 'À quel âge <sujet> a-t-{il|elle} utilisé un ordinateur pour la première fois ?', 'age', null, null, null, null, null, null, '{Sujet} a utilisé un ordinateur pour la première fois à {réponse} ans.', 28),

-- ---------- Retraite, voyages et loisirs ----------
('retraite-date', 'retraite-voyages-loisirs', 'mvp', 'À quelle date <sujet> a-t-{il|elle} officiellement pris sa retraite ?', 'date', null, null, null, null, null, null, '{Sujet} a pris sa retraite le {réponse}.', 29),
('premier-pays-etranger', 'retraite-voyages-loisirs', 'mvp', 'Quel pays étranger <sujet> a-t-{il|elle} visité lors de son premier voyage hors de France ?', 'country', null, null, null, null, null, null, 'Le premier pays étranger visité par {sujet} a été {réponse}.', 30),
('avion-annee', 'retraite-voyages-loisirs', 'mvp', 'En quelle année <sujet> a-t-{il|elle} pris l''avion pour la première fois ?', 'year', null, null, null, null, null, null, '{Sujet} a pris l''avion pour la première fois en {réponse}.', 31),
('voyage-pays-annee', 'retraite-voyages-loisirs', 'mvp', 'En quelle année <sujet> a-t-{il|elle} effectué son voyage <pays_lieu> ?', 'year', null, null, '["pays"]', null, null, 'l''auteur choisit le pays au moment d''ajouter le fait', '{Sujet} a voyagé <pays_lieu> en {réponse}.', 32),
('dernier-pays-etranger', 'retraite-voyages-loisirs', 'mvp', 'Quel est le dernier pays étranger que <sujet> a visité ?', 'country', null, null, null, null, null, null, 'Le dernier pays étranger visité par {sujet} est {réponse}.', 33),
('club-associatif', 'retraite-voyages-loisirs', 'mvp', 'Quel est le nom du club associatif dont <sujet> fait partie ?', 'free_text', null, null, null, null, null, null, '{Sujet} fait partie de {réponse}.', 34)

on conflict (id) do update set
  category = excluded.category,
  status = excluded.status,
  template_text = excluded.template_text,
  answer_input_kind = excluded.answer_input_kind,
  list_name = excluded.list_name,
  related_role = excluded.related_role,
  slots = excluded.slots,
  slot_options = excluded.slot_options,
  condition = excluded.condition,
  note = excluded.note,
  recap = excluded.recap,
  sort_order = excluded.sort_order;
