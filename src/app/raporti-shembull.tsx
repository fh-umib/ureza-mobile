import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEPrones } from "@/components/FotoEPrones";
import { TrupiIRaportit } from "@/components/RaportiNeGjuhen";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { Butoni } from "@/components/ui/Butoni";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { AFATI_KUNDERSHTIMIT_ORE } from "@/lib/kushtet";
import { useProfili, type Gjuha } from "@/lib/profili";
import { shkruajRaportin } from "@/lib/raporti";
import { RAPORTI_SHEMBULL, gjejSherbimin } from "@/lib/sherbimet";
import type { LlojiVizites } from "@/lib/vizitat";

// A sample report before the first payment (idea from the US home-watch services): what the client
// gets after a visit, written by the same code as a real report, from fictional data only.
// No photo of a real place, no real name, nothing saved. The "Shembull" mark is everywhere the eye
// lands: a banner on top, a stamp on the evidence strip, a dashed frame with a label around the
// report, and a last line before the button, so nobody takes it for a real visit.
export default function RaportiShembull() {
  const router = useRouter();
  const { cilesimet } = useProfili();
  const params = useLocalSearchParams<{ lloji?: string; sherbimi?: string }>();
  const lloji: LlojiVizites = params.lloji === "kujdes" ? "kujdes" : "inspektim";
  const sherbimi = gjejSherbimin(params.sherbimi);
  const [gjuha, setGjuha] = useState<Gjuha>(cilesimet.gjuha);

  const { raporti, konteksti } = RAPORTI_SHEMBULL[lloji];
  const shkruar = shkruajRaportin(raporti, konteksti, gjuha);
  const fotot = lloji === "kujdes" ? (["prindert", "prindert"] as const) : (["shtepi", "shtepi", "shtepi"] as const);

  return (
    <EkraniMeHero
      kicker="RAPORT SHEMBULL"
      title="Çka merr pas vizitës"
      subtitle="Të dhëna fiktive, të shkruara si një raport i vërtetë."
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      <Shembull teksti="Shembull · asnjë vizitë e vërtetë, asnjë person i vërtetë" />

      {/* the evidence as one strip on top of the report: the photos with their time, then the proofs */}
      <View style={styles.shiriti}>
        <View style={styles.shiritiKrye}>
          <Text style={styles.shiritiKicker}>DËSHMITË E VIZITËS</Text>
          <View style={styles.vula}>
            <Text style={styles.vulaTeksti}>SHEMBULL</Text>
          </View>
        </View>
        <View style={styles.fotot}>
          {fotot.map((f, i) => (
            <View key={i} style={styles.foto}>
              <FotoEPrones lloji={f} pronaId={`shembull-${i}`} />
              <View style={styles.fotoOra}>
                <UrezaIcon name="clock" size={11} color={colors.white} strokeWidth={2.6} />
                <Text style={styles.fotoOraTeksti}>{ora(konteksti.koha, i)}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.provat}>
          <Prova ikona="pin" teksti="GPS te prona" />
          <Prova ikona="camera" teksti={`${konteksti.fotot} foto live`} />
          <Prova
            ikona="mic"
            teksti={`Zë ${Math.floor((konteksti.zeriSekonda ?? 0) / 60)}:${String((konteksti.zeriSekonda ?? 0) % 60).padStart(2, "0")}`}
          />
        </View>
        <Text style={styles.shiritiNen}>
          Fotot merren vetëm nga kamera gjatë vizitës, me kohën dhe vendin. Te prindërit vetëm me pëlqimin e tyre.
        </Text>
      </View>

      <View style={styles.korniza}>
        <View style={styles.kornizaEtiketa}>
          <UrezaIcon name="eye" size={12} color={colors.kujdes} strokeWidth={2.6} />
          <Text style={styles.kornizaEtiketaTeksti}>Raport shembull</Text>
        </View>
        <TrupiIRaportit
          shkruar={shkruar}
          gjuha={gjuha}
          onGjuha={setGjuha}
          lloji={lloji}
          pelqimiVizituarit={lloji === "kujdes" ? "po" : null}
          pergjigja={{ mikuEmri: konteksti.mikuEmri, koha: konteksti.koha }}
        />
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>Pastaj vendos ti</Text>
        <Text style={styles.nen}>
          E miraton raportin, ose e kundërshton brenda {AFATI_KUNDERSHTIMIT_ORE} orëve me arsyen. Admini i Urëzës i shqyrton dëshmitë.
        </Text>
      </View>

      <Shembull teksti="Ky ishte një shembull. Raporti yt vjen pas vizitës së vërtetë." />

      {sherbimi ? (
        <Butoni
          etiketa={sherbimi.paketa ? "Zgjidh paketën" : "Kërko këtë vizitë"}
          ikona="arrow"
          onPress={() =>
            router.push({
              pathname: "/kerko-vizite",
              params: { lloji: sherbimi.lloji, sherbimi: sherbimi.id, ...(sherbimi.paketa ? { paketa: "dy" } : {}) },
            })
          }
        />
      ) : null}
    </EkraniMeHero>
  );
}

// "10:40", "10:44", … : a few minutes apart, from the sample's own time
function ora(koha: string | null, i: number): string {
  if (!koha) return "";
  const d = new Date(koha);
  d.setMinutes(d.getMinutes() + i * 4);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function Shembull({ teksti }: { teksti: string }) {
  return (
    <View style={styles.shenim} accessible accessibilityLabel={teksti}>
      <UrezaIcon name="eye" size={18} color={colors.kujdes} strokeWidth={2.4} />
      <Text style={styles.shenimTeksti}>{teksti}</Text>
    </View>
  );
}

function Prova({ ikona, teksti }: { ikona: IconName; teksti: string }) {
  return (
    <View style={styles.prova}>
      <UrezaIcon name={ikona} size={14} color={colors.letra} strokeWidth={2.4} />
      <Text style={styles.provaTeksti}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shenim: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.kujdesBg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.kujdes,
  },
  shenimTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, lineHeight: 19, fontFamily: font.w700 },
  shiriti: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 14, gap: 12, ...hija.karta },
  shiritiKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  shiritiKicker: { color: colors.letra, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  shiritiNen: { color: colors.onHeroText, fontSize: 12, lineHeight: 17, fontFamily: font.w500 },
  vula: {
    paddingHorizontal: 8,
    height: 24,
    justifyContent: "center",
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.amber,
    transform: [{ rotate: "-4deg" }],
  },
  vulaTeksti: { color: colors.amber, fontSize: 11, letterSpacing: 1.5, fontFamily: font.w800 },
  fotot: { flexDirection: "row", gap: 8 },
  foto: { flex: 1, height: 90, borderRadius: 12, overflow: "hidden" },
  // the time of the photo as a band along its bottom edge, as in the report
  fotoOra: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "rgba(16,48,59,0.80)",
  },
  fotoOraTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800 },
  provat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  prova: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  provaTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800 },
  korniza: { borderRadius: rrezja.karta + 4, borderWidth: 2, borderStyle: "dashed", borderColor: colors.amber, padding: 4, paddingTop: 16 },
  kornizaEtiketa: {
    position: "absolute",
    top: -12,
    left: 16,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.kujdesBg,
    borderWidth: 1.5,
    borderColor: colors.amber,
  },
  kornizaEtiketaTeksti: { color: colors.kujdes, fontSize: 12, fontFamily: font.w800 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 10, ...hija.karta },
  titulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
});
