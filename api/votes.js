import { sql, handler, HttpError } from "./_lib.js";

async function resultats() {
  const [rows, [{ total }]] = await Promise.all([
    sql`SELECT id, titre, points, citations, premier_choix FROM resultats_priorites ORDER BY points DESC, id`,
    sql`SELECT COUNT(*)::int AS total FROM votes`
  ]);
  return { total, resultats: rows };
}

// GET  /api/votes — classement des priorités
// POST /api/votes — { choix: [n1, n2, n3] } avec des numéros de priorité de 1 à 10
export default handler(["GET", "POST"], async (req, b) => {
  if (req.method === "GET") return [200, await resultats()];

  if (b.website) return [201, await resultats()]; // champ piège anti-robots
  const c = Array.isArray(b.choix) ? b.choix.map(Number) : [];
  const valide = c.length === 3 && c.every(n => Number.isInteger(n) && n >= 1 && n <= 10) && new Set(c).size === 3;
  if (!valide) throw new HttpError(400, "Choisissez trois priorités différentes.");

  await sql`INSERT INTO votes (rang1, rang2, rang3) VALUES (${c[0]}, ${c[1]}, ${c[2]})`;
  return [201, await resultats()];
});
