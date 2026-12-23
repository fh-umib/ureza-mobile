import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { UrezaIcon } from "@/components/UrezaIcon";
import { colors, font } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import { mesazhiIGabimit, PA_LIDHJE } from "@/lib/lexo";
import { useSesioni } from "@/lib/sesioni";
import { supabase } from "@/lib/supabase";

// "Detyrat": the user's to-do list for their properties (what needs to be done and where),
// kept in the `tasks` table. Row Level Security shows each user only their own tasks.
type Statusi = "pending" | "completed";
type Detyra = { id: string; title: string; location: string; status: Statusi };

export default function Detyrat() {
  const router = useRouter();
  const tx = useTekstet().detyratFaqja;

  return (
    <EkraniMeHero
      kicker={tx.kicker}
      title={tx.titulli}
      subtitle={tx.nentitulli}
      kthehu={{ etiketa: tx.mbrapa, onPress: () => router.back() }}
    >
      <Lista />
    </EkraniMeHero>
  );
}

function Lista() {
  const tekstet = useTekstet();
  const tx = tekstet.detyratFaqja;
  const revealSoon = useRevealOnFocus();
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;

  const [detyrat, setDetyrat] = useState<Detyra[] | null>(null); // null = loading
  const [gabimNgarkimi, setGabimNgarkimi] = useState<string | null>(null);
  const [titulli, setTitulli] = useState("");
  const [vendi, setVendi] = useState("");
  const [fokus, setFokus] = useState<"titulli" | "vendi" | null>(null);
  const [duke, setDuke] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);

  const ngarko = useCallback(async () => {
    setGabimNgarkimi(null);
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, location, status")
        .order("created_at", { ascending: false });
      if (error) {
        setGabimNgarkimi(mesazhiIGabimit(error));
        setDetyrat((d) => d ?? []);
        return;
      }
      setDetyrat((data ?? []) as Detyra[]);
    } catch {
      setGabimNgarkimi(PA_LIDHJE);
      setDetyrat((d) => d ?? []);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a load: the rows arrive after an await
    void ngarko();
  }, [ngarko, uid]);

  async function shto() {
    const t = titulli.trim();
    const v = vendi.trim();
    if (t.length < 2 || v.length < 2) {
      setMesazhi(tx.shkruaj);
      return;
    }
    setDuke(true);
    setMesazhi(null);
    try {
      // the database gives the new row its id, owner and date
      const { error } = await supabase.from("tasks").insert({ title: t, location: v, status: "pending" });
      if (error) {
        setMesazhi(mesazhiIGabimit(error));
        return;
      }
      setTitulli("");
      setVendi("");
      await ngarko();
    } catch {
      setMesazhi(PA_LIDHJE);
    } finally {
      setDuke(false);
    }
  }

  // The screen changes at once; if saving fails the status goes back and the reason is shown.
  async function ndrysho(d: Detyra) {
    const tjeter: Statusi = d.status === "pending" ? "completed" : "pending";
    setMesazhi(null);
    setDetyrat((lista) => (lista ?? []).map((x) => (x.id === d.id ? { ...x, status: tjeter } : x)));
    let arsyeja: string | null = null;
    try {
      const { data, error } = await supabase.from("tasks").update({ status: tjeter }).eq("id", d.id).select("id");
      if (error) arsyeja = mesazhiIGabimit(error);
      else if (!data || data.length === 0) arsyeja = tx.nukULejua;
    } catch {
      arsyeja = PA_LIDHJE;
    }
    if (arsyeja) {
      setDetyrat((lista) => (lista ?? []).map((x) => (x.id === d.id ? { ...x, status: d.status } : x)));
      setMesazhi(tx.nukURuajt(gabimi(tekstet, arsyeja)));
    }
  }

  const lista = detyrat ?? [];
  const perfunduara = lista.filter((d) => d.status === "completed").length;

  return (
    <>
      <View style={styles.forma}>
        <Text style={styles.formaTitulli}>{tx.shto}</Text>
        <TextInput
          style={[styles.input, fokus === "titulli" && styles.inputFokus]}
          value={titulli}
          onChangeText={setTitulli}
          onFocus={() => {
            setFokus("titulli");
            revealSoon();
          }}
          onBlur={() => setFokus(null)}
          placeholder={tx.titulliShembull}
          placeholderTextColor="#8FA3AC"
          maxLength={80}
          returnKeyType="next"
          accessibilityLabel={tx.titulliEtiketa}
        />
        <TextInput
          style={[styles.input, fokus === "vendi" && styles.inputFokus]}
          value={vendi}
          onChangeText={setVendi}
          onFocus={() => {
            setFokus("vendi");
            revealSoon();
          }}
          onBlur={() => setFokus(null)}
          placeholder={tx.vendiShembull}
          placeholderTextColor="#8FA3AC"
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={shto}
          accessibilityLabel={tx.vendiEtiketa}
        />
        {mesazhi ? <Text style={styles.gabim}>{gabimi(tekstet, mesazhi)}</Text> : null}
        <Pressable style={[styles.primary, duke && styles.disabled]} onPress={shto} disabled={duke} accessibilityRole="button">
          {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>{tx.shtoDetyren}</Text>}
        </Pressable>
      </View>

      {detyrat === null ? <ActivityIndicator color={colors.petrol} /> : null}

      {gabimNgarkimi ? (
        <View style={styles.bosh}>
          <Text style={styles.boshTitle}>{tx.nukUNgarkuan}</Text>
          <Text style={styles.boshText}>{gabimi(tekstet, gabimNgarkimi)}</Text>
          <Pressable style={styles.dytesor} onPress={() => void ngarko()} accessibilityRole="button">
            <Text style={styles.dytesorText}>{tekstet.paLidhje.provo}</Text>
          </Pressable>
        </View>
      ) : null}

      {detyrat !== null && !gabimNgarkimi && lista.length === 0 ? (
        <View style={styles.bosh}>
          <Text style={styles.boshTitle}>{tx.boshTitulli}</Text>
          <Text style={styles.boshText}>{tx.boshTeksti}</Text>
        </View>
      ) : null}

      {lista.length > 0 ? (
        <Text style={styles.permbledhja}>
          {tx.permbledhja(lista.length, perfunduara)}
        </Text>
      ) : null}

      {lista.map((d) => {
        const eBere = d.status === "completed";
        return (
          <Pressable
            key={d.id}
            style={styles.rreshti}
            onPress={() => void ndrysho(d)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: eBere }}
            accessibilityLabel={`${d.title}, ${d.location}`}
            accessibilityHint={tx.ndryshoStatusin}
          >
            <View style={[styles.kutia, eBere && styles.kutiaBere]}>
              {eBere ? <UrezaIcon name="check" size={18} color={colors.white} strokeWidth={3} /> : null}
            </View>
            <View style={styles.tekst}>
              <Text style={[styles.titulli, eBere && styles.titulliBere]}>{d.title}</Text>
              <View style={styles.vendiRresht}>
                <UrezaIcon name="pin" size={16} color={colors.textSecondary} />
                <Text style={styles.vendi}>{d.location}</Text>
              </View>
              <View style={[styles.chip, eBere ? styles.chipBere : styles.chipPritje]}>
                <UrezaIcon
                  name={eBere ? "check" : "clock"}
                  size={14}
                  color={eBere ? colors.ok : colors.kujdes}
                  strokeWidth={2.4}
                />
                <Text style={[styles.chipText, { color: eBere ? colors.ok : colors.kujdes }]}>
                  {eBere ? tx.perfunduar : tx.nePritje}
                </Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  forma: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 12 },
  formaTitulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  input: {
    height: 56,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: { height: 56, borderRadius: 16, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  bosh: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 4, borderWidth: 1, borderColor: "#E3EAF0" },
  boshTitle: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  boshText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  permbledhja: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w700 },
  rreshti: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E3EAF0",
    padding: 16,
  },
  kutia: {
    width: 28,
    height: 28,
    marginTop: 2,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  kutiaBere: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  tekst: { flex: 1, gap: 4 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  titulliBere: { color: colors.textSecondary, textDecorationLine: "line-through" },
  vendiRresht: { flexDirection: "row", alignItems: "center", gap: 4 },
  vendi: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  chip: {
    alignSelf: "flex-start",
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  chipPritje: { backgroundColor: colors.kujdesBg },
  chipBere: { backgroundColor: colors.okBg },
  chipText: { fontSize: 12, fontFamily: font.w700 },
});
