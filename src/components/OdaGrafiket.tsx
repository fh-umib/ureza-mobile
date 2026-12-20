import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useTekstet } from "@/i18n";

import { UrezaIcon, type IconName } from "./UrezaIcon";

// The charts of Oda (the client's history): a status bar, visits per month by kind, and how
// recently each property was visited. Colours: the two kinds of visit are a validated pair
// (blue and ochre, colour-blind safe); states use the status colours, always with an icon and a word.

export const NGJYRA_INSPEKTIM = "#0A7FA0";
export const NGJYRA_KUJDES = "#B87B14";
const GJURMA = "#E3EDF0"; // empty track
const BOSHLLEKU = 2; // white gap between touching marks

// ---------------------------------------------------------------------------------------------
// Status bar: one bar split by state (approved, in progress, disputed), with a legend below.

export type PjesaEStatusit = { emri: string; numri: number; ngjyra: string; ikona: IconName };

export function ShiritiIStatuseve({ pjeset }: { pjeset: PjesaEStatusit[] }) {
  const gjithsej = pjeset.reduce((s, p) => s + p.numri, 0);
  const teDukshme = pjeset.filter((p) => p.numri > 0);
  return (
    <View
      style={styles.statusi}
      accessible
      accessibilityLabel={pjeset.map((p) => `${p.emri}: ${p.numri}`).join(", ")}
    >
      <View style={styles.shiriti}>
        {gjithsej === 0 ? (
          <View style={[styles.segmenti, { flex: 1, backgroundColor: GJURMA }]} />
        ) : (
          teDukshme.map((p, i) => (
            <View
              key={p.emri}
              style={[
                styles.segmenti,
                { flex: p.numri, backgroundColor: p.ngjyra },
                i > 0 && { marginLeft: BOSHLLEKU },
              ]}
            />
          ))
        )}
      </View>
      <View style={styles.legjenda}>
        {pjeset.map((p) => (
          <View key={p.emri} style={styles.legjendaRreshti}>
            <View style={[styles.legjendaIkona, { backgroundColor: p.ngjyra }]}>
              <UrezaIcon name={p.ikona} size={13} color={colors.white} strokeWidth={2.8} />
            </View>
            <Text style={styles.legjendaEmri}>{p.emri}</Text>
            <Text style={styles.legjendaVlera}>
              {p.numri}
              {gjithsej > 0 ? <Text style={styles.legjendaPerqind}>  {Math.round((p.numri / gjithsej) * 100)}%</Text> : null}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Visits per month, stacked by kind. Tapping a column shows its month and figures (the phone's
// version of a hover tooltip); the busiest month carries its total on the cap.

export type MuajiIGrafikut = { emri: string; emriIPlote: string; inspektim: number; kujdes: number };

const LARTESIA = 130;
const VENDI_SIPER = 20;

export function GrafikuIMuajve({ muajt }: { muajt: MuajiIGrafikut[] }) {
  const [zgjedhur, setZgjedhur] = useState<number | null>(null);
  const g = useTekstet().oda.grafiku;
  const max = Math.max(1, ...muajt.map((m) => m.inspektim + m.kujdes));
  const iMadhi = muajt.findIndex((m) => m.inspektim + m.kujdes === max);
  const z = zgjedhur !== null ? muajt[zgjedhur] : null;

  return (
    <View style={styles.muajt}>
      <View style={styles.legjendaRresht}>
        <Seria ngjyra={NGJYRA_INSPEKTIM} emri={g.inspektim} />
        <Seria ngjyra={NGJYRA_KUJDES} emri={g.kujdes} />
      </View>

      <View style={styles.tooltip} accessibilityLiveRegion="polite">
        {z ? (
          <Text style={styles.tooltipTeksti}>
            <Text style={styles.tooltipMuaji}>{z.emriIPlote}: </Text>
            {g.zgjedhur(z.inspektim, z.kujdes)}
          </Text>
        ) : (
          <Text style={styles.tooltipNdihme}>{g.ndihme}</Text>
        )}
      </View>

      <View style={[styles.kolonat, { height: LARTESIA + VENDI_SIPER }]}>
        {muajt.map((m, i) => {
          const gjithsej = m.inspektim + m.kujdes;
          const hI = (m.inspektim / max) * LARTESIA;
          const hK = (m.kujdes / max) * LARTESIA;
          const zbehur = zgjedhur !== null && zgjedhur !== i;
          return (
            <Pressable
              key={m.emriIPlote}
              style={styles.kolona}
              onPress={() => setZgjedhur(zgjedhur === i ? null : i)}
              accessibilityRole="button"
              accessibilityLabel={g.etiketa(m.emriIPlote, m.inspektim, m.kujdes)}
            >
              {i === iMadhi && gjithsej > 0 && zgjedhur === null ? <Text style={styles.kapaku}>{gjithsej}</Text> : null}
              <View style={[styles.stiva, zbehur && styles.zbehur]}>
                {m.kujdes > 0 ? (
                  <View
                    style={[
                      styles.pjesa,
                      { height: hK, backgroundColor: NGJYRA_KUJDES },
                      styles.majaRrumbullak,
                      m.inspektim > 0 && { marginBottom: BOSHLLEKU },
                    ]}
                  />
                ) : null}
                {m.inspektim > 0 ? (
                  <View
                    style={[
                      styles.pjesa,
                      { height: hI, backgroundColor: NGJYRA_INSPEKTIM },
                      m.kujdes === 0 && styles.majaRrumbullak,
                    ]}
                  />
                ) : null}
                {gjithsej === 0 ? <View style={styles.zero} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.baza} />
      <View style={styles.etiketat}>
        {muajt.map((m, i) => (
          <Text key={m.emriIPlote} style={[styles.etiketa, zgjedhur === i && styles.etiketaAktive]}>
            {m.emri}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Seria({ ngjyra, emri }: { ngjyra: string; emri: string }) {
  return (
    <View style={styles.seria}>
      <View style={[styles.seriaPika, { backgroundColor: ngjyra }]} />
      <Text style={styles.seriaEmri}>{emri}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statusi: { gap: 14 },
  shiriti: { flexDirection: "row", height: 14 },
  segmenti: { height: 14, borderRadius: 4 },
  legjenda: { gap: 8 },
  legjendaRreshti: { flexDirection: "row", alignItems: "center", gap: 10 },
  legjendaIkona: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  legjendaEmri: { flex: 1, color: colors.ink, fontSize: 16, fontFamily: font.w600 },
  legjendaVlera: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  legjendaPerqind: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },

  muajt: { gap: 6 },
  legjendaRresht: { flexDirection: "row", gap: 16, flexWrap: "wrap" },
  seria: { flexDirection: "row", alignItems: "center", gap: 6 },
  seriaPika: { width: 10, height: 10, borderRadius: 3 },
  seriaEmri: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  tooltip: { minHeight: 22, justifyContent: "center" },
  tooltipTeksti: { color: colors.ink, fontSize: 14, fontFamily: font.w500 },
  tooltipMuaji: { fontFamily: font.w800 },
  tooltipNdihme: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w400 },
  kolonat: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  kolona: { flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end" },
  kapaku: { color: colors.ink, fontSize: 14, fontFamily: font.w800, marginBottom: 4 },
  stiva: { width: "70%", maxWidth: 30 },
  zbehur: { opacity: 0.35 },
  pjesa: { width: "100%" },
  majaRrumbullak: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  zero: { height: 2, backgroundColor: GJURMA, borderRadius: 1 },
  baza: { height: 1, backgroundColor: colors.line },
  etiketat: { flexDirection: "row", gap: 10 },
  etiketa: { flex: 1, textAlign: "center", color: colors.textSecondary, fontSize: 12, fontFamily: font.w600 },
  etiketaAktive: { color: colors.ink, fontFamily: font.w800 },

});
