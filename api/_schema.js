// Schéma de la base. Chaque instruction est idempotente : elle est rejouée
// au démarrage des fonctions, ce qui crée les tables au premier appel.
// La même chose existe en SQL lisible dans db/schema.sql.

export const PRIORITES = [
  [1, "Protection contre les crues", "Plan inondations et alerte précoce"],
  [2, "Désenclavement", "Routes, pistes et ponts"],
  [3, "Eau et assainissement", "Eau fiable et latrines dignes"],
  [4, "Agriculture, élevage et pêche", "Produire, stocker, vendre"],
  [5, "Éducation", "Une cantine dans chaque école"],
  [6, "Santé et solidarité", "Se soigner près de chez soi"],
  [7, "Jeunesse et emploi", "La maison des métiers ouverte"],
  [8, "Foncier et urbanisme", "Sécuriser les terres, lotir"],
  [9, "Culture et patrimoine", "Notre fierté, notre identité"],
  [10, "Gouvernance transparente", "Rendre compte chaque année"]
];

export const AIDES = ["Porte-à-porte", "Réseaux sociaux", "Logistique", "Relais village"];
export const THEMES = ["Crues", "Routes", "Eau", "Agriculture", "École", "Santé", "Jeunesse", "Autre"];
export const STATUTS = ["nouveau", "contacte", "actif", "inactif"];

const list = a => a.map(v => `'${v.replace(/'/g, "''")}'`).join(", ");

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS priorites (
     id          smallint PRIMARY KEY CHECK (id BETWEEN 1 AND 10),
     titre       text NOT NULL,
     sous_titre  text NOT NULL
   )`,

  `INSERT INTO priorites (id, titre, sous_titre) VALUES
     ${PRIORITES.map(([i, t, s]) => `(${i}, ${list([t])}, ${list([s])})`).join(",\n     ")}
   ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, sous_titre = EXCLUDED.sous_titre`,

  `CREATE TABLE IF NOT EXISTS benevoles (
     id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     nom           text NOT NULL CHECK (char_length(nom) BETWEEN 2 AND 120),
     telephone     text NOT NULL CHECK (char_length(telephone) BETWEEN 7 AND 30),
     village       text NOT NULL CHECK (char_length(village) BETWEEN 2 AND 120),
     aides         text[] NOT NULL DEFAULT '{}',
     consentement  boolean NOT NULL CHECK (consentement),
     statut        text NOT NULL DEFAULT 'nouveau' CHECK (statut IN (${list(STATUTS)})),
     cree_le       timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS benevoles_village_idx ON benevoles (village)`,
  `CREATE INDEX IF NOT EXISTS benevoles_cree_le_idx ON benevoles (cree_le DESC)`,

  `CREATE TABLE IF NOT EXISTS idees (
     id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     nom      text CHECK (nom IS NULL OR char_length(nom) <= 120),
     theme    text NOT NULL CHECK (theme IN (${list(THEMES)})),
     message  text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
     traitee  boolean NOT NULL DEFAULT false,
     cree_le  timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS idees_theme_idx ON idees (theme)`,
  `CREATE INDEX IF NOT EXISTS idees_cree_le_idx ON idees (cree_le DESC)`,

  `CREATE TABLE IF NOT EXISTS votes (
     id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     rang1    smallint NOT NULL REFERENCES priorites (id),
     rang2    smallint NOT NULL REFERENCES priorites (id),
     rang3    smallint NOT NULL REFERENCES priorites (id),
     cree_le  timestamptz NOT NULL DEFAULT now(),
     CHECK (rang1 <> rang2 AND rang1 <> rang3 AND rang2 <> rang3)
   )`,

  // 3 points pour un 1er choix, 2 pour un 2e, 1 pour un 3e.
  `CREATE OR REPLACE VIEW resultats_priorites AS
   SELECT p.id, p.titre,
          COALESCE(SUM(CASE WHEN v.rang1 = p.id THEN 3
                            WHEN v.rang2 = p.id THEN 2
                            WHEN v.rang3 = p.id THEN 1 END), 0)::int AS points,
          COUNT(v.id)::int                                        AS citations,
          COUNT(v.id) FILTER (WHERE v.rang1 = p.id)::int          AS premier_choix
   FROM priorites p
   LEFT JOIN votes v ON p.id IN (v.rang1, v.rang2, v.rang3)
   GROUP BY p.id, p.titre`
];
