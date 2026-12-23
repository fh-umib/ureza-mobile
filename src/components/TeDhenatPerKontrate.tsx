import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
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
  const tx = useTekstet().teDhenatKontrate;
  const { dhenat, gati, ruaj } = useTeDhenatPersonale();
  if (!gati) {
    return (
      <View style={styles.karta}>
        <Titulli />
        <Text style={styles.ndihme}>{tx.kerkonSql}</Text>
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
  const tekstet = useTekstet();
  const tx = tekstet.teDhenatKontrate;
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
    if (t.shteti && t.shteti.length < 2) return setGabim(tx.gabimShteti);
    if (t.adresa && t.adresa.length < 5) return setGabim(tx.gabimAdresa);
    if (t.nrPersonal && !/^[0-9]{10}$/.test(t.nrPersonal)) {
      return setGabim(tx.gabimNr);
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await ruaj(t);
    setDuke(false);
    if (mesazh) setGabim(gabimi(tekstet, mesazh));
    else toast.sukses(tx.uRuajt);
  }

  return (
    <View style={styles.karta}>
      <Titulli />
      <Text style={styles.ndihme}>
        {tx.ndihme(roli)}
      </Text>
      {roli === "klient" ? (
        <Fusha
          etiketa={tx.shteti}
          vlera={shteti}
          onNdrysho={setShteti}
          placeholder={tx.shtetiShembull}
          maks={60}
          onFocus={revealSoon}
        />
      ) : null}
      <Fusha
        etiketa={tx.adresa}
        vlera={adresa}
        onNdrysho={setAdresa}
        placeholder={roli === "klient" ? tx.adresaKlienti : tx.adresaMiku}
        maks={150}
        onFocus={revealSoon}
      />
      <Fusha
        etiketa={tx.nrPersonal}
        vlera={nr}
        onNdrysho={setNr}
        placeholder={tx.nrShembull}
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
            <Text style={styles.ruajTeksti}>{tx.ruaj}</Text>
            <UrezaIcon name="check" size={20} color={colors.white} strokeWidth={2.4} />
          </>
        )}
      </Pressable>
    </View>
  );
}

function Titulli() {
  const titulli = useTekstet().teDhenatKontrate.titulli;
  return (
    <View style={styles.krye}>
      <View style={styles.kryeIkona}>
        <UrezaIcon name="user" size={20} color={colors.petrol} strokeWidth={2.2} />
      </View>
      <Text style={styles.titulli} accessibilityRole="header">
        {titulli}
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
