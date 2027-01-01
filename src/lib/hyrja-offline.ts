import { FJALEKALIMI_MIN } from "./fjalekalimi";
import type { Perdoruesi } from "./hyrja";

export class GabimServeri extends Error {}

const llogarite = new Map<string, { id: string; fjalekalimi: string }>();
let aktuali: Perdoruesi | null = null;
const degjuesit = new Set<(p: Perdoruesi | null) => void>();

function njofto() {
  degjuesit.forEach((d) => d(aktuali));
}

export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const e = email.trim().toLowerCase();
  const ll = llogarite.get(e);
  if (!ll || ll.fjalekalimi !== fjalekalimi) throw new GabimServeri("Invalid login credentials");
  aktuali = { id: ll.id, email: e };
  njofto();
}

export async function krijoLlogari(email: string, fjalekalimi: string): Promise<"hyri" | "konfirmo"> {
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new GabimServeri("Unable to validate email address: invalid format");
  if (fjalekalimi.length < FJALEKALIMI_MIN) throw new GabimServeri("weak_password");
  if (llogarite.has(e)) throw new GabimServeri("User already registered");
  llogarite.set(e, { id: `offline-${llogarite.size + 1}`, fjalekalimi });
  await hyr(e, fjalekalimi);
  return "hyri";
}

export async function dergoPerseri(): Promise<void> {}

export async function kerkoFjalekalimTeRi(): Promise<void> {}

export async function hyrMeGoogle(): Promise<{ emri: string | null } | null> {
  throw new Error("Hyrja me Google nuk punon në modalitetin pa internet.");
}

export async function dil(): Promise<void> {
  aktuali = null;
  njofto();
}

export function degjoSesionin(ndryshoi: (p: Perdoruesi | null) => void): () => void {
  degjuesit.add(ndryshoi);
  ndryshoi(aktuali);
  return () => {
    degjuesit.delete(ndryshoi);
  };
}
