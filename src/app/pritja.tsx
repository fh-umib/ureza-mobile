import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { gjejQytetin } from "@/lib/gjeo";
import { ditaRelative } from "@/lib/puna";
import { DITE_DERI_TE_VIZITA, ORE_PA_MIK, eshteUrgjente, kohaNePritje, useKerkesatPaMik, type KerkesePaMik } from "@/lib/pritja";
import { LLOJET_E_VIZITES, dataShkurt, titulliIVizites } from "@/lib/vizitat";

// "Kërkesat pa Mik" (Admin only, opened from Paneli): the open requests no Miku has accepted yet,
// the oldest first, so the team can call a verified Miku in time (supabase/pritja.sql). Only what
// a verified Miku sees before accepting: never the client. The urgent ones come first, in their
// own section, each with the reason it is urgent (colour + icon + word).
export default function Pritja() {
  const router = useRouter();
  const k = useKerkesatPaMik();
  const urgjente = k.lista.filter((x) => eshteUrgjente(x)).sort((a, b) => b.oreNePritje - a.oreNePritje);
  const teTjera = k.lista.filter((x) => !eshteUrgjente(x)).sort((a, b) => b.oreNePritje - a.oreNePritje);

  return (
    <EkraniMeHero
      kicker="ADMIN · PRITJA"
      title="Kërkesat pa Mik"
      subtitle={`Urgjente pas ${ORE_PA_MIK} orësh, ose kur dita e vizitës është brenda ${DITE_DERI_TE_VIZITA} ditëve.`}
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      {k.burimi === "duke_ngarkuar" ? <SkeletiIListes rreshta={3} /> : null}

      {k.burimi === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          ikona="warning"
          titulli="Kërkesat nuk u ngarkuan"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void k.rifresko() }}
        />
      ) : null}

      {k.burimi === "mungon" ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>{k.gabim}</Text>
        </View>
      ) : null}

      {k.burimi === "supabase" && k.lista.length === 0 ? (
        <GjendjaBosh ikona="check" titulli="Asnjë kërkesë në pritje" teksti="Çdo kërkesë e hapur e ka gjetur një Mik." />
      ) : null}

      {k.burimi === "supabase" && k.lista.length > 0 ? (
        <>
          <View style={styles.pllakat}>
            <View style={styles.pllaka} accessible accessibilityLabel={`${k.lista.length} në pritje`}>
              <View style={[styles.pllakaIkona, { backgroundColor: colors.neutralBg }]}>
                <UrezaIcon name="clock" size={18} color={colors.neutral} strokeWidth={2.4} />
              </View>
              <Text style={styles.pllakaNumri}>{k.lista.length}</Text>
              <Text style={styles.pllakaFjala}>Në pritje</Text>
            </View>
            <View
              style={[styles.pllaka, urgjente.length > 0 && styles.pllakaUrgjente]}
              accessible
              accessibilityLabel={`${urgjente.length} urgjente`}
            >
              <View style={[styles.pllakaIkona, { backgroundColor: urgjente.length > 0 ? colors.kujdesBg : colors.okBg }]}>
                <UrezaIcon
                  name={urgjente.length > 0 ? "warning" : "check"}
                  size={18}
                  color={urgjente.length > 0 ? colors.kujdes : colors.ok}
                  strokeWidth={2.4}
                />
              </View>
              <Text style={styles.pllakaNumri}>{urgjente.length}</Text>
              <Text style={styles.pllakaFjala}>Urgjente</Text>
            </View>
          </View>
          <View style={styles.udhezim}>
            <UrezaIcon name="phone" size={16} color={colors.petrol} strokeWidth={2.3} />
            <Text style={styles.udhezimTeksti}>Thirr një Mik të verifikuar në atë qytet. Lista e Mikëve është te Njerëzit.</Text>
          </View>

          {urgjente.length > 0 ? (
            <>
              <Text style={styles.seksioni}>Urgjente</Text>
              {urgjente.map((x) => (
                <KartaEKerkeses key={x.vizitaId} x={x} urgjente />
              ))}
            </>
          ) : null}
          {teTjera.length > 0 ? (
            <>
              <Text style={styles.seksioni}>Në pritje</Text>
              {teTjera.map((x) => (
                <KartaEKerkeses key={x.vizitaId} x={x} urgjente={false} />
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </EkraniMeHero>
  );
}

// One request: its kind, the town, the day asked for and how long it has waited; an urgent one
// says why (a day without a Miku, or the visit is close).
function KartaEKerkeses({ x, urgjente }: { x: KerkesePaMik; urgjente: boolean }) {
  const qyteti = gjejQytetin(x.vendi)?.emri;
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === x.lloji)?.icon ?? "home";
  const arsyeja = x.oreNePritje >= ORE_PA_MIK ? `Pa Mik mbi ${ORE_PA_MIK} orë` : `Vizita brenda ${DITE_DERI_TE_VIZITA} ditëve`;
  const dita = ditaRelative(x.dataVizites);
  return (
    <View
      style={[styles.karta, urgjente && styles.kartaUrgjente]}
      accessible
      accessibilityLabel={`${urgjente ? `Urgjente: ${arsyeja}. ` : ""}${titulliIVizites(x.lloji)}, ${x.vendi}. Dita e kërkuar ${dataShkurt(x.dataVizites)}, ${dita}. Në pritje ${kohaNePritje(x.oreNePritje)}.`}
    >
      <View style={styles.krye}>
        <View style={[styles.kryeIkona, urgjente && { backgroundColor: colors.kujdesBg }]}>
          <UrezaIcon name={ikona} size={20} color={urgjente ? colors.kujdes : colors.petrol} strokeWidth={2.2} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.titulli}>{titulliIVizites(x.lloji)}</Text>
          <View style={styles.vendi}>
            <UrezaIcon name="pin" size={13} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={styles.nen} numberOfLines={1}>
              {x.vendi}
              {qyteti && qyteti !== x.vendi ? ` · ${qyteti}` : ""}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.chipat}>
        {urgjente ? (
          <View style={[styles.chip, { backgroundColor: colors.kujdesBg }]}>
            <UrezaIcon name="warning" size={12} color={colors.kujdes} strokeWidth={2.6} />
            <Text style={[styles.chipTeksti, { color: colors.kujdes }]}>Urgjente · {arsyeja}</Text>
          </View>
        ) : null}
        <View style={[styles.chip, { backgroundColor: colors.ikonaBg }]}>
          <UrezaIcon name="book" size={12} color={colors.petrol} strokeWidth={2.4} />
          <Text style={[styles.chipTeksti, { color: colors.petrol }]}>
            {dataShkurt(x.dataVizites)} · {dita}
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: colors.neutralBg }]}>
          <UrezaIcon name="clock" size={12} color={colors.neutral} strokeWidth={2.4} />
          <Text style={[styles.chipTeksti, { color: colors.neutral }]}>Pret {kohaNePritje(x.oreNePritje)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 10, ...hija.karta },
  kartaUrgjente: { borderLeftWidth: 4, borderLeftColor: colors.amber },
  krye: { flexDirection: "row", alignItems: "center", gap: 12 },
  kryeIkona: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  vendi: { flexDirection: "row", alignItems: "center", gap: 4 },
  nen: { flexShrink: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 19, fontFamily: font.w600 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingHorizontal: 9, borderRadius: 13, maxWidth: "100%" },
  chipTeksti: { flexShrink: 1, fontSize: 12, fontFamily: font.w800 },
  seksioni: { color: colors.ink, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  pllakat: { flexDirection: "row", gap: 10 },
  pllaka: { flex: 1, gap: 2, padding: 12, borderRadius: rrezja.kartaVogel, backgroundColor: colors.white, ...hija.karta },
  pllakaUrgjente: { borderWidth: 1.5, borderColor: colors.amber },
  pllakaIkona: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  pllakaNumri: { color: colors.ink, fontSize: 26, lineHeight: 30, fontFamily: font.w800 },
  pllakaFjala: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w700 },
  udhezim: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.ikonaBg },
  udhezimTeksti: { flex: 1, color: colors.petrol, fontSize: 13, lineHeight: 19, fontFamily: font.w600 },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
});
