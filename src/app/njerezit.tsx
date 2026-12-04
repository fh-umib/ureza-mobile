import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font } from "@/constants/ureza";
import {
  DITE_AKTIV,
  GJENDJET,
  arsyejaEVemendjes,
  gjendjaEPersonit,
  permbledhjaENjerezve,
  renditNjerezit,
  useNjerezit,
  type Gjendja,
  type Personi,
  type Roli,
} from "@/lib/njerezit";
import { dataNeTekst, dataShkurt } from "@/lib/vizitat";

// "Njerëzit" (Admin only, opened from Paneli): every client and Miku with numbers only, so the team
// sees who is active, who never started, which Miku needs a talk, and whose account to delete
// (supabase/njerezit.sql). Never a property's place, a report, a photo or a client's phone.
// A plain first look; the design can follow in Tringa's issue.

type Filtri = "aktive" | "te_gjithe";

// a server time -> "4 dhjetor", on the phone's own day
const dita = (iso: string) => dataShkurt(dataNeTekst(new Date(iso)));

const NGJYRAT: Record<Gjendja, { bg: string; tekst: string }> = {
  ne_pune: { bg: colors.okBg, tekst: colors.ok },
  aktiv: { bg: colors.ikonaBg, tekst: colors.petrol },
  pa_filluar: { bg: colors.kujdesBg, tekst: colors.kujdes },
  joaktiv: { bg: colors.neutralBg, tekst: colors.neutral },
};

export default function Njerezit() {
  const router = useRouter();
  const n = useNjerezit();
  const [roli, setRoli] = useState<Roli>("miku");
  const [filtri, setFiltri] = useState<Filtri>("aktive");

  const sot = new Date();
  const p = permbledhjaENjerezve(n.lista, sot);
  const fshirje = n.lista.filter((x) => x.fshirjaKerkuarAt);
  const eRolit = renditNjerezit(
    n.lista.filter((x) => x.roli === roli),
    sot,
  );
  const neListe =
    filtri === "te_gjithe"
      ? eRolit
      : eRolit.filter((x) => {
          const g = gjendjaEPersonit(x, sot);
          return g === "ne_pune" || g === "aktiv" || !!x.fshirjaKerkuarAt;
        });

  return (
    <EkraniMeHero
      kicker="ADMIN · NJERËZIT"
      title="Njerëzit"
      subtitle={`Aktiv: diçka e hapur tani, ose punë në ${DITE_AKTIV} ditët e fundit.`}
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      {n.burimi === "duke_ngarkuar" ? <SkeletiIListes rreshta={4} /> : null}

      {n.burimi === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          ikona="warning"
          titulli="Lista nuk u ngarkua"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void n.rifresko() }}
        />
      ) : null}

      {n.burimi === "mungon" ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>{n.gabim}</Text>
        </View>
      ) : null}

      {n.burimi === "supabase" ? (
        <>
          {/* The accounts that asked to be deleted: the team deletes them by hand */}
          {fshirje.length > 0 ? (
            <View style={[styles.karta, styles.kartaFshirje]}>
              <View style={styles.krye}>
                <UrezaIcon name="trash" size={20} color={colors.error} />
                <Text style={[styles.titulli, styles.flex]}>
                  {fshirje.length === 1 ? "Një llogari kërkoi fshirjen" : `${fshirje.length} llogari kërkuan fshirjen`}
                </Text>
              </View>
              {fshirje.map((x) => (
                <Text key={x.id} style={styles.nen}>
                  {x.emri} · {x.roli === "miku" ? "Miku" : "Klient"} · më {dita(x.fshirjaKerkuarAt ?? "")}
                </Text>
              ))}
              <Text style={styles.nenVogel}>
                Ekipi i fshin të dhënat në Supabase, përveç atyre që ligji kërkon të ruhen (kontrata, pagesat).
              </Text>
            </View>
          ) : null}

          {/* Mikët / Klientët */}
          <View style={styles.skeda} accessibilityRole="tablist">
            {(
              [
                ["miku", `Mikët (${p.mikut})`],
                ["klient", `Klientët (${p.klientet})`],
              ] as const
            ).map(([vlera, emri]) => {
              const aktiv = roli === vlera;
              return (
                <Pressable
                  key={vlera}
                  style={[styles.skedaE, aktiv && styles.skedaAktive]}
                  onPress={() => setRoli(vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                >
                  <Text style={[styles.skedaText, aktiv && styles.skedaTextAktive]}>{emri}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* The numbers of this side */}
          <View style={styles.pllakat}>
            {roli === "miku" ? (
              <>
                <Pllaka numri={p.mikutAktive} etiketa="aktivë" />
                <Pllaka numri={p.mikutNePune} etiketa="në punë tani" />
                <Pllaka numri={p.mikutPaVerifikuar} etiketa="pa verifikim" kujdes={p.mikutPaVerifikuar > 0} />
                <Pllaka numri={p.mikutPerVemendje} etiketa="për vëmendje" kujdes={p.mikutPerVemendje > 0} />
              </>
            ) : (
              <>
                <Pllaka numri={p.klientetAktive} etiketa="aktivë" />
                <Pllaka numri={p.klientetQeKthehen} etiketa="kthehen (2+ vizita)" />
                <Pllaka numri={p.klientetPaKerkese} etiketa="pa asnjë kërkesë" kujdes={p.klientetPaKerkese > 0} />
                <Pllaka numri={p.fshirje} etiketa="kërkuan fshirjen" kujdes={p.fshirje > 0} />
              </>
            )}
          </View>

          <View style={styles.filtrat}>
            {(
              [
                ["aktive", "Aktivë"],
                ["te_gjithe", `Të gjithë (${eRolit.length})`],
              ] as const
            ).map(([vlera, emri]) => (
              <Pressable
                key={vlera}
                style={[styles.filtri, filtri === vlera && styles.filtriAktiv]}
                onPress={() => setFiltri(vlera)}
                accessibilityRole="button"
                accessibilityState={{ selected: filtri === vlera }}
              >
                <Text style={[styles.filtriText, filtri === vlera && styles.filtriTextAktiv]}>{emri}</Text>
              </Pressable>
            ))}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
              titulli={filtri === "aktive" ? "Askush aktiv tani" : roli === "miku" ? "Ende asnjë Miku" : "Ende asnjë klient"}
              teksti={
                filtri === "aktive"
                  ? `Askush nuk ka punuar në ${DITE_AKTIV} ditët e fundit. Shiko "Të gjithë".`
                  : "Shfaqen këtu pasi dikush të regjistrohet me këtë rol."
              }
            />
          ) : null}

          {neListe.map((x) => (
            <KartaEPersonit key={x.id} personi={x} sot={sot} />
          ))}
        </>
      ) : null}
    </EkraniMeHero>
  );
}

function Pllaka({ numri, etiketa, kujdes = false }: { numri: number; etiketa: string; kujdes?: boolean }) {
  return (
    <View style={[styles.pllaka, kujdes && styles.pllakaKujdes]} accessible accessibilityLabel={`${numri} ${etiketa}`}>
      <Text style={[styles.pllakaNumri, kujdes && styles.pllakaNumriKujdes]}>{numri}</Text>
      <Text style={styles.pllakaEtiketa}>{etiketa}</Text>
    </View>
  );
}

function KartaEPersonit({ personi: x, sot }: { personi: Personi; sot: Date }) {
  const g = gjendjaEPersonit(x, sot);
  const ngjyra = NGJYRAT[g];
  const vemendje = arsyejaEVemendjes(x);
  const miku = x.roli === "miku";

  const numrat = miku
    ? `${x.vizita} ${x.vizita === 1 ? "vizitë" : "vizita"} · ${x.miratuar} të miratuara · ${x.kundershtuar} të kundërshtuara`
    : `${x.pronat} ${x.pronat === 1 ? "pronë" : "prona"} · ${x.vizita} ${x.vizita === 1 ? "kërkesë" : "kërkesa"} · ${x.miratuar} të miratuara · ${x.kundershtuar} të kundërshtuara`;

  return (
    <View style={[styles.karta, x.fshirjaKerkuarAt && styles.kartaFshirje]}>
      <View style={styles.krye}>
        <Text style={[styles.titulli, styles.flex]} numberOfLines={1}>
          {x.emri}
        </Text>
        <View style={[styles.distinktivi, { backgroundColor: ngjyra.bg }]}>
          <Text style={[styles.distinktiviText, { color: ngjyra.tekst }]}>{GJENDJET[g].emri}</Text>
        </View>
      </View>

      {miku ? (
        <View style={styles.rresht}>
          <UrezaIcon name={x.verifikuarAt ? "shield" : "warning"} size={16} color={x.verifikuarAt ? colors.ok : colors.kujdes} />
          <Text style={styles.nen}>{x.verifikuarAt ? `I verifikuar më ${dita(x.verifikuarAt)}` : "Pa verifikim"}</Text>
          {x.yjetMesatare !== null ? (
            <>
              <UrezaIcon name="star" size={16} color={colors.kujdes} />
              <Text style={styles.nen}>
                {x.yjetMesatare.toFixed(1).replace(".", ",")} ({x.vleresime})
              </Text>
            </>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.nen}>{numrat}</Text>
      <Text style={styles.nenVogel}>
        {GJENDJET[g].per[x.roli]}
        {x.aktivSeFundi ? ` · aktiv së fundi më ${dita(x.aktivSeFundi)}` : ""} · regjistruar më {dita(x.krijuarAt)}
      </Text>

      {vemendje ? (
        <View style={styles.vemendje}>
          <UrezaIcon name="warning" size={16} color={colors.kujdes} />
          <Text style={styles.vemendjeText}>Për një bisedë: {vemendje}</Text>
        </View>
      ) : null}
      {x.fshirjaKerkuarAt ? (
        <View style={styles.vemendje}>
          <UrezaIcon name="trash" size={16} color={colors.error} />
          <Text style={[styles.vemendjeText, { color: colors.error }]}>Kërkoi fshirjen më {dita(x.fshirjaKerkuarAt)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.line },
  kartaFshirje: { borderColor: colors.errorLine, borderWidth: 1.5 },
  krye: { flexDirection: "row", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  nenVogel: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  distinktivi: { paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: "center" },
  distinktiviText: { fontSize: 12, fontFamily: font.w800 },
  vemendje: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 2 },
  vemendjeText: { flex: 1, color: colors.kujdes, fontSize: 13, lineHeight: 18, fontFamily: font.w700 },
  skeda: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: "#E3EAF0" },
  skedaE: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  skedaAktive: { backgroundColor: colors.white },
  skedaText: { color: colors.textSecondary, fontSize: 15, fontFamily: font.w700, textAlign: "center" },
  skedaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  pllakat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pllaka: {
    flexGrow: 1,
    flexBasis: "45%",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pllakaKujdes: { backgroundColor: colors.kujdesBg, borderColor: colors.kujdesBg },
  pllakaNumri: { color: colors.ink, fontSize: 24, fontFamily: font.w800 },
  pllakaNumriKujdes: { color: colors.kujdes },
  pllakaEtiketa: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w600 },
  filtrat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filtri: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  filtriAktiv: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  filtriText: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  filtriTextAktiv: { color: colors.white },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
});
