// Urëza AI: what the three Edge Functions share (Deno). The Anthropic key is read from Supabase
// secrets (ANTHROPIC_API_KEY) and never reaches the app.
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

import { MESAZHET, MODELI, kostoNeEuro, rezervimiNeEuro, tokenatEHyrjes, type Perdorimi } from "./rregullat.ts";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function pergjigje(status: number, trupi: unknown): Response {
  return new Response(JSON.stringify(trupi), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

export const gabim = (status: number, mesazhi: string) => pergjigje(status, { gabim: mesazhi });

// The new keys (a JSON dictionary, "default" first), or the legacy ones.
function celesi(iRi: string, iVjeter: string): string {
  const json = Deno.env.get(iRi);
  if (json) {
    try {
      const d = JSON.parse(json) as Record<string, string>;
      const c = d["default"] ?? Object.values(d)[0];
      if (c) return c;
    } catch {
      // not JSON: fall through to the legacy name
    }
  }
  const c = Deno.env.get(iVjeter);
  if (!c) throw new Error(`Mungon ${iRi} / ${iVjeter}`);
  return c;
}

export type Thirresi = { uid: string; db: SupabaseClient; sherbimi: SupabaseClient };

// Who is calling. `db` reads with the caller's own rights (RLS decides what they see);
// `sherbimi` is the service role, used only for the budget and for saving the AI's answer.
export async function thirresi(req: Request): Promise<Thirresi | Response> {
  if (req.method !== "POST") return gabim(405, "Vetëm POST.");
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return gabim(401, MESAZHET.hyrja);
  const url = Deno.env.get("SUPABASE_URL")!;
  const opsionet = { auth: { persistSession: false, autoRefreshToken: false } };
  const db = createClient(url, celesi("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), {
    ...opsionet,
    global: { headers: { Authorization: auth } },
  });
  const { data, error } = await db.auth.getUser(auth.slice("Bearer ".length));
  if (error || !data.user) return gabim(401, MESAZHET.hyrja);
  const sherbimi = createClient(url, celesi("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), opsionet);
  return { uid: data.user.id, db, sherbimi };
}

export async function lexoTrupin(req: Request): Promise<Record<string, unknown>> {
  try {
    const t = await req.json();
    return t && typeof t === "object" ? (t as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const eshteUuid = (x: unknown): x is string =>
  typeof x === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);

type Pjesa =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/webp"; data: string } };

export type Kerkesa = {
  t: Thirresi;
  funksioni: "raporti" | "lista" | "fotot";
  vizitaId: string;
  system: string;
  pjeset: Pjesa[];
  skema: Record<string, unknown>;
  maxTokens: number;
  hyrjaEVleresuar: number;
};

export type Pergjigja = { ok: true; json: unknown; modeli: string } | { ok: false; pergjigje: Response };

// One call to Claude inside the daily budget: reserve the highest possible cost, call, then write
// down the real cost (or nothing spent, if the call failed before Claude answered).
export async function pyetClaude(k: Kerkesa): Promise<Pergjigja> {
  const celesiAI = Deno.env.get("ANTHROPIC_API_KEY");
  if (!celesiAI) return { ok: false, pergjigje: gabim(503, MESAZHET.pa_celes) };

  const kursiR = await k.t.sherbimi.rpc("ai_kursi");
  const kursi = Number(kursiR.data ?? 0.95) || 0.95;
  const rezervimi = await k.t.sherbimi.rpc("ai_rezervo", {
    perdoruesi: k.t.uid,
    funksioni: k.funksioni,
    vizita: k.vizitaId,
    kosto_max: rezervimiNeEuro(k.hyrjaEVleresuar, k.maxTokens, kursi),
  });
  if (rezervimi.error) {
    const m = rezervimi.error.message;
    const arsyeja = (["ai_buxheti", "ai_perdoruesi", "ai_joaktive"] as const).find((a) => m.includes(a));
    if (arsyeja) return { ok: false, pergjigje: gabim(429, MESAZHET[arsyeja]) };
    console.error("ai_rezervo", m);
    return { ok: false, pergjigje: gabim(500, MESAZHET.gabim) };
  }
  const rid = rezervimi.data as number;

  // kosto: the real cost when Claude answered, 0 when nothing was billed, null when unknown
  const mbyll = async (ok: boolean, modeli: string | null, u: Perdorimi | null, kosto: number | null) => {
    const { error } = await k.t.sherbimi.rpc("ai_mbyll", {
      rid,
      ok,
      modeli,
      hyrje: u ? tokenatEHyrjes(u) : 0,
      dalje: u?.output_tokens ?? 0,
      kosto,
    });
    if (error) console.error("ai_mbyll", error.message);
  };

  try {
    const client = new Anthropic({ apiKey: celesiAI, maxRetries: 1, timeout: 60_000 });
    const pergjigja = await client.beta.messages.create({
      model: MODELI,
      max_tokens: k.maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      // if a safety check declines, the API retries on Anthropic's recommended model in the same call
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: k.skema } },
      system: k.system,
      messages: [{ role: "user", content: k.pjeset }],
    });
    await mbyll(true, pergjigja.model, pergjigja.usage, kostoNeEuro(pergjigja.usage, pergjigja.model, kursi));

    if (pergjigja.stop_reason === "refusal") return { ok: false, pergjigje: gabim(422, MESAZHET.refuzim) };
    if (pergjigja.stop_reason === "max_tokens") return { ok: false, pergjigje: gabim(502, MESAZHET.gabim) };
    const teksti = pergjigja.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    try {
      return { ok: true, json: JSON.parse(teksti), modeli: pergjigja.model };
    } catch {
      return { ok: false, pergjigje: gabim(502, MESAZHET.gabim) };
    }
  } catch (e) {
    console.error("anthropic", e instanceof Error ? e.message : e);
    // a 4xx from the API (bad request, key, rate limit) is not billed; a timeout or a 5xx might be,
    // so the reserved amount stays counted
    const iRefuzuar = e instanceof Anthropic.APIError && typeof e.status === "number" && e.status < 500;
    await mbyll(false, null, null, iRefuzuar ? 0 : null);
    return { ok: false, pergjigje: gabim(502, MESAZHET.gabim) };
  }
}
