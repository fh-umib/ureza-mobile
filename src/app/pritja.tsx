import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font } from "@/constants/ureza";
import { gjejQytetin } from "@/lib/gjeo";
import { DITE_DERI_TE_VIZITA, ORE_PA_MIK, eshteUrgjente, kohaNePritje, useKerkesatPaMik } from "@/lib/pritja";
import { dataEPlote, titulliIVizites } from "@/lib/vizitat";

// "Kërkesat pa Mik" (Admin only, opened from Paneli): the open requests no Miku has accepted yet,
// the oldest first, so the team can call a verified Miku in time (supabase/pritja.sql). Only what
// a verified Miku sees before accepting: never the client. A plain first look; the design is
// Tringa's issue.
export default function Pritja() {
  const router = useRouter();
  const k = useKerkesatPaMik();
  const urgjente = k.lista.filter((x) => eshteUrgjente(x));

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
        <GjendjaBosh titulli="Asnjë kërkesë në pritje" teksti="Çdo kërkesë e hapur e ka gjetur një Mik." />
      ) : null}

      {k.burimi === "supabase" && k.lista.length > 0 ? (
        <>
          <Text style={styles.nen}>
            {k.lista.length} në pritje · {urgjente.length} urgjente. Thirr një Mik të verifikuar në atë qytet (lista e Mikut është te
            Paneli).
          </Text>
          {k.lista.map((x) => {
            const u = eshteUrgjente(x);
            const qyteti = gjejQytetin(x.vendi)?.emri;
            return (
              <View key={x.vizitaId} style={[styles.karta, u && styles.kartaUrgjente]}>
                <View style={styles.krye}>
                  <Text style={styles.titulli}>{titulliIVizites(x.lloji)}</Text>
                  {u ? (
                    <View style={styles.urgjente}>
                      <UrezaIcon name="warning" size={14} color={colors.error} />
                      <Text style={styles.urgjenteText}>Urgjente</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.nen}>
                  {x.vendi}
                  {qyteti && qyteti !== x.vendi ? ` (${qyteti})` : ""}
                </Text>
                <Text style={styles.nen}>Dita e kërkuar: {dataEPlote(x.dataVizites)}</Text>
                <Text style={styles.nen}>Në pritje: {kohaNePritje(x.oreNePritje)}</Text>
              </View>
            );
          })}
        </>
      ) : null}
    </EkraniMeHero>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.line },
  kartaUrgjente: { borderColor: colors.error, borderWidth: 1.5 },
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  urgjente: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, height: 26, borderRadius: 13, backgroundColor: colors.errorBg },
  urgjenteText: { color: colors.error, fontSize: 12, fontFamily: font.w800 },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
});
