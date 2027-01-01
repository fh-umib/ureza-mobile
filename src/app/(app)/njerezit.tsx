import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { Yjet } from "@/components/Yjet";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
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

// "Njerëzit" (Admin only, its own tab, also opened from Paneli): every client and Miku with numbers only, so the team
// sees who is active, who never started, which Miku needs a talk, and whose account to delete
// (supabase/njerezit.sql). Never a property's place, a report, a photo or a client's phone.
// "Për një bisedë" is only a hint for the team (petrol, a phone icon), never a mark of a bad Miku:
// no red and no judging words. A deletion request is its own colour, with a bin and a date.

type Filtri = "aktive" | "te_gjithe";

// a server time -> "4 dhjetor", on the phone's own day
const dita = (iso: string) => dataShkurt(dataNeTekst(new Date(iso)));

const NGJYRAT: Record<Gjendja, { bg: string; tekst: string; ikona: IconName }> = {
  ne_pune: { bg: colors.okBg, tekst: colors.ok, ikona: "bolt" },
  aktiv: { bg: colors.ikonaBg, tekst: colors.petrol, ikona: "check" },
  pa_filluar: { bg: colors.kujdesBg, tekst: colors.kujdes, ikona: "clock" },
  joaktiv: { bg: colors.neutralBg, tekst: colors.neutral, ikona: "moon" },
};

function inicialet(emri: string): string {
  const f = emri.trim().split(/\s+/).filter(Boolean);
  if (f.length >= 2) return (f[0][0] + f[1][0]).toUpperCase();
  return (f[0]?.[0] ?? "?").toUpperCase();
}

export default function Njerezit() {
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
            <View style={styles.kutiaFshirje}>
              <View style={styles.krye}>
                <View style={[styles.kryeIkona, { backgroundColor: colors.white }]}>
                  <UrezaIcon name="trash" size={18} color={colors.error} strokeWidth={2.3} />
                </View>
                <Text style={[styles.titulli, styles.flex, { color: colors.error }]} accessibilityRole="header">
                  {fshirje.length === 1 ? "Një llogari kërkoi fshirjen" : `${fshirje.length} llogari kërkuan fshirjen`}
                </Text>
              </View>
              {fshirje.map((x) => (
                <View key={x.id} style={styles.fshirjaRresht}>
                  <View style={styles.avatarVogel}>
                    <Text maxFontSizeMultiplier={1.1} style={styles.avatarVogelTeksti}>{inicialet(x.emri)}</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.emri} numberOfLines={1}>
                      {x.emri}
                    </Text>
                    <Text style={styles.nenVogel}>
                      {x.roli === "miku" ? "Miku" : "Klient"} · më {dita(x.fshirjaKerkuarAt ?? "")}
                    </Text>
                  </View>
                </View>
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
                ["miku", "Mikët", p.mikut, "compass"],
                ["klient", "Klientët", p.klientet, "user"],
              ] as const
            ).map(([vlera, emri, numri, ikona]) => {
              const aktiv = roli === vlera;
              return (
                <Pressable
                  key={vlera}
                  style={[styles.skedaE, aktiv && styles.skedaAktive]}
                  onPress={() => setRoli(vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                  accessibilityLabel={`${emri}: ${numri}`}
                >
                  <UrezaIcon name={ikona} size={16} color={aktiv ? colors.petrol : colors.textSecondary} strokeWidth={2.4} />
                  <Text style={[styles.skedaText, aktiv && styles.skedaTextAktive]}>{emri}</Text>
                  <View style={[styles.skedaNumri, aktiv && styles.skedaNumriAktiv]}>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.skedaNumriTeksti, aktiv && styles.skedaNumriTekstiAktiv]}>{numri}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* The numbers of this side */}
          <View style={styles.pllakat}>
            {roli === "miku" ? (
              <>
                <Pllaka ikona="check" numri={p.mikutAktive} etiketa="Aktivë" nga={p.mikut} />
                <Pllaka ikona="bolt" numri={p.mikutNePune} etiketa="Në punë tani" />
                <Pllaka ikona="shield" numri={p.mikutPaVerifikuar} etiketa="Pa verifikim" kujdes={p.mikutPaVerifikuar > 0} />
                <Pllaka ikona="phone" numri={p.mikutPerVemendje} etiketa="Për një bisedë" kujdes={p.mikutPerVemendje > 0} />
              </>
            ) : (
              <>
                <Pllaka ikona="check" numri={p.klientetAktive} etiketa="Aktivë" nga={p.klientet} />
                <Pllaka ikona="heart" numri={p.klientetQeKthehen} etiketa="Kthehen (2+ vizita)" />
                <Pllaka ikona="clock" numri={p.klientetPaKerkese} etiketa="Pa asnjë kërkesë" kujdes={p.klientetPaKerkese > 0} />
                <Pllaka ikona="trash" numri={p.fshirje} etiketa="Kërkuan fshirjen" kujdes={p.fshirje > 0} />
              </>
            )}
          </View>

          <View style={styles.filtrat} accessibilityRole="radiogroup">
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
                accessibilityRole="radio"
                accessibilityState={{ checked: filtri === vlera }}
              >
                {filtri === vlera ? <UrezaIcon name="check" size={14} color={colors.white} strokeWidth={2.8} /> : null}
                <Text style={[styles.filtriText, filtri === vlera && styles.filtriTextAktiv]}>{emri}</Text>
              </Pressable>
            ))}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
              ikona={roli === "miku" ? "compass" : "user"}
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

function Pllaka({
  ikona,
  numri,
  etiketa,
  nga,
  kujdes = false,
}: {
  ikona: IconName;
  numri: number;
  etiketa: string;
  nga?: number;
  kujdes?: boolean;
}) {
  return (
    <View
      style={[styles.pllaka, kujdes && styles.pllakaKujdes]}
      accessible
      accessibilityLabel={`${etiketa}: ${numri}${nga !== undefined ? ` nga ${nga}` : ""}`}
    >
      <View style={[styles.pllakaIkona, kujdes && { backgroundColor: colors.white }]}>
        <UrezaIcon name={ikona} size={16} color={kujdes ? colors.kujdes : colors.petrol} strokeWidth={2.4} />
      </View>
      <Text style={[styles.pllakaNumri, kujdes && styles.pllakaNumriKujdes]}>
        {numri}
        {nga !== undefined ? <Text style={styles.pllakaNga}> / {nga}</Text> : null}
      </Text>
      <Text style={styles.pllakaEtiketa}>{etiketa}</Text>
    </View>
  );
}

// One person: initials, name, the state as a coloured badge (colour + icon + word), for a Miku the
// verification and the stars, the numbers in one readable row, then a talk hint or a deletion.
function KartaEPersonit({ personi: x, sot }: { personi: Personi; sot: Date }) {
  const g = gjendjaEPersonit(x, sot);
  const ngjyra = NGJYRAT[g];
  const vemendje = arsyejaEVemendjes(x);
  const miku = x.roli === "miku";
  const numrat: { vlera: number; fjala: string }[] = miku
    ? [
        { vlera: x.vizita, fjala: x.vizita === 1 ? "vizitë" : "vizita" },
        { vlera: x.miratuar, fjala: "miratuar" },
        { vlera: x.kundershtuar, fjala: "kundërshtuar" },
      ]
    : [
        { vlera: x.pronat, fjala: x.pronat === 1 ? "pronë" : "prona" },
        { vlera: x.vizita, fjala: x.vizita === 1 ? "kërkesë" : "kërkesa" },
        { vlera: x.miratuar, fjala: "miratuar" },
        { vlera: x.kundershtuar, fjala: "kundërshtuar" },
      ];

  return (
    <View style={[styles.karta, x.fshirjaKerkuarAt && styles.kartaFshirje]}>
      <View style={styles.krye}>
        <View style={[styles.avatar, { backgroundColor: miku ? colors.teal : colors.petrol }]}>
          <Text style={styles.avatarTeksti}>{inicialet(x.emri)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.emri} numberOfLines={1}>
            {x.emri}
          </Text>
          <Text style={styles.nenVogel} numberOfLines={1}>
            {GJENDJET[g].per[x.roli]}
          </Text>
        </View>
        <View style={[styles.distinktivi, { backgroundColor: ngjyra.bg }]}>
          <UrezaIcon name={ngjyra.ikona} size={12} color={ngjyra.tekst} strokeWidth={2.6} />
          <Text style={[styles.distinktiviText, { color: ngjyra.tekst }]}>{GJENDJET[g].emri}</Text>
        </View>
      </View>

      {miku ? (
        <View style={styles.rresht}>
          <View style={[styles.distinktivi, { backgroundColor: x.verifikuarAt ? colors.okBg : colors.kujdesBg }]}>
            <UrezaIcon name={x.verifikuarAt ? "shield" : "clock"} size={12} color={x.verifikuarAt ? colors.ok : colors.kujdes} strokeWidth={2.6} />
            <Text style={[styles.distinktiviText, { color: x.verifikuarAt ? colors.ok : colors.kujdes }]}>
              {x.verifikuarAt ? "I verifikuar" : "Pa verifikim"}
            </Text>
          </View>
          {x.yjetMesatare !== null ? (
            <View style={styles.yjet} accessible accessibilityLabel={`${x.yjetMesatare.toFixed(1).replace(".", ",")} yje nga ${x.vleresime} vlerësime`}>
              <Yjet vlera={Math.round(x.yjetMesatare)} madhesia={13} />
              <Text style={styles.yjetTeksti}>
                {x.yjetMesatare.toFixed(1).replace(".", ",")} ({x.vleresime})
              </Text>
            </View>
          ) : (
            <Text style={styles.nenVogel}>Ende pa yje</Text>
          )}
        </View>
      ) : null}

      <View style={styles.numrat} accessible accessibilityLabel={numrat.map((n) => `${n.vlera} ${n.fjala}`).join(", ")}>
        {numrat.map((n) => (
          <View key={n.fjala} style={styles.numri}>
            <Text style={styles.numriVlera}>{n.vlera}</Text>
            <Text style={styles.numriFjala}>{n.fjala}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.nenVogel}>
        {x.aktivSeFundi ? `Aktiv së fundi më ${dita(x.aktivSeFundi)} · ` : ""}Regjistruar më {dita(x.krijuarAt)}
      </Text>

      {vemendje ? (
        <View style={styles.bisede}>
          <UrezaIcon name="phone" size={15} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.bisedeTeksti}>
            <Text style={styles.bisedeEtiketa}>Për një bisedë · </Text>
            {vemendje}
          </Text>
        </View>
      ) : null}
      {x.fshirjaKerkuarAt ? (
        <View style={styles.fshirja}>
          <UrezaIcon name="trash" size={15} color={colors.error} strokeWidth={2.4} />
          <Text style={styles.fshirjaTeksti}>Kërkoi fshirjen më {dita(x.fshirjaKerkuarAt)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 10, ...hija.karta },
  kartaFshirje: { borderWidth: 1.5, borderColor: colors.errorLine },
  kutiaFshirje: { gap: 10, padding: 14, borderRadius: rrezja.karta, backgroundColor: colors.errorBg, borderWidth: 1.5, borderColor: colors.errorLine },
  fshirjaRresht: { flexDirection: "row", alignItems: "center", gap: 10 },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1, minWidth: 0 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  emri: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  nenVogel: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, fontFamily: font.w600 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  avatarTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  avatarVogel: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  avatarVogelTeksti: { color: colors.error, fontSize: 12, fontFamily: font.w800 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  distinktivi: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, minHeight: 26, paddingVertical: 2, borderRadius: 13 },
  distinktiviText: { fontSize: 12, fontFamily: font.w800 },
  yjet: { flexDirection: "row", alignItems: "center", gap: 6 },
  yjetTeksti: { color: colors.ink, fontSize: 14, fontFamily: font.w800 },
  numrat: { flexDirection: "row", gap: 6 },
  numri: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 12, backgroundColor: colors.background },
  numriVlera: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  numriFjala: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  bisede: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.ikonaBg },
  bisedeTeksti: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  bisedeEtiketa: { color: colors.petrol, fontFamily: font.w800 },
  fshirja: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  fshirjaTeksti: { flex: 1, color: colors.error, fontSize: 14, fontFamily: font.w800 },
  skeda: { flexDirection: "row", gap: 4, padding: 4, borderRadius: rrezja.butoni, backgroundColor: "#E3EAF0" },
  skedaE: { flex: 1, minHeight: 46, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 6 },
  skedaAktive: { backgroundColor: colors.white, ...hija.karta },
  skedaText: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  skedaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  skedaNumri: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(23,85,104,0.10)" },
  skedaNumriAktiv: { backgroundColor: colors.petrol },
  skedaNumriTeksti: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800 },
  skedaNumriTekstiAktiv: { color: colors.white },
  pllakat: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pllaka: { flexGrow: 1, flexBasis: "45%", gap: 2, padding: 12, borderRadius: rrezja.kartaVogel, backgroundColor: colors.white, ...hija.karta },
  pllakaKujdes: { backgroundColor: colors.kujdesBg },
  pllakaIkona: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  pllakaNumri: { color: colors.ink, fontSize: 26, lineHeight: 34, fontFamily: font.w800 },
  pllakaNumriKujdes: { color: colors.kujdes },
  pllakaNga: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  pllakaEtiketa: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  filtrat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filtri: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
  },
  filtriAktiv: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  filtriText: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  filtriTextAktiv: { color: colors.white },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
});
