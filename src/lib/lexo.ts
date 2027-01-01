// One query to Supabase, classified by what happened (used by dhenat.tsx and profili.tsx).

export type Pergjigje = PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;

export type Lexim<T> =
  | { tipi: "ok"; data: T }
  | { tipi: "mungon"; kodi?: string; mesazhi?: string } // the table (or a column) is not ready, e.g. a SQL file was not run yet
  | { tipi: "pa_lidhje" }; // the request never reached the server

export const PA_LIDHJE = "Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri.";
export const GABIM_SERVERI = "Diçka nuk shkoi mirë te serveri. Provo përsëri pas pak.";
export const PA_TE_DREJTE = "Nuk ke të drejtë ta ndryshosh këtë.";
export const HYR_PERSERI = "Hyr përsëri në llogari.";

// The codes our own SQL functions raise, with a message in Albanian written for people.
const KODET_TONA = new Set(["22023", "23505", "28000", "42501", "54000", "55000", "P0001", "P0002"]);
// The same codes can also come from Postgres itself, in English ("duplicate key value violates …").
const NGA_POSTGRES = /violates|duplicate key|permission denied|must be owner|invalid input|does not exist/i;

// What to tell the person when a request fails: our own message as it is, never the technical one.
export function mesazhiIGabimit(error: { code?: string; message: string }): string {
  if (!error.code) return PA_LIDHJE;
  if (KODET_TONA.has(error.code) && !NGA_POSTGRES.test(error.message)) return error.message;
  console.warn("serveri:", error.code, error.message);
  if (error.code === "42501") return PA_TE_DREJTE;
  if (error.code === "PGRST301" || error.code === "PGRST303") return HYR_PERSERI; // the session is no longer valid
  return GABIM_SERVERI;
}

// The table, column or function does not exist (a SQL file was not run), or this role may not read it.
const KODET_MUNGON = new Set(["42P01", "42703", "42883", "42501", "PGRST200", "PGRST202", "PGRST204", "PGRST205"]);

// Says what happened: it worked, the table is not ready, or the server cannot answer now. Only the
// codes above mean "not ready": any other error (no network, a server restarting, a session being
// renewed) is temporary and must never put the demo data or the role screen in front of a real user.
export async function lexo<T>(kerkesa: Pergjigje): Promise<Lexim<T>> {
  try {
    const { data, error } = await kerkesa;
    if (error && !KODET_MUNGON.has(error.code ?? "")) {
      if (error.code) console.warn("leximi:", error.code, error.message);
      return { tipi: "pa_lidhje" };
    }
    if (error) return { tipi: "mungon", kodi: error.code, mesazhi: error.message };
    if (data === null || data === undefined) return { tipi: "mungon" };
    return { tipi: "ok", data: data as T };
  } catch {
    return { tipi: "pa_lidhje" };
  }
}
