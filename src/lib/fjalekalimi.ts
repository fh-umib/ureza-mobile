// The rules of a new password, shown as a list that is ticked while typing (src/app/hyrja.tsx) and
// used by the public page that sets a new one (scripts/faqja.mts). The signs are the ones Supabase
// counts, so the phone and the server agree when the same rules are switched on in its dashboard.
// An older, shorter password still signs in: the rules are only for a new one.
export const FJALEKALIMI_MIN = 8;
export const FJALEKALIMI_MAX = 72; // what the server's bcrypt reads

export type RregullaEFjalekalimit = "gjatesia" | "shkronjat" | "numri" | "simboli";

export const RREGULLAT: { id: RregullaEFjalekalimit; modelet: RegExp[] }[] = [
  { id: "gjatesia", modelet: [/^.{8,}$/] },
  { id: "shkronjat", modelet: [/[a-z]/, /[A-Z]/] },
  { id: "numri", modelet: [/[0-9]/] },
  { id: "simboli", modelet: [/[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/] },
];

export function rregullatEPlotesuara(fjalekalimi: string): Record<RregullaEFjalekalimit, boolean> {
  const dalja = {} as Record<RregullaEFjalekalimit, boolean>;
  for (const r of RREGULLAT) dalja[r.id] = r.modelet.every((m) => m.test(fjalekalimi));
  return dalja;
}

export function fjalekalimiIMire(fjalekalimi: string): boolean {
  return Object.values(rregullatEPlotesuara(fjalekalimi)).every(Boolean);
}

export function emailiIVlefshem(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(email);
}
