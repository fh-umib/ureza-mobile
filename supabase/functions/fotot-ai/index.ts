// Urëza AI 3: advice on the Miku's photos before sending: dark, blurred, too close, a checklist
// point with no photo. Advice only: it never blocks sending. Only on property visits: photos from
// a visit to the parents are never sent to the AI. The same photos are never checked twice.
// Body: { vizitaId }. Only the visit's Miku, while the visit is under way.
import { CORS, eshteUuid, gabim, lexoTrupin, pergjigje, pyetClaude, thirresi } from "../_shared/ai.ts";
import {
  FOTO_BAJT_MAKS,
  FOTO_MAKS,
  MESAZHET,
  SKEMA_E_FOTOVE,
  kontrolloFototAI,
  llojiIFotos,
  promptIFotove,
  teNjejtatFoto,
  vleresoHyrjen,
} from "../_shared/rregullat.ts";

function neBase64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t = await thirresi(req);
  if (t instanceof Response) return t;

  const { vizitaId } = await lexoTrupin(req);
  if (!eshteUuid(vizitaId)) return gabim(400, "Kërkesë e pasaktë.");

  const v = await t.db.from("vizitat").select("lloji, statusi, miku_id").eq("id", vizitaId).maybeSingle();
  if (!v.data || v.data.miku_id !== t.uid) return gabim(403, MESAZHET.nuk_lejohet);
  if (v.data.lloji !== "inspektim") return gabim(403, "Fotot e vizitave te prindërit nuk i dërgohen AI-së.");
  if (v.data.statusi !== "vizita") return gabim(409, "Fotot kontrollohen vetëm gjatë vizitës, para dërgimit.");

  const d = await t.db
    .from("deshmite")
    .select("rruga")
    .eq("vizita_id", vizitaId)
    .eq("lloji", "foto")
    .order("regjistruar_at", { ascending: true })
    .limit(FOTO_MAKS);
  const rruget = (d.data ?? []).map((x) => x.rruga as string).filter(Boolean);
  if (rruget.length === 0) return gabim(400, "Bëj të paktën një foto, pastaj kontrolloji.");

  const ruajtur = await t.db.from("fotot_ai").select("*").eq("vizita_id", vizitaId).maybeSingle();
  if (ruajtur.data && teNjejtatFoto(ruajtur.data.fotot, rruget)) return pergjigje(200, ruajtur.data);

  // the files are read with the Miku's own rights (the storage policy of deshmia.sql)
  const pjeset: Parameters<typeof pyetClaude>[0]["pjeset"] = [];
  const derguar: string[] = [];
  for (const rruga of rruget) {
    const f = await t.db.storage.from("deshmite").download(rruga);
    if (!f.data || f.data.size > FOTO_BAJT_MAKS) continue;
    const lloji = llojiIFotos(rruga, f.data.type);
    if (!lloji) continue;
    derguar.push(rruga);
    pjeset.push({ type: "text", text: `Foto ${derguar.length}` });
    pjeset.push({ type: "image", source: { type: "base64", media_type: lloji, data: neBase64(new Uint8Array(await f.data.arrayBuffer())) } });
  }
  if (derguar.length === 0) return gabim(400, "Fotot nuk u lexuan. Provo përsëri pas pak.");
  pjeset.push({ type: "text", text: "Jep këshillat për këto foto." });

  const system = promptIFotove();
  const p = await pyetClaude({
    t,
    funksioni: "fotot",
    vizitaId,
    system,
    pjeset,
    skema: SKEMA_E_FOTOVE,
    maxTokens: 3000,
    hyrjaEVleresuar: vleresoHyrjen(system, derguar.length),
  });
  if (!p.ok) return p.pergjigje;
  const ai = kontrolloFototAI(p.json, derguar.length);
  if (!ai) return gabim(502, MESAZHET.gabim);

  // fotot: every photo of the visit (the cache key); derguar: the ones Claude saw, in the order of "nr"
  const rreshti = { vizita_id: vizitaId, fotot: rruget, keshillat: { ...ai, derguar }, modeli: p.modeli };
  const s = await t.sherbimi.from("fotot_ai").upsert(rreshti).select().single();
  if (s.error) {
    console.error("fotot_ai", s.error.message);
    return pergjigje(200, { ...rreshti, krijuar_at: new Date().toISOString() });
  }
  return pergjigje(200, s.data);
});
