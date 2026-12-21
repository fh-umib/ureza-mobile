import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { colors, font, rrezja } from "@/constants/ureza";
import { useKeyboardHeight } from "@/hooks/use-keyboard-height";
import { dataMeOre, dataShkurt, useTekstet, type Tekstet } from "@/i18n";
import { MESAZHI_MAX, duketSekret, kaBisede, useBiseda, type Ana, type Mesazhi } from "@/lib/biseda";
import { useDhenat } from "@/lib/dhenat";
import { kerkoLejen } from "@/lib/pajisja";
import { useProfili } from "@/lib/profili";
import { dataNeTekst, oraNeTekst } from "@/lib/vizitat";

// The chat of one visit (supabase/biseda.sql): only its client and its Miku write, an admin reads it
// when the report is disputed. After it closes it can only be read.
export default function Biseda() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tx = useTekstet();
  const t = tx.biseda;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vizitat, pronat, burimiVizitat } = useDhenat();
  const { profili } = useProfili();
  const roli = profili?.roli ?? "klient";
  const eAdmin = roli === "admin";
  const vizita = vizitat.find((v) => v.id === id);
  const lejohet = !!vizita && kaBisede(vizita, eAdmin);
  const biseda = useBiseda(lejohet ? id : null);
  const imja: Ana | null = eAdmin ? null : roli === "miku" ? "miku" : "klient";
  const prona = vizita ? pronat.find((p) => p.id === vizita.pronaId) : undefined;
  const titulli = eAdmin ? t.titulliAdmin : roli === "miku" ? t.klienti : (vizita?.mikuEmri ?? t.miku);

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <View style={[styles.koka, { paddingTop: insets.top + 8 }]}>
        <Pressable
          style={({ pressed }) => [styles.kthehu, pressed && styles.shtypur]}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={tx.vizita.mbrapa}
        >
          <UrezaIcon name="back" size={20} color={colors.white} strokeWidth={2.4} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.titulli} numberOfLines={1} accessibilityRole="header">
            {titulli}
          </Text>
          {vizita ? (
            <Text style={styles.nentitulli} numberOfLines={1}>
              {`${prona?.emri ?? tx.vizita.prona} · ${dataShkurt(tx, vizita.data)}`}
            </Text>
          ) : null}
        </View>
      </View>

      {!lejohet ? (
        burimiVizitat === "duke_ngarkuar" ? (
          <ActivityIndicator style={styles.pritje} color={colors.petrol} />
        ) : (
          <View style={styles.bosh}>
            <GjendjaBosh ikona="chat" titulli={t.nukKa} teksti={t.nukKaTeksti} />
          </View>
        )
      ) : biseda.burimi === "duke_ngarkuar" ? (
        <ActivityIndicator style={styles.pritje} color={colors.petrol} />
      ) : biseda.burimi !== "ok" ? (
        <View style={styles.bosh}>
          <GjendjaBosh
            toni="gabim"
            titulli={biseda.burimi === "pa_lidhje" ? tx.paLidhje.titulli : t.mungon}
            teksti={biseda.burimi === "pa_lidhje" ? tx.paLidhje.teksti : t.mungonTeksti}
            veprimi={{ etiketa: tx.paLidhje.provo, onPress: () => void biseda.rifresko() }}
          />
        </View>
      ) : (
        <>
          <FlatList
            style={styles.flex}
            // `inverted` keeps the newest message at the bottom; an empty list is drawn upright
            inverted={biseda.mesazhet.length > 0}
            data={biseda.mesazhet}
            keyExtractor={(m) => m.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.lista}
            renderItem={({ item, index }) => (
              <Flluska t={tx} mesazhi={item} para={biseda.mesazhet[index + 1]} imja={imja} />
            )}
            ListEmptyComponent={<Text style={styles.boshTeksti}>{eAdmin ? t.boshAdmin : t.bosh}</Text>}
            ListFooterComponent={<Text style={styles.rregulli}>{t.rregulli}</Text>}
          />
          {eAdmin ? (
            <Shirit teksti={t.vetemLexim} />
          ) : biseda.hapur ? (
            <Shkruaj
              dergo={biseda.dergo}
              mbyllet={biseda.mbylletAt ? t.mbylletMe(dataMeOre(tx, biseda.mbylletAt)) : null}
            />
          ) : (
            <Shirit teksti={t.mbyllur} />
          )}
        </>
      )}
    </KeyboardAvoidingView>
  );
}

// One message. The day is written above the first message of each day. The admin sees both sides by
// name (the Miku on the right); the others see their own on the right.
function Flluska({ t, mesazhi, para, imja }: { t: Tekstet; mesazhi: Mesazhi; para?: Mesazhi; imja: Ana | null }) {
  const djathtas = mesazhi.nga === (imja ?? "miku");
  const dita = dataNeTekst(new Date(mesazhi.krijuarAt));
  const diteERe = !para || dataNeTekst(new Date(para.krijuarAt)) !== dita;
  const kush = mesazhi.nga === imja ? t.biseda.ti : mesazhi.nga === "miku" ? t.biseda.miku : t.biseda.klienti;
  const ora = oraNeTekst(mesazhi.krijuarAt);
  return (
    <View>
      {diteERe ? <Text style={styles.dita}>{dataShkurt(t, dita)}</Text> : null}
      <View
        style={[styles.flluska, djathtas ? styles.djathtas : styles.majtas]}
        accessible
        accessibilityLabel={`${kush}, ${ora}: ${mesazhi.teksti}`}
      >
        {imja === null ? <Text style={[styles.kush, djathtas && styles.oraImja]}>{kush}</Text> : null}
        <Text style={[styles.teksti, djathtas && styles.tekstiImja]} selectable>
          {mesazhi.teksti}
        </Text>
        <Text style={[styles.ora, djathtas && styles.oraImja]}>
          {ora}
          {mesazhi.nga === imja && mesazhi.lexuarAt ? ` · ${t.biseda.lexuar}` : ""}
        </Text>
      </View>
    </View>
  );
}

function Shkruaj({
  dergo,
  mbyllet,
}: {
  dergo: ReturnType<typeof useBiseda>["dergo"];
  mbyllet: string | null;
}) {
  const tx = useTekstet();
  const t = tx.biseda;
  const pyetur = useRef(false);
  const insets = useSafeAreaInsets();
  const meTastiere = useKeyboardHeight() > 0;
  const [teksti, setTeksti] = useState("");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const gati = teksti.trim().length > 0 && !duke;

  async function nis() {
    if (!gati) return;
    const derguar = teksti;
    setDuke(true);
    setGabim(null);
    setTeksti(""); // the field stays open: what is typed while sending is the next message
    const g = await dergo(derguar);
    setDuke(false);
    if (g) {
      setGabim(t.gabimet[g]);
      setTeksti((tani) => (tani ? `${derguar} ${tani}` : derguar).slice(0, MESAZHI_MAX)); // back, to try again
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    void Haptics.selectionAsync();
    // whoever writes waits for an answer: a good moment to allow notifications (the phone asks once)
    if (!pyetur.current) {
      pyetur.current = true;
      void kerkoLejen(tx.njoftimet.kanali);
    }
  }

  return (
    <View style={[styles.shkruaj, { paddingBottom: meTastiere ? 10 : insets.bottom + 10 }]}>
      {duketSekret(teksti) ? (
        <View style={styles.kujdes} accessibilityRole="alert">
          <UrezaIcon name="warning" size={16} color={colors.kujdes} strokeWidth={2.4} />
          <Text style={styles.kujdesTeksti}>{t.kujdesKod}</Text>
        </View>
      ) : null}
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      {mbyllet ? <Text style={styles.mbyllet}>{mbyllet}</Text> : null}
      <View style={styles.rreshti}>
        <TextInput
          style={styles.fusha}
          value={teksti}
          onChangeText={setTeksti}
          placeholder={t.shkruaj}
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={MESAZHI_MAX}
          accessibilityLabel={t.shkruaj}
        />
        <Pressable
          style={({ pressed }) => [styles.dergo, !gati && styles.joGati, pressed && styles.shtypur]}
          onPress={() => void nis()}
          disabled={!gati}
          accessibilityRole="button"
          accessibilityLabel={t.dergo}
          accessibilityState={{ disabled: !gati, busy: duke }}
        >
          {duke ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.6} />
          )}
        </Pressable>
      </View>
      {teksti.length > MESAZHI_MAX - 100 ? (
        <Text style={styles.mbyllet}>
          {teksti.length}/{MESAZHI_MAX}
        </Text>
      ) : null}
    </View>
  );
}

function Shirit({ teksti }: { teksti: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.shirit, { paddingBottom: insets.bottom + 14 }]}>
      <UrezaIcon name="lock" size={16} color={colors.textSecondary} strokeWidth={2.2} />
      <Text style={styles.shiritTeksti}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  shtypur: { opacity: 0.8 },
  koka: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.petrol,
  },
  kthehu: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  titulli: { color: colors.white, fontSize: 20, lineHeight: 25, fontFamily: font.serif700 },
  nentitulli: { color: colors.onHeroText, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  pritje: { marginTop: 40 },
  bosh: { padding: 20 },
  lista: { padding: 16, gap: 8 },
  boshTeksti: {
    paddingTop: 24,
    paddingHorizontal: 12,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    fontFamily: font.w500,
  },
  rregulli: {
    paddingBottom: 8,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    fontFamily: font.w500,
  },
  dita: { paddingVertical: 8, color: colors.textSecondary, fontSize: 12, textAlign: "center", fontFamily: font.w700 },
  flluska: { maxWidth: "82%", borderRadius: rrezja.kartaVogel, paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  majtas: { alignSelf: "flex-start", backgroundColor: colors.white, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.line },
  djathtas: { alignSelf: "flex-end", backgroundColor: colors.petrol, borderBottomRightRadius: 4 },
  kush: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  teksti: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  tekstiImja: { color: colors.white },
  ora: { alignSelf: "flex-end", color: colors.textSecondary, fontSize: 12, fontFamily: font.w500 },
  oraImja: { color: colors.onHeroText },
  shkruaj: {
    paddingTop: 10,
    paddingHorizontal: 12,
    gap: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  rreshti: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  fusha: {
    flex: 1,
    minHeight: 48,
    maxHeight: 130,
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    color: colors.ink,
    fontSize: 16,
    fontFamily: font.w500,
  },
  dergo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.petrol,
  },
  joGati: { opacity: 0.4 },
  kujdes: { flexDirection: "row", gap: 8, padding: 10, borderRadius: rrezja.ikona, backgroundColor: colors.kujdesBg },
  kujdesTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, lineHeight: 19, fontFamily: font.w600 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 19, fontFamily: font.w700 },
  mbyllet: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, fontFamily: font.w500 },
  shirit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 14,
    paddingHorizontal: 18,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  shiritTeksti: { flex: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w600 },
});
