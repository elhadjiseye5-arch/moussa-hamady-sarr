import { sql, clean, handler, HttpError } from "./_lib.js";
import { THEMES } from "./_schema.js";

// POST /api/idees — « Boîte à idées »
export default handler(["POST"], async (req, b) => {
  if (b.website) return [201, { ok: true }]; // champ piège anti-robots

  const nom = clean(b.nom, 120) || null;
  const theme = THEMES.includes(b.theme) ? b.theme : "Autre";
  const message = typeof b.message === "string" ? b.message.trim().slice(0, 2000) : "";

  if (message.length < 5) throw new HttpError(400, "Votre message est trop court.");

  await sql`INSERT INTO idees (nom, theme, message) VALUES (${nom}, ${theme}, ${message})`;
  return [201, { ok: true }];
});
