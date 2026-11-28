import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useTeDhenatPersonale, type TeDhenatPersonale } from "@/lib/kontrata";

import { useRevealOnFocus } from "./EkraniMeHero";
import { Fusha } from "./ProfiliIPunes";
import { useToast } from "./ui/Toast";
import { UrezaIcon } from "./UrezaIcon";

// "Të dhënat për kontratë" on Profili: the country of residence, the address and the personal
// number the lawyer's draft lists for each party (art. 1.2 and 1.3). All optional in the prototype,
// which uses synthetic data only; what is filled in appears in the contracts of this person's
// visits, to the other party only (supabase/kontrata.sql).
export function KartaETeDhenaveTeKontrates({ roli }: { roli: "klient" | "miku" }) {
  const { dhenat, gati, ruaj } = useTeDhenatPersonale();
  if (!gati) {
    return (
      <View style={styles.karta}>
        <Titulli />
        <Text style={styles.ndihme}>Kjo pjesë kërkon supabase/kontrata.sql në Supabase.</Text>
      </View>
    );
  }
  // the form starts from what is saved; `key` resets it when the saved data changes
  return <Forma key={JSON.stringify(dhenat)} roli={roli} ruajtur={dhenat} ruaj={ruaj} />;
}

function Forma({
  roli,
  ruajtur,
  ruaj,
}: {
  roli: "klient" | "miku";
  ruajtur: TeDhenatPersonale | null;
  ruaj: (t: TeDhenatPersonale) => Promise<string | null>;
}) {
  const revealSoon = useRevealOnFocus();
  const toast = useToast();
  const [shteti, setShteti] = useState(ruajtur?.shteti ?? "");
  const [adresa, setAdresa] = useState(ruajtur?.adresa ?? "");
  const [nr, setNr] = useState(ruajtur?.nrPersonal ?? "");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  async function ruajTeDhenat() {
    if (duke) return;
    const t: TeDhenatPersonale = {
      shteti: shteti.trim() || null,
      adresa: adresa.trim() || null,
      nrPersonal: nr.replace(/\s+/g, "") || null,
    };
    if (t.shteti && t.shteti.length < 2) return setGabim("Shteti ka të paktën 2 shkronja, ose lëre bosh.");
    if (t.adresa && t.adresa.length < 5) return setGabim("Adresa ka të paktën 5 shkronja, ose lëre bosh.");
    if (t.nrPersonal && !/^[0-9]{10}$/.test(t.nrPersonal)) {
      return setGabim("Numri personal ka 10 shifra, ose lëre bosh.");
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await ruaj(t);
    setDuke(false);
    if (mesazh) setGabim(mesazh);
    else toast.sukses("U ruajt. Del në kontratat e vizitave të tua.");
  }

  return (
    <View style={styles.karta}>
      <Titulli />
      <Text style={styles.ndihme}>
        Opsionale. Kontrata i ka këto fusha për {roli === "klient" ? "klientin" : "Mikun"}; çka plotëson, e sheh vetëm
        pala tjetër e vizitës. Në prototip përdor vetëm të dhëna provë.
      </Text>
      {roli === "klient" ? (
        <Fusha
          etiketa="Shteti i vendbanimit"
          vlera={shteti}
          onNdrysho={setShteti}
          placeholder="p.sh. Gjermani"
          maks={60}
          onFocus={revealSoon}
        />
      ) : null}
      <Fusha
        etiketa="Adresa"
        vlera={adresa}
        onNdrysho={setAdresa}
        placeholder={roli === "klient" ? "Rruga, numri, qyteti" : "Rruga, numri, qyteti në Kosovë"}
        maks={150}
        onFocus={revealSoon}
      />
      <Fusha
        etiketa="Numri personal"
        vlera={nr}
        onNdrysho={setNr}
        placeholder="10 shifra"
        numerike
        maks={10}
        onFocus={revealSoon}
      />
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Pressable
        style={[styles.ruaj, duke && styles.disabled]}
        onPress={() => void ruajTeDhenat()}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.ruajTeksti}>Ruaj</Text>
            <UrezaIcon name="check" size={20} color={colors.white} strokeWidth={2.4} />
          </>
        )}
      </Pressable>
    </View>
  );
}

function Titulli() {
  return (
    <View style={styles.krye}>
      <View style={styles.kryeIkona}>
        <UrezaIcon name="user" size={20} color={colors.petrol} strokeWidth={2.2} />
      </View>
      <Text style={styles.titulli} accessibilityRole="header">
        Të dhënat për kontratë
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 20,
    gap: 12,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  titulli: { flex: 1, color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  ruaj: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ruajTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  disabled: { opacity: 0.6 },
});
