import { neon } from "@neondatabase/serverless";
import { timingSafeEqual } from "node:crypto";
import { SCHEMA } from "./_schema.js";

// Vercel + Neon renseigne DATABASE_URL (ou POSTGRES_URL) automatiquement.
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const sql = url ? neon(url) : null;

let ready = null;
function ensureSchema() {
  if (!ready) {
    ready = (async () => { for (const q of SCHEMA) await sql.query(q); })()
      .catch(e => { ready = null; throw e; });
  }
  return ready;
}

export const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function isAdmin(req) {
  const token = process.env.ADMIN_TOKEN || "";
  const given = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (token.length < 12) throw new HttpError(503, "ADMIN_TOKEN n'est pas configuré sur Vercel (12 caractères minimum).");
  const a = Buffer.from(given), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Enveloppe commune : méthode, base configurée, schéma prêt, erreurs en JSON.
export function handler(methods, fn) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(", "));
      return res.status(405).json({ error: "Méthode non autorisée." });
    }
    if (!sql) return res.status(503).json({ error: "La base de données n'est pas encore reliée (DATABASE_URL manquant)." });
    let body = req.body || {};
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    try {
      await ensureSchema();
      const [status, data] = await fn(req, body);
      res.status(status).json(data);
    } catch (e) {
      if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
      console.error(e);
      res.status(500).json({ error: "Erreur du serveur, merci de réessayer." });
    }
  };
}
