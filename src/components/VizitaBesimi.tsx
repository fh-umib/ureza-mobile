import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { colors, font, hija } from "@/constants/ureza";
import { useTekstet } from "@/i18n";
import { type NiveliPerKlientin } from "@/lib/niveli";
import { NIVELET, type NiveliIMikut } from "@/lib/puna";
import type { Statusi } from "@/lib/vizitat";

import { HapatEVizites } from "./HapatEVizites";
import { Ikona, type EmriIIkones } from "./Ikona";
import { StatusiChip } from "./StatusiChip";
import { UrezaIcon } from "./UrezaIcon";
import { NGJYRA_E_YJEVE } from "./Yjet";

// The top of a visit, in the order trust is built (like Papa, Honor, Uber): first WHO comes
// (the Miku, verified or not), then WHAT is happening now (one live sentence and the steps),
// then the PROOF (GPS, photos, voice), each opening the evidence.

function inicialet(emri: string): string {
  const fjalet = emri.trim().split(/\s+/).filter(Boolean);
  if (fjalet.length >= 2) return (fjalet[0][0] + fjalet[1][0]).toUpperCase();
  return (fjalet[0]?.[0] ?? "?").toUpperCase();
}

// Who comes to the property. Before a Miku accepts, the card says that one is being looked for.
// `niveli`: the Miku's level, stars and approved visits (supabase/niveli.sql), when known.
// One colour per level, the same order as the Miku's own ladder on Puna.
const NGJYRAT_E_NIVELIT: Record<NiveliIMikut, { bg: string; fg: string }> = {
  i_ri: { bg: colors.ikonaBg, fg: colors.petrol },
  i_besuar: { bg: colors.okBg, fg: colors.ok },
  i_shkelqyer: { bg: colors.kujdesBg, fg: colors.kujdes },
};

export function KartaEMikut({
  emri,
  verifikuar,
  niveli = null,
}: {
  emri: string | null;
  verifikuar: boolean | null;
  niveli?: NiveliPerKlientin | null;
}) {
  const t = useTekstet();
  // "Miku i besuar · 4,8 ★ (12) · 9 vizita", in the reader's language
  const niveliTekst = niveli
    ? `${t.nivelet[niveli.niveli].emri}${niveli.yjet !== null && niveli.vleresime > 0 ? ` · ${niveli.yjet.toFixed(1).replace(".", ",")} ★ (${niveli.vleresime})` : ""} · ${t.harta.vizita(niveli.miratuara)}`
    : null;
  if (!emri) {
    return (
      <View style={styles.karta} accessible accessibilityLabel={t.besimi.paMikuEtiketa}>
        <View style={[styles.avatar, styles.avatarBosh]}>
          <Ikona emri="koha" madhesia={26} ngjyra={colors.kujdes} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.etiketa}>{t.besimi.miku}</Text>
          <Text style={styles.emri}>{t.besimi.pretMiku}</Text>
          <Text style={styles.nen}>{t.besimi.vetemTeVerifikuar}</Text>
        </View>
      </View>
    );
  }
  return (
    <View
      style={styles.karta}
      accessible
      accessibilityLabel={t.besimi.mikuEtiketa(emri, !!verifikuar, niveliTekst)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarTeksti}>{inicialet(emri)}</Text>
        {verifikuar ? (
          <View style={styles.avatarShenja}>
            <Ikona emri="miratuar" madhesia={14} ngjyra={colors.white} />
          </View>
        ) : null}
      </View>
      <View style={styles.flex}>
        <Text style={styles.etiketa}>{t.besimi.mikuYt}</Text>
        <Text style={styles.emri} numberOfLines={1}>
          {emri}
        </Text>
        {verifikuar ? (
          <View style={styles.distinktiv}>
            <Ikona emri="miratuar" madhesia={13} ngjyra={colors.ok} />
            <Text style={styles.distinktivTeksti}>{t.besimi.verifikuarNgaUreza}</Text>
          </View>
        ) : null}
        {niveli ? (
          // the level as a coloured badge (icon + name), then the two numbers it rests on
          <View style={styles.niveliRresht}>
            <View style={[styles.distinktiv, styles.niveliDistinktiv, { backgroundColor: NGJYRAT_E_NIVELIT[niveli.niveli].bg }]}>
              <UrezaIcon
                name={NIVELET[niveli.niveli].ikona}
                size={13}
                color={NGJYRAT_E_NIVELIT[niveli.niveli].fg}
                fill={niveli.niveli === "i_shkelqyer" ? NGJYRAT_E_NIVELIT[niveli.niveli].fg : undefined}
                strokeWidth={2.4}
              />
              <Text style={[styles.distinktivTeksti, { color: NGJYRAT_E_NIVELIT[niveli.niveli].fg }]}>
                {t.nivelet[niveli.niveli].emri}
              </Text>
            </View>
            {niveli.yjet !== null && niveli.vleresime > 0 ? (
              <View style={styles.niveliNumri}>
                <UrezaIcon name="star" size={12} color={NGJYRA_E_YJEVE} fill={NGJYRA_E_YJEVE} />
                <Text style={styles.niveliNumriTeksti}>
                  {niveli.yjet.toFixed(1).replace(".", ",")} ({niveli.vleresime})
                </Text>
              </View>
            ) : null}
            <View style={styles.niveliNumri}>
              <UrezaIcon name="check" size={12} color={colors.ok} strokeWidth={2.8} />
              <Text style={styles.niveliNumriTeksti}>{t.harta.vizita(niveli.miratuara)}</Text>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// A small dot that breathes while the Miku is at the property; still for "reduce motion".
// The live dot (amber, pulsing unless Reduce motion is on): a visit happening now.
export function PikaEGjalle() {
  const paLevizje = useReducedMotion();
  const v = useSharedValue(1);
  useEffect(() => {
    if (paLevizje) return;
    v.value = withRepeat(withTiming(0.25, { duration: 900 }), -1, true);
  }, [paLevizje, v]);
  const stili = useAnimatedStyle(() => ({ opacity: v.value }));
  return (
    <View style={styles.pikaKuti}>
      <Animated.View style={[styles.pikaHalo, stili]} />
      <View style={styles.pika} />
    </View>
  );
}

// What is happening now: one sentence, the state chip, and the four steps.
export function StatusiIGjalle({ statusi, teksti }: { statusi: Statusi; teksti: string }) {
  const tani = statusi === "vizita";
  const t = useTekstet();
  return (
    <View style={styles.statusi}>
      <View style={styles.statusiKrye}>
        {tani ? <PikaEGjalle /> : null}
        <Text style={styles.etiketa}>{tani ? t.besimi.tani : t.besimi.gjendja}</Text>
        <View style={styles.flex} />
        <StatusiChip statusi={statusi} />
      </View>
      <Text style={styles.statusiTeksti} accessibilityLiveRegion="polite">
        {teksti}
      </Text>
      <View style={styles.hapat}>
        <HapatEVizites statusi={statusi} />
      </View>
    </View>
  );
}

const IKONAT_E_DESHMIVE: EmriIIkones[] = ["gps", "foto", "ze"];

// The three proofs. Once sent, each tile opens the evidence; before that they show what will come.
export function DeshmiteShkurt({ gati, onHap }: { gati: boolean; onHap: () => void }) {
  const t = useTekstet();
  const DESHMITE = t.besimi.pllakat.map((d, i) => ({ ...d, ikona: IKONAT_E_DESHMIVE[i] }));
  return (
    <View style={styles.deshmiteKarta}>
      <View style={styles.deshmiteKrye}>
        <Text style={styles.deshmiteTitulli}>{t.besimi.deshmite}</Text>
        {gati ? (
          <Pressable onPress={onHap} style={styles.lidhja} accessibilityRole="link" accessibilityLabel={t.besimi.shikoDeshmite}>
            <Text style={styles.lidhjaTeksti}>{t.besimi.shiko}</Text>
            <Ikona emri="shigjeta" madhesia={14} ngjyra={colors.petrol} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.pllakat}>
        {DESHMITE.map((d) => (
          <Pressable
            key={d.emri}
            onPress={gati ? onHap : undefined}
            disabled={!gati}
            style={({ pressed }) => [styles.pllaka, !gati && styles.pllakaPritje, pressed && styles.shtypur]}
            accessibilityRole={gati ? "button" : undefined}
            accessibilityLabel={gati ? t.besimi.hapDeshmine(d.emri) : t.besimi.vjenPas(d.emri)}
          >
            <View style={[styles.pllakaIkona, gati ? styles.pllakaIkonaGati : null]}>
              <Ikona emri={d.ikona} madhesia={20} ngjyra={gati ? colors.white : colors.textSecondary} />
            </View>
            <Text style={styles.pllakaEmri}>{d.emri}</Text>
            <Text style={styles.pllakaNen}>{gati ? d.nen : t.besimi.pasVizites}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  etiketa: { color: colors.teal, fontSize: 12, lineHeight: 15, fontFamily: font.w800, letterSpacing: 1.4 },

  // the Miku
  karta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    ...hija.karta,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.petrol,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBosh: { backgroundColor: colors.kujdesBg },
  avatarTeksti: { color: colors.white, fontSize: 26, fontFamily: font.w800 },
  avatarShenja: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.ok,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  emri: { color: colors.ink, fontSize: 20, lineHeight: 25, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  distinktiv: {
    alignSelf: "flex-start",
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 26,
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 13,
    backgroundColor: colors.okBg,
  },
  niveliRresht: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 2, marginTop: 4 },
  niveliDistinktiv: { marginTop: 0 },
  niveliNumri: { flexDirection: "row", alignItems: "center", gap: 3 },
  niveliNumriTeksti: { color: colors.ink, fontSize: 12, fontFamily: font.w800 },
  distinktivTeksti: { color: colors.ok, fontSize: 12, fontFamily: font.w800 },

  // live state
  statusi: { backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 10, ...hija.karta },
  statusiKrye: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusiTeksti: { color: colors.ink, fontSize: 16, lineHeight: 25, fontFamily: font.w600 },
  hapat: { marginTop: 4 },
  pikaKuti: { width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  pikaHalo: { position: "absolute", width: 14, height: 14, borderRadius: 7, backgroundColor: colors.amber },
  pika: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.kujdes },

  // proofs
  deshmiteKarta: { backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 12, ...hija.karta },
  deshmiteKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  deshmiteTitulli: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  lidhja: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 44 },
  lidhjaTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  pllakat: { flexDirection: "row", gap: 10 },
  pllaka: {
    flex: 1,
    minHeight: 104,
    borderRadius: 18,
    padding: 12,
    gap: 2,
    backgroundColor: colors.ikonaBg,
  },
  pllakaPritje: { backgroundColor: colors.background },
  pllakaIkona: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  pllakaIkonaGati: { backgroundColor: colors.petrol },
  pllakaEmri: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  pllakaNen: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w600 },
});
