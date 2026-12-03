// Urëza AI 1: the Miku's report for the client, in the client's language. Claude translates the
// Miku's own comments and writes a 3-sentence summary; the app shows it labelled "Përkthyer me AI"
// next to the original, which always stays. One answer per visit and language is kept, so opening
// the report again costs nothing.
// Body: { vizitaId, gjuha: "sq" | "de" | "en" }. Whoever can read the visit can ask, once it is sent.
import { CORS, eshteUuid, gabim, lexoTrupin, pergjigje, pyetClaude, thirresi } from "../_shared/ai.ts";
import {
  MESAZHET,
  SKEMA_E_RAPORTIT,
  hyrjaERaportit,
  kontrolloRaportinAI,
  promptIRaportit,
  vleresoHyrjen,
  type Gjuha,
  type RaportiIMikut,
} from "../_shared/rregullat.ts";

const GJUHET: Gjuha[] = ["sq", "de", "en"];

function lexoRaportin(x: unknown): RaportiIMikut | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.pikat)) return null;
  const pikat = o.pikat.flatMap((p) => {
    if (!p || typeof p !== "object") return [];
    const { id, gjendja, koment } = p as Record<string, unknown>;
    if (typeof id !== "string" || typeof gjendja !== "string") return [];
    return [{ id, gjendja, koment: typeof koment === "string" ? koment.slice(0, 300) : "" }];
  });
  const perfundimi = typeof o.perfundimi === "string" ? o.perfundimi : "";
  const shenimi = typeof o.shenimi === "string" ? o.shenimi.slice(0, 600) : "";
  return pikat.length ? { pikat, perfundimi, shenimi } : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t = await thirresi(req);
  if (t instanceof Response) return t;

  const trupi = await lexoTrupin(req);
  const vizitaId = trupi.vizitaId;
  const gjuha = trupi.gjuha as Gjuha;
  if (!eshteUuid(vizitaId) || !GJUHET.includes(gjuha)) return gabim(400, "Kërkesë e pasaktë.");

  // read with the caller's own rights: a visit they cannot see does not exist for them
  const v = await t.db.from("vizitat").select("lloji, statusi").eq("id", vizitaId).maybeSingle();
  if (!v.data) return gabim(404, MESAZHET.nuk_lejohet);
  if (!["raporti_gati", "miratuar", "kundershtuar"].includes(v.data.statusi)) {
    return gabim(409, "Raporti nuk është dërguar ende.");
  }
  const r = await t.db.from("raportet").select("permbajtja, shkruar_at").eq("vizita_id", vizitaId).maybeSingle();
  const raporti = r.data ? lexoRaportin(r.data.permbajtja) : null;
  if (!r.data || !raporti) return gabim(404, "Miku nuk ka plotësuar listë kontrolli për këtë vizitë.");

  const ruajtur = await t.db.from("raportet_ai").select("*").eq("vizita_id", vizitaId).eq("gjuha", gjuha).maybeSingle();
  if (ruajtur.data && new Date(ruajtur.data.raporti_at) >= new Date(r.data.shkruar_at)) {
    return pergjigje(200, ruajtur.data);
  }

  const system = promptIRaportit(gjuha);
  const hyrja = hyrjaERaportit(v.data.lloji, raporti);
  const p = await pyetClaude({
    t,
    funksioni: "raporti",
    vizitaId,
    system,
    pjeset: [{ type: "text", text: hyrja }],
    skema: SKEMA_E_RAPORTIT,
    maxTokens: 4000,
    hyrjaEVleresuar: vleresoHyrjen(system + hyrja),
  });
  if (!p.ok) return p.pergjigje;
  const ai = kontrolloRaportinAI(p.json, raporti, gjuha);
  if (!ai) return gabim(502, MESAZHET.gabim);

  const rreshti = { vizita_id: vizitaId, gjuha, ...ai, raporti_at: r.data.shkruar_at, modeli: p.modeli };
  const s = await t.sherbimi.from("raportet_ai").upsert(rreshti).select().single();
  if (s.error) {
    console.error("raportet_ai", s.error.message);
    return pergjigje(200, { ...rreshti, krijuar_at: new Date().toISOString() });
  }
  return pergjigje(200, s.data);
});
