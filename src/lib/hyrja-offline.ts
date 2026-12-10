import type { Perdoruesi } from "./hyrja";

const llogarite = new Map<string, { id: string; fjalekalimi: string }>();
let aktuali: Perdoruesi | null = null;
const degjuesit = new Set<(p: Perdoruesi | null) => void>();

function njofto() {
  degjuesit.forEach((d) => d(aktuali));
}

export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const e = email.trim().toLowerCase();
  const ll = llogarite.get(e);
  if (!ll || ll.fjalekalimi !== fjalekalimi) throw new Error("Invalid login credentials");
  aktuali = { id: ll.id, email: e };
  njofto();
}

export async function krijoLlogari(email: string, fjalekalimi: string): Promise<"hyri" | "konfirmo"> {
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error("Unable to validate email address: invalid format");
  if (fjalekalimi.length < 6) throw new Error("Password should be at least 6 characters.");
  if (llogarite.has(e)) throw new Error("User already registered");
  llogarite.set(e, { id: `offline-${llogarite.size + 1}`, fjalekalimi });
  await hyr(e, fjalekalimi);
  return "hyri";
}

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
