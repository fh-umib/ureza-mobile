import { useMemo, useSyncExternalStore } from "react";

import { KUSHTET_VERSIONI, cmimiIVizites, type LlojiIPaketes } from "./kushtet";
import { lexo } from "./lexo";
import { supabase } from "./supabase";
import { dataNeTekst, type LlojiVizites } from "./vizitat";

// A visit request written without internet is kept on the phone, so the client can leave the form.
// When the connection is back, src/components/KerkesaPret.tsx sends a complete one by itself and shows
// the result; one that is half-written or no longer holds is asked about first.
// Each account sees only its own; it stays on the phone until it is sent or deleted.

export type Shpeshtesia = "nje" | LlojiIPaketes;

export type KerkesaERuajtur = {
  id: string;
  uid: string;
  ruajturAt: string;
  gati: boolean; // true: "Dërgo" was tapped, only the internet was missing; false: left half-written
  pronaId: string | null;
  pronaEmri: string;
  lloji: LlojiVizites;
  data: string;
  shpeshtesia: Shpeshtesia;
  urgjente: boolean;
  udhezime: string;
  pelqimiAt: string | null; // when the consent was ticked and the request was tapped to be sent
  cmimi: number | null; // the price of a visit the client agreed to
  kushtetVersioni: string;
  sherbimi: string | null;
};

const CELESI = "ureza-kerkesat-e-ruajtura";

let lista: KerkesaERuajtur[] | null = null; // read from the phone the first time it is needed
let formaHapur = false; // the form is on screen: the question waits until it is left
const degjuesit = new Set<() => void>();
const BOSH: KerkesaERuajtur[] = [];

function lexoListen(): KerkesaERuajtur[] {
  if (lista) return lista;
  try {
    const x: unknown = JSON.parse(localStorage.getItem(CELESI) ?? "[]");
    lista = Array.isArray(x) ? (x as KerkesaERuajtur[]).filter((k) => k && typeof k.id === "string" && typeof k.uid === "string") : [];
  } catch {
    lista = [];
  }
  return lista;
}

const njofto = () => degjuesit.forEach((d) => d());

// Returns false when the phone could not keep it (then the form must not say that it did).
function vendos(eRe: KerkesaERuajtur[]): boolean {
  try {
    localStorage.setItem(CELESI, JSON.stringify(eRe));
  } catch {
    return false;
  }
  lista = eRe;
  njofto();
  return true;
}

export function idERe(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Saves a request, or replaces the one with the same id.
export function ruajKerkesen(k: KerkesaERuajtur): boolean {
  return vendos([...lexoListen().filter((x) => x.id !== k.id), k]);
}

export function hiqKerkesen(id: string) {
  vendos(lexoListen().filter((x) => x.id !== id));
}

export function gjejKerkesenERuajtur(id: string | undefined, uid: string | null): KerkesaERuajtur | null {
  return id && uid ? (lexoListen().find((k) => k.id === id && k.uid === uid) ?? null) : null;
}

function abonohu(d: () => void) {
  degjuesit.add(d);
  return () => {
    degjuesit.delete(d);
  };
}

// The requests of this account that wait on the phone, the oldest first.
export function useKerkesatERuajtura(uid: string | null): KerkesaERuajtur[] {
  const teGjitha = useSyncExternalStore(abonohu, lexoListen, () => BOSH);
  return useMemo(() => teGjitha.filter((k) => k.uid === uid), [teGjitha, uid]);
}

export function vendosFormenHapur(po: boolean) {
  if (formaHapur === po) return;
  formaHapur = po;
  njofto();
}

export function useFormaHapur(): boolean {
  return useSyncExternalStore(
    abonohu,
    () => formaHapur,
    () => false,
  );
}

// Why a saved request cannot be sent as it is (the client opens it and corrects it), or null.
export type Pengesa = "e_paplotesuar" | "dita_kaloi" | "prona_mungon" | "cmimi_ndryshoi" | "kushtet_ndryshuan";

export function pengesaPerDergim(
  k: KerkesaERuajtur,
  pronatId: string[],
  ePara: boolean, // the client has no visit yet, so a single visit costs less
): Pengesa | null {
  if (!k.gati || !k.pronaId || !k.pelqimiAt) return "e_paplotesuar";
  if (!pronatId.includes(k.pronaId)) return "prona_mungon";
  if (k.data < dataNeTekst(new Date())) return "dita_kaloi";
  if (k.kushtetVersioni !== KUSHTET_VERSIONI) return "kushtet_ndryshuan";
  if (cmimiIVizites(k.shpeshtesia === "nje" ? null : k.shpeshtesia, k.urgjente, ePara) !== k.cmimi) return "cmimi_ndryshoi";
  return null;
}

// The connection can drop after the server saved the request but before the phone heard of it.
// The same request (property, kind, day and words) is then already there and must not go twice.
export async function kaArritur(k: KerkesaERuajtur): Promise<"po" | "jo" | "pa_lidhje"> {
  if (!k.pronaId) return "jo";
  const r = await lexo<{ id: string }[]>(
    supabase
      .from("vizitat")
      .select("id")
      .eq("prona_id", k.pronaId)
      .eq("lloji", k.lloji)
      .eq("data_vizites", k.data)
      .eq("udhezime", k.udhezime)
      .limit(1),
  );
  if (r.tipi === "pa_lidhje") return "pa_lidhje";
  return r.tipi === "ok" && r.data.length > 0 ? "po" : "jo";
}
