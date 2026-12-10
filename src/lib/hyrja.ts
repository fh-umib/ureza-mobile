import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import { supabase } from "./supabase";

export type Perdoruesi = { id: string; email: string };

function ngaSesioni(sesioni: Session | null): Perdoruesi | null {
  return sesioni ? { id: sesioni.user.id, email: sesioni.user.email ?? "" } : null;
}

export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: fjalekalimi });
  if (error) throw new Error(error.message);
}

export async function krijoLlogari(email: string, fjalekalimi: string): Promise<"hyri" | "konfirmo"> {
  const { data, error } = await supabase.auth.signUp({ email, password: fjalekalimi });
  if (error) throw new Error(error.message);
  return data.session ? "hyri" : "konfirmo";
}

// The parameters Supabase sends back after Google: in the "#" part (implicit flow, the
// supabase-js default) or in the "?" part (a code, PKCE flow, or an error).
function parametratEKthimit(url: string): Record<string, string> {
  const dalja: Record<string, string> = {};
  const [paHash, hash] = url.split("#");
  const pyetja = paHash.split("?")[1];
  for (const pjesa of [pyetja, hash]) {
    if (!pjesa) continue;
    new URLSearchParams(pjesa).forEach((vlera, celesi) => {
      dalja[celesi] = vlera;
    });
  }
  return dalja;
}

// "Vazhdo me Google" through Supabase Auth in the system browser, so it works the same in
// Expo Go and in a build (no native Google library). The browser comes back to the sign-in
// screen's own link; the redirect must be on Supabase's allow list (urezamobile://** and exp://**).
// Returns null when the user closes the browser, otherwise the name Google gives (or null).
export async function hyrMeGoogle(): Promise<{ emri: string | null } | null> {
  const kthimi = Linking.createURL("hyrja");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: kthimi, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error) throw new Error(error.message);
  if (!data.url) throw new Error("Google nuk u hap.");

  const rezultati = await WebBrowser.openAuthSessionAsync(data.url, kthimi);
  if (rezultati.type !== "success") return null;

  const p = parametratEKthimit(rezultati.url);
  if (p.error) throw new Error(p.error_description || p.error);
  let sesioni: Session | null = null;
  if (p.code) {
    const r = await supabase.auth.exchangeCodeForSession(p.code);
    if (r.error) throw new Error(r.error.message);
    sesioni = r.data.session;
  } else if (p.access_token && p.refresh_token) {
    const r = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    if (r.error) throw new Error(r.error.message);
    sesioni = r.data.session;
  } else {
    throw new Error("Google nuk e ktheu hyrjen. Provo përsëri.");
  }
  const meta = sesioni?.user.user_metadata ?? {};
  const emri = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null;
  return { emri: emri?.trim().slice(0, 40) || null };
}

export async function dil(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export function degjoSesionin(ndryshoi: (p: Perdoruesi | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_ngjarja, sesioni) => {
    ndryshoi(ngaSesioni(sesioni));
  });
  return () => data.subscription.unsubscribe();
}
