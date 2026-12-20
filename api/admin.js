import { sql, handler, HttpError, isAdmin } from "./_lib.js";
import { STATUTS } from "./_schema.js";

// Réservé à l'équipe : en-tête « Authorization: Bearer <ADMIN_TOKEN> »
// GET   /api/admin — toutes les données
// PATCH /api/admin — { table: "benevoles", id, statut } ou { table: "idees", id, traitee }
export default handler(["GET", "PATCH"], async (req, b) => {
  if (!isAdmin(req)) throw new HttpError(401, "Code d'accès incorrect.");

  if (req.method === "PATCH") {
    const id = Number(b.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(400, "Identifiant invalide.");
    if (b.table === "benevoles" && STATUTS.includes(b.statut)) {
      await sql`UPDATE benevoles SET statut = ${b.statut} WHERE id = ${id}`;
    } else if (b.table === "idees" && typeof b.traitee === "boolean") {
      await sql`UPDATE idees SET traitee = ${b.traitee} WHERE id = ${id}`;
    } else {
      throw new HttpError(400, "Modification invalide.");
    }
    return [200, { ok: true }];
  }

  const [benevoles, idees, resultats, [{ total }]] = await Promise.all([
    sql`SELECT id, nom, telephone, village, aides, statut, cree_le FROM benevoles ORDER BY cree_le DESC`,
    sql`SELECT id, nom, theme, message, traitee, cree_le FROM idees ORDER BY cree_le DESC`,
    sql`SELECT id, titre, points, citations, premier_choix FROM resultats_priorites ORDER BY points DESC, id`,
    sql`SELECT COUNT(*)::int AS total FROM votes`
  ]);
  return [200, { benevoles, idees, resultats, votes: total }];
});
