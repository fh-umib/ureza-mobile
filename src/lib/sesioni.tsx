import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type * as Supabase from "./hyrja";
import * as offline from "./hyrja-offline";
import { hiqPajisjen } from "./pajisja";

const burimi: typeof Supabase =
  process.env.EXPO_PUBLIC_OFFLINE === "1"
    ? (offline satisfies typeof Supabase)
    : // loaded only when online, so offline mode never loads the Supabase client (which needs .env)
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("./hyrja");

export type { Perdoruesi } from "./hyrja";
export const { hyr, krijoLlogari, hyrMeGoogle, dergoPerseri, kerkoFjalekalimTeRi, GabimServeri } = burimi;

// Signing out also removes this phone from the account's push notifications (src/lib/pajisja.ts).
export async function dil(): Promise<void> {
  await hiqPajisjen();
  await burimi.dil();
}

type Sesioni = { perdoruesi: Supabase.Perdoruesi | null; dukeLexuar: boolean };

const SesioniContext = createContext<Sesioni>({ perdoruesi: null, dukeLexuar: true });

export function SesioniProvider({ children }: { children: ReactNode }) {
  const [sesioni, setSesioni] = useState<Sesioni>({ perdoruesi: null, dukeLexuar: true });

  useEffect(() => burimi.degjoSesionin((perdoruesi) => setSesioni({ perdoruesi, dukeLexuar: false })), []);

  return <SesioniContext.Provider value={sesioni}>{children}</SesioniContext.Provider>;
}

export function useSesioni(): Sesioni {
  return useContext(SesioniContext);
}
