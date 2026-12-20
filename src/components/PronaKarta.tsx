import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useTekstet } from "@/i18n";
import type { Lloji, Prona } from "@/lib/pronat";
import { dataNeTekst, dataNgaTekst, STATUSET, type Vizita } from "@/lib/vizitat";

import { Ikona, type EmriIIkones } from "./Ikona";
import { FotoEPrones } from "./FotoEPrones";
import { UrezaIcon, type IconName } from "./UrezaIcon";

// A property card on Pronat: the picture across the top with the kind and GPS as badges; then
// the name, the place and how fresh the last check is (or the visit in progress); at the bottom
// the visits (to the history) and a clear request button.

export const LLOJET_E_PRONES: Record<Lloji, { emri: string; ikona: IconName }> = {
  shtepi: { emri: "Shtëpi", ikona: "home" },
  prindert: { emri: "Prindërit", ikona: "heart" },
  toke: { emri: "Tokë", ikona: "map" },
};

const IKONA_E_LLOJIT: Record<Lloji, EmriIIkones> = { shtepi: "shtepi", prindert: "prindert", toke: "toke" };

const DITE_FRESKE = 45;
const DITA_MS = 24 * 60 * 60 * 1000;

// Days since the last visit of a property up to today (null when never visited).
export function ditePara(pronaId: string, vizitat: Vizita[]): number | null {
  const sot = dataNgaTekst(dataNeTekst(new Date())).getTime();
  const data = vizitat
    .filter((v) => v.pronaId === pronaId && dataNgaTekst(v.data).getTime() <= sot)
    .map((v) => dataNgaTekst(v.data).getTime());
  return data.length ? Math.round((sot - Math.max(...data)) / DITA_MS) : null;
}

export function PronaKarta({
  prona,
  vizita,
  ditePara,
  aktive,
  onKerko,
  onHistoria,
  onFoto,
  onUdhezime,
  ndricuar = false,
}: {
  prona: Prona;
  vizita: number; // how many visits this property has had
  ditePara: number | null; // days since the last visit up to today; null when never
  aktive: Vizita | null; // a visit not finished yet
  onKerko: () => void;
  onHistoria: () => void;
  onFoto?: () => void; // the owner adds or changes the property's own photo
  onUdhezime?: () => void; // the owner writes the key, emergency contact and limit (supabase/udhezimet.sql)
  ndricuar?: boolean; // a petrol frame for a moment, when the card was opened from Ballina
}) {
  const t = useTekstet();
  const lloji = LLOJET_E_PRONES[prona.lloji];

  return (
    <View style={styles.karta}>
      {/* the picture is the card's face: the kind and the GPS state sit on it as small badges */}
      <View style={styles.foto}>
        <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto ?? prona.fotoEVizites} />
        <View style={[styles.distinktiv, styles.distinktivMajtas]}>
          <Ikona emri={IKONA_E_LLOJIT[prona.lloji]} madhesia={13} ngjyra={colors.white} />
          <Text style={styles.distinktivTeksti}>{t.llojetEPrones[prona.lloji] ?? lloji.emri}</Text>
        </View>
        {prona.koordinatat ? (
          <View
            style={[styles.distinktiv, styles.distinktivDjathtas]}
            accessible
            accessibilityLabel={t.pronat.gpsEtiketa}
          >
            <Ikona emri="gps" madhesia={13} ngjyra={colors.letra} />
            <Text style={[styles.distinktivTeksti, { color: colors.letra }]}>GPS</Text>
          </View>
        ) : null}
        {/* the owner's photo: a small frosted "Ndrysho" in the corner when there is one, so the
            photo stays visible; without one, a soft invitation along the bottom of the picture */}
        {onFoto && prona.foto ? (
          <Pressable
            style={({ pressed }) => [styles.ndryshoKuti, pressed && styles.shtypur]}
            onPress={onFoto}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Ndrysho foton e ${prona.emri}`}
          >
            <BlurView intensity={40} tint="dark" style={styles.ndrysho}>
              <UrezaIcon name="camera" size={15} color={colors.white} strokeWidth={2.3} />
              <Text style={styles.distinktivTeksti}>{t.pronat.ndrysho}</Text>
            </BlurView>
          </Pressable>
        ) : null}
        {onFoto && !prona.foto ? (
          <Pressable
            style={({ pressed }) => [styles.ftesa, pressed && styles.ftesaShtypur]}
            onPress={onFoto}
            accessibilityRole="button"
            accessibilityLabel={t.pronat.shtoFotoEtiketa(prona.emri)}
          >
            <LinearGradient colors={["rgba(11,37,48,0)", "rgba(11,37,48,0.78)"]} style={styles.ftesaSfondi} />
            <View style={styles.ftesaIkona}>
              <UrezaIcon name="plus" size={16} color={colors.ink} strokeWidth={2.8} />
            </View>
            <View style={styles.ftesaTekst}>
              <Text style={styles.ftesaTitulli}>{t.pronat.shtoFoto}</Text>
              <Text style={styles.ftesaNen}>{t.pronat.shembull}</Text>
            </View>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.trupi}>
        <Text style={styles.emri} numberOfLines={2}>
          {prona.emri}
        </Text>
        <View style={styles.meta}>
          <UrezaIcon name="pin" size={14} color={colors.textSecondary} strokeWidth={2.2} />
          <Text style={styles.metaTeksti} numberOfLines={1}>
            {prona.vendi}
          </Text>
        </View>
        {aktive ? <ChipiAktiv vizita={aktive} /> : <ChipiIFreskise dite={ditePara} />}
        {onUdhezime ? (
          <Pressable
            style={({ pressed }) => [styles.meta, styles.udhezime, pressed && styles.shtypur]}
            onPress={onUdhezime}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t.pronat.udhezimeEtiketa(prona.emri)}
          >
            <View style={styles.udhezimeIkona}>
              <UrezaIcon name="key" size={13} color={colors.petrol} strokeWidth={2.4} />
            </View>
            <Text style={styles.udhezimeTeksti}>{t.pronat.udhezime}</Text>
            <UrezaIcon name="chevron" size={14} color={colors.petrol} strokeWidth={2.6} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.fund}>
        <Pressable
          style={({ pressed }) => [styles.historia, pressed && styles.shtypur]}
          onPress={onHistoria}
          accessibilityRole="button"
          accessibilityLabel={t.pronat.vizitaEtiketa(vizita)}
        >
          <Ikona emri="historia" madhesia={16} ngjyra={colors.petrol} />
          <Text style={styles.historiaTeksti}>{t.pronat.vizita(vizita)}</Text>
          <Ikona emri="shigjeta" madhesia={14} ngjyra={colors.petrol} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.kerko, pressed && styles.shtypur]}
          onPress={onKerko}
          accessibilityRole="button"
          accessibilityLabel={t.pronat.kerkoEtiketa(prona.emri)}
        >
          <Text style={styles.kerkoTeksti}>{t.pronat.kerko}</Text>
          <UrezaIcon name="arrow" size={16} color={colors.white} strokeWidth={2.6} />
        </Pressable>
      </View>
      {ndricuar ? <View style={styles.ndricimi} pointerEvents="none" /> : null}
    </View>
  );
}

// Three figures above the cards: how many properties, how many have an exact GPS position, and
// how many need a check (no visit for more than DITE_FRESKE days, or never).
export function ShifratEPronave({
  gjithsej,
  meGps,
  kerkojneKontroll,
}: {
  gjithsej: number;
  meGps: number;
  kerkojneKontroll: number;
}) {
  const kujdes = kerkojneKontroll > 0;
  const t = useTekstet();
  return (
    <View style={styles.shifrat}>
      <Shifra ikona="houses" vlera={String(gjithsej)} etiketa={t.pronat.shifraProna(gjithsej)} />
      <Shifra ikona="pin" vlera={`${meGps}/${gjithsej}`} etiketa={t.pronat.shifraMeGps} />
      <Shifra
        ikona={kujdes ? "warning" : "check"}
        vlera={String(kerkojneKontroll)}
        etiketa={t.pronat.shifraKerkojneKontroll}
        ngjyra={kujdes ? { bg: colors.kujdesBg, fg: colors.kujdes } : undefined}
      />
    </View>
  );
}

function Shifra({
  ikona,
  vlera,
  etiketa,
  ngjyra,
}: {
  ikona: IconName;
  vlera: string;
  etiketa: string;
  ngjyra?: { bg: string; fg: string };
}) {
  return (
    <View style={styles.shifra} accessible accessibilityLabel={`${etiketa}: ${vlera}`}>
      <View style={[styles.shifraIkona, ngjyra && { backgroundColor: ngjyra.bg }]}>
        <UrezaIcon name={ikona} size={18} color={ngjyra?.fg ?? colors.petrol} strokeWidth={2.2} />
      </View>
      <Text style={styles.shifraVlera}>{vlera}</Text>
      <Text style={styles.shifraEtiketa}>{etiketa}</Text>
    </View>
  );
}

export function ChipiIFreskise({ dite }: { dite: number | null }) {
  const mire = dite !== null && dite <= DITE_FRESKE;
  const teksti = useTekstet().pronat.freskia(dite);
  return (
    <View style={[styles.chip, { backgroundColor: mire ? colors.okBg : colors.kujdesBg }]}>
      <UrezaIcon name={mire ? "check" : "warning"} size={13} color={mire ? colors.ok : colors.kujdes} strokeWidth={2.6} />
      <Text style={[styles.chipTeksti, { color: mire ? colors.ok : colors.kujdes }]} numberOfLines={1}>
        {teksti}
      </Text>
    </View>
  );
}

function ChipiAktiv({ vizita }: { vizita: Vizita }) {
  const s = STATUSET[vizita.statusi];
  const t = useTekstet();
  return (
    <View style={[styles.chip, { backgroundColor: s.bg }]}>
      <UrezaIcon name={s.icon} size={13} color={s.fg} strokeWidth={2.6} />
      <Text style={[styles.chipTeksti, { color: s.fg }]} numberOfLines={1}>
        {t.pronat.vizitaAktive(t.statuset[vizita.statusi] ?? s.emri)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shifrat: { flexDirection: "row", gap: 10 },
  shifra: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    gap: 2,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  shifraIkona: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  shifraVlera: { color: colors.ink, fontSize: 26, lineHeight: 34, fontFamily: font.w800 },
  shifraEtiketa: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w600 },
  shtypur: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  karta: {
    backgroundColor: colors.white,
    borderRadius: 22,
    overflow: "hidden",
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 16,
    elevation: 3,
  },
  ndricimi: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: colors.petrol,
  },
  // the picture across the whole card; the drawings are 4:3 and are cropped from the middle
  foto: { height: 150 },
  distinktiv: {
    position: "absolute",
    top: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(14,47,60,0.72)",
  },
  distinktivMajtas: { left: 12 },
  distinktivDjathtas: { right: 12 },
  ndryshoKuti: { position: "absolute", right: 10, bottom: 10, borderRadius: 19, overflow: "hidden" },
  ndrysho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    backgroundColor: "rgba(14,47,60,0.35)",
  },
  ftesa: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 64,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 22,
  },
  ftesaShtypur: { opacity: 0.9 },
  ftesaSfondi: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  ftesaIkona: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.amber,
    alignItems: "center",
    justifyContent: "center",
  },
  ftesaTekst: { flex: 1, minWidth: 0 },
  ftesaTitulli: { color: colors.white, fontSize: 14, lineHeight: 18, fontFamily: font.w800 },
  ftesaNen: { color: "rgba(255,255,255,0.82)", fontSize: 12, lineHeight: 16, fontFamily: font.w600 },
  distinktivTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.3 },
  trupi: { paddingHorizontal: 16, paddingTop: 14, gap: 6, alignItems: "flex-start" },
  emri: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
  udhezime: {
    minHeight: 36,
    paddingLeft: 4,
    paddingRight: 10,
    borderRadius: 18,
    backgroundColor: colors.ikonaBg,
    gap: 6,
  },
  udhezimeIkona: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  udhezimeTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  metaTeksti: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600, flexShrink: 1 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    marginTop: 2,
    maxWidth: "100%",
  },
  chipTeksti: { fontSize: 12, fontFamily: font.w700, flexShrink: 1 },
  fund: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    marginHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  historia: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  historiaTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  kerko: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  kerkoTeksti: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
});
