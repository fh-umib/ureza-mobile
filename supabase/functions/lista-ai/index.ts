// Urëza AI 2: the client's request turned into short checklist points in Albanian for the Miku,
// plus what the client asked that a non-medical visitor must leave out. Made once per visit (the
// request never changes after it is sent).
// Body: { vizitaId }. Whoever can read the visit can ask, until the evidence is sent.
import { CORS, eshteUuid, gabim, lexoTrupin, pergjigje, pyetClaude, thirresi } from "../_shared/ai.ts";
import {
  MESAZHET,
  SKEMA_E_LISTES,
  hyrjaEListes,
  kontrolloListenAI,
  promptIListes,
  vleresoHyrjen,
} from "../_shared/rregullat.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t = await thirresi(req);
  if (t instanceof Response) return t;

  const { vizitaId } = await lexoTrupin(req);
  if (!eshteUuid(vizitaId)) return gabim(400, "Kërkesë e pasaktë.");

  const ruajtur = await t.db.from("listat_ai").select("*").eq("vizita_id", vizitaId).maybeSingle();
  if (ruajtur.data) return pergjigje(200, ruajtur.data);

  // read with the caller's own rights: the client, the visit's Miku, or a verified Miku on an open request
  const v = await t.db.from("vizitat").select("lloji, statusi, udhezime").eq("id", vizitaId).maybeSingle();
  if (!v.data) return gabim(404, MESAZHET.nuk_lejohet);
  if (!["kerkuar", "pranuar", "vizita"].includes(v.data.statusi)) {
    return gabim(409, "Lista ndihmon vetëm para se të dërgohen dëshmitë.");
  }

  const system = promptIListes(v.data.lloji);
  const hyrja = hyrjaEListes(v.data.udhezime);
  const p = await pyetClaude({
    t,
    funksioni: "lista",
    vizitaId,
    system,
    pjeset: [{ type: "text", text: hyrja }],
    skema: SKEMA_E_LISTES,
    maxTokens: 2500,
    hyrjaEVleresuar: vleresoHyrjen(system + hyrja),
  });
  if (!p.ok) return p.pergjigje;
  const ai = kontrolloListenAI(p.json);
  if (!ai) return gabim(502, MESAZHET.gabim);

  const rreshti = { vizita_id: vizitaId, pikat: ai.pikat, jashte: ai.jashte, modeli: p.modeli };
  const s = await t.sherbimi.from("listat_ai").upsert(rreshti).select().single();
  if (s.error) {
    console.error("listat_ai", s.error.message);
    return pergjigje(200, { ...rreshti, krijuar_at: new Date().toISOString() });
  }
  return pergjigje(200, s.data);
});
