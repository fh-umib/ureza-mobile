// Is the server reachable right now? One small request, used only while a request waits on the phone
// (kerkesaERuajtur.ts) or when the form is left. No native network library: the testers' older APK
// gets this code through EAS Update and does not have one.

const PRITJA_MS = 5000;

export async function kaLidhje(): Promise<boolean> {
  const ndalja = new AbortController();
  const ora = setTimeout(() => ndalja.abort(), PRITJA_MS);
  try {
    const p = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
      signal: ndalja.signal,
    });
    return p.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(ora);
  }
}
