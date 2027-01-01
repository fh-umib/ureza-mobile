import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import { supabase } from "./supabase";

export type Perdoruesi = { id: string; email: string };

function ngaSesioni(sesioni: Session | null): Perdoruesi | null {
  return sesioni ? { id: sesioni.user.id, email: sesioni.user.email ?? "" } : null;
}

// The links in the emails open a public page of ours (scripts/faqja.mts), on any phone or computer:
// one says that the email is confirmed (or that the link has expired), the other sets a new password.
// Both addresses must be on Supabase's allow list (Authentication, URL Configuration).
const FAQET = "https://fh-umib.github.io/ureza-mobile";
const faqjaEKonfirmimit = (gjuha: string) => `${FAQET}/konfirmimi/?gj=${gjuha}`;
const faqjaEFjalekalimit = (gjuha: string) => `${FAQET}/fjalekalimi/?gj=${gjuha}`;

// An error of the sign-in server: its code and its English text, turned into the app's language by
// the screen. Our own messages (in Albanian) are thrown as a plain Error.
export class GabimServeri extends Error {}

function hidh(error: { code?: string; message: string }): never {
  throw new GabimServeri(`${error.code ?? ""} ${error.message}`.trim());
}

export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: fjalekalimi });
  if (error) hidh(error);
}

export async function krijoLlogari(email: string, fjalekalimi: string, gjuha: string): Promise<"hyri" | "konfirmo"> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: fjalekalimi,
    options: { emailRedirectTo: faqjaEKonfirmimit(gjuha) },
  });
  if (error) hidh(error);
  if (data.session) return "hyri";
  // an email that already has an account gets no error and no email: only an empty list says so
  if (data.user && data.user.identities?.length === 0) hidh({ message: "User already registered" });
  return "konfirmo";
}

// The confirmation email once more (it was lost, or its link expired).
export async function dergoPerseri(email: string, gjuha: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: faqjaEKonfirmimit(gjuha) },
  });
  if (error) hidh(error);
}

// "I forgot my password": an email with a link to the page that sets a new one. The server never
// says whether the email has an account.
export async function kerkoFjalekalimTeRi(email: string, gjuha: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: faqjaEFjalekalimit(gjuha) });
  if (error) hidh(error);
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
  if (error) hidh(error);
  if (!data.url) throw new Error("Google nuk u hap.");

  const rezultati = await WebBrowser.openAuthSessionAsync(data.url, kthimi);
  if (rezultati.type !== "success") return null;

  const p = parametratEKthimit(rezultati.url);
  if (p.error === "access_denied" && !p.error_code) return null; // "Cancel" on Google's own page
  if (p.error) hidh({ code: p.error_code, message: p.error_description || p.error });
  let sesioni: Session | null = null;
  if (p.code) {
    const r = await supabase.auth.exchangeCodeForSession(p.code);
    if (r.error) hidh(r.error);
    sesioni = r.data.session;
  } else if (p.access_token && p.refresh_token) {
    const r = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    if (r.error) hidh(r.error);
    sesioni = r.data.session;
  } else {
    throw new Error("Google nuk e ktheu hyrjen. Provo përsëri.");
  }
  const meta = sesioni?.user.user_metadata ?? {};
  const emri = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null;
  return { emri: emri?.trim().slice(0, 40) || null };
}

// Signs out this phone only; the account stays open on the person's other devices. Without internet
// the library still forgets the session on the phone and reports the error, so that is not a failure.
export async function dil(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (!error) return;
  const { data } = await supabase.auth.getSession();
  if (data.session) hidh(error);
}

export function degjoSesionin(ndryshoi: (p: Perdoruesi | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_ngjarja, sesioni) => {
    ndryshoi(ngaSesioni(sesioni));
  });
  return () => data.subscription.unsubscribe();
}
