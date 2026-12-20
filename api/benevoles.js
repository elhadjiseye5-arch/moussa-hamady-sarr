import { sql, clean, handler, HttpError } from "./_lib.js";
import { AIDES } from "./_schema.js";

// POST /api/benevoles — formulaire « Devenir bénévole »
export default handler(["POST"], async (req, b) => {
  if (b.website) return [201, { ok: true }]; // champ piège anti-robots

  const nom = clean(b.nom, 120);
  const telephone = clean(b.telephone, 30).replace(/[^\d+ ]/g, "");
  const village = clean(b.village, 120);
  const aides = Array.isArray(b.aides) ? [...new Set(b.aides.filter(a => AIDES.includes(a)))] : [];

  if (nom.length < 2 || village.length < 2 || telephone.replace(/\D/g, "").length < 7)
    throw new HttpError(400, "Merci d'indiquer votre nom, un numéro de téléphone valide et votre village.");
  if (b.consentement !== true)
    throw new HttpError(400, "Merci d'accepter que l'équipe de campagne vous recontacte.");

  await sql`INSERT INTO benevoles (nom, telephone, village, aides, consentement)
            VALUES (${nom}, ${telephone}, ${village}, ${aides}, true)`;
  return [201, { ok: true }];
});
