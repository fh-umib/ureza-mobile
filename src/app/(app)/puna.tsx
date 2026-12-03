import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { NGJYRA_E_YJEVE, Yjet } from "@/components/Yjet";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { PJESA_E_MIKUT } from "@/lib/kushtet";
import { NIVELET, PAGESAT, permbledhjaEPunes, shkallaEMiratimit, type Keshilla } from "@/lib/puna";
import { useSesioni } from "@/lib/sesioni";
import { mesatarja, useVleresimetEMia } from "@/lib/vleresimi";
import { VENDIMET_E_ADMINIT, dataShkurt, titulliIVizites } from "@/lib/vizitat";

// "Puna ime", the Miku's own page: their level, what they earned month by month, how their visits
// go (on time, time on site, approved), the clients' stars and comments, tips on what to improve,
// the disputes with the client's reason, and every report with its pay. All numbers come from
// permbledhjaEPunes() in src/lib/puna.ts; this screen only draws them (first version, before the
// UI redesign).
export default function PunaIme() {
  const router = useRouter();
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;
  const { vizitat, burimiVizitat, rifresko } = useDhenat();
  const vleresimet = useVleresimetEMia(burimiVizitat !== "demo");
  const p = permbledhjaEPunes(vizitat, uid, vleresimet.lista);
  const s = p.statistikat;
  const niveli = NIVELET[p.niveli.niveli];
  const maksEuro = Math.max(...p.muajt.map((m) => m.euro), 1);
  const maksYje = Math.max(...p.yjet, 1);
  const komentet = vleresimet.lista.filter((v) => v.komenti).slice(0, 3);

  return (
    <EkraniMeHero kicker="MIKU" title="Puna ime" subtitle={`${niveli.emri} · ${s.fituar} € të fituara`}>
      {burimiVizitat === "duke_ngarkuar" ? <SkeletiIListes rreshta={3} /> : null}
      {burimiVizitat === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          titulli="Puna nuk u ngarkua"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void rifresko() }}
        />
      ) : null}

      {/* the level */}
      <View style={styles.karta}>
        <View style={styles.rresht}>
          <View style={styles.ikona}>
            <UrezaIcon name={niveli.ikona} size={22} color={colors.petrol} strokeWidth={2.2} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.titulli}>{niveli.emri}</Text>
            <Text style={styles.nen}>{niveli.teksti}</Text>
          </View>
        </View>
        {p.niveli.tjetri ? (
          <>
            <View
              style={styles.shirit}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: p.niveli.tjetri.synimi, now: Math.min(p.niveli.tjetri.miratuara, p.niveli.tjetri.synimi) }}
            >
              <View
                style={[
                  styles.shiritPlot,
                  { width: `${Math.min(100, (p.niveli.tjetri.miratuara / p.niveli.tjetri.synimi) * 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.nen}>
              Për «{NIVELET[p.niveli.tjetri.niveli].emri}»: {Math.min(p.niveli.tjetri.miratuara, p.niveli.tjetri.synimi)} nga{" "}
              {p.niveli.tjetri.synimi} vizita të miratuara dhe të paktën {String(p.niveli.tjetri.yjetSynimi).replace(".", ",")}{" "}
              yje mesatarisht.
            </Text>
          </>
        ) : null}
      </View>

      {/* earnings */}
      <Text style={styles.seksioni}>Fitimet</Text>
      <View style={styles.karta}>
        <View style={styles.rresht}>
          <View style={styles.flex}>
            <Text style={styles.shuma}>{s.fituar} €</Text>
            <Text style={styles.nen}>të fituara gjithsej · {PJESA_E_MIKUT} € për vizitë të miratuar</Text>
          </View>
          <View style={styles.flexFund}>
            <Text style={styles.vleraVogel}>{s.fituarKeteMuaj} €</Text>
            <Text style={styles.nen}>këtë muaj</Text>
          </View>
        </View>
        <View style={styles.grafik} accessible accessibilityLabel={p.muajt.map((m) => `${m.emri}: ${m.euro} euro`).join(", ")}>
          {p.muajt.map((m) => (
            <View key={`${m.viti}-${m.muaji}`} style={styles.shtylla}>
              <Text style={styles.shtyllaVlera}>{m.euro > 0 ? `${m.euro}` : ""}</Text>
              <View style={styles.shtyllaHapesira}>
                <View style={[styles.shtyllaPlot, { height: `${(m.euro / maksEuro) * 100}%` }]} />
              </View>
              <Text style={styles.shtyllaEmri}>{m.emri}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.nen}>
          Në pritje: {s.nePritje} €{s.sipasVendimit > 0 ? ` · ${s.sipasVendimit} sipas vendimit të adminit` : ""}. Në prototip
          pagesa bëhet ende jashtë aplikacionit.
        </Text>
      </View>

      {/* how the visits go */}
      <Text style={styles.seksioni}>Vizitat</Text>
      <View style={styles.rrjeta}>
        <Treguesi ikona="check" vlera={String(s.teKryera)} etiketa="të kryera" />
        <Treguesi ikona="clock" vlera={String(s.aktive)} etiketa="aktive" />
        <Treguesi ikona="shield" vlera={shkallaEMiratimit(s) ?? "–"} etiketa="miratuar pa kundërshtim" />
        <Treguesi
          ikona="clock"
          vlera={p.perpikmeria.gjithsej ? `${Math.round((p.perpikmeria.neDate / p.perpikmeria.gjithsej) * 100)}%` : "–"}
          etiketa="në datën e kërkuar"
        />
        <Treguesi ikona="pin" vlera={p.kohet.neTerrenMin !== null ? `${p.kohet.neTerrenMin} min` : "–"} etiketa="mesatarisht në vend" />
        <Treguesi
          ikona="list"
          vlera={`${p.llojet.inspektim} · ${p.llojet.kujdes}`}
          etiketa="prona · prindër"
        />
      </View>

      {/* the clients' stars */}
      <Text style={styles.seksioni}>Vlerësimi nga klientët</Text>
      <View style={styles.karta}>
        {vleresimet.burimi === "mungon" ? (
          <Text style={styles.nen}>Vlerësimet shfaqen pasi të ekzekutohet supabase/vleresimi.sql.</Text>
        ) : p.vleresime === 0 ? (
          <Text style={styles.nen}>Ende asnjë vlerësim. Klienti të vlerëson pasi ta miratojë raportin.</Text>
        ) : (
          <>
            <View style={styles.rresht}>
              <Text style={styles.shuma}>{mesatarja(vleresimet.lista)}</Text>
              <View style={styles.flex}>
                <Yjet vlera={Math.round(p.mesYjet ?? 0)} madhesia={18} />
                <Text style={styles.nen}>nga {p.vleresime} {p.vleresime === 1 ? "vlerësim" : "vlerësime"}</Text>
              </View>
            </View>
            {p.yjet.map((n, i) => (
              <View key={i} style={styles.yllRresht} accessible accessibilityLabel={`${5 - i} yje: ${n}`}>
                <Text style={styles.yllNumri}>{5 - i}</Text>
                <UrezaIcon name="star" size={13} color={NGJYRA_E_YJEVE} fill={NGJYRA_E_YJEVE} />
                <View style={styles.yllShirit}>
                  <View style={[styles.yllPlot, { width: `${(n / maksYje) * 100}%` }]} />
                </View>
                <Text style={styles.yllNumri}>{n}</Text>
              </View>
            ))}
            {komentet.map((k) => (
              <View key={k.vizitaId} style={styles.koment}>
                <Yjet vlera={k.yjet} madhesia={13} />
                <Text style={styles.komentTeksti}>“{k.komenti}”</Text>
              </View>
            ))}
          </>
        )}
      </View>

      {/* what to improve */}
      <Text style={styles.seksioni}>Çka të përmirësosh</Text>
      {p.keshillat.map((k) => (
        <KartaEKeshilles key={k.titulli} keshilla={k} />
      ))}

      {p.kundershtime.length > 0 ? (
        <>
          <Text style={styles.seksioni}>Kundërshtimet</Text>
          {p.kundershtime.map((k) => (
            <Pressable
              key={k.vizitaId}
              style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
              onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: k.vizitaId } })}
              accessibilityRole="button"
            >
              <Text style={styles.titulli}>{dataShkurt(k.data)}</Text>
              {k.arsyeja ? <Text style={styles.komentTeksti}>“{k.arsyeja}”</Text> : null}
              <Text style={styles.nen}>
                {k.vendimi ? VENDIMET_E_ADMINIT[k.vendimi].titulli : "Pret vendimin e adminit"}
              </Text>
            </Pressable>
          ))}
        </>
      ) : null}

      {/* every report with its pay */}
      {p.pagesat.length > 0 ? (
        <>
          <Text style={styles.seksioni}>Pagesat</Text>
          <View style={styles.karta}>
            {p.pagesat.map(({ vizita, pagesa }, i) => (
              <Pressable
                key={vizita.id}
                style={({ pressed }) => [styles.pagesa, i > 0 && styles.ndarje, pressed && styles.shtypur]}
                onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${titulliIVizites(vizita.lloji)}, ${dataShkurt(vizita.data)}, ${PAGESAT[pagesa].emri}`}
              >
                <View style={styles.flex}>
                  <Text style={styles.pagesaTitulli}>{titulliIVizites(vizita.lloji)}</Text>
                  <Text style={styles.nen}>{dataShkurt(vizita.data)}</Text>
                </View>
                <Text style={styles.pagesaVlera}>{PAGESAT[pagesa].emri}</Text>
                <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </EkraniMeHero>
  );
}

function Treguesi({ ikona, vlera, etiketa }: { ikona: IconName; vlera: string; etiketa: string }) {
  return (
    <View style={styles.tregues} accessible accessibilityLabel={`${vlera} ${etiketa}`}>
      <UrezaIcon name={ikona} size={18} color={colors.petrol} strokeWidth={2.2} />
      <Text style={styles.vleraVogel}>{vlera}</Text>
      <Text style={styles.nen}>{etiketa}</Text>
    </View>
  );
}

function KartaEKeshilles({ keshilla: k }: { keshilla: Keshilla }) {
  const ngjyra =
    k.toni === "mire"
      ? { fg: colors.ok, bg: colors.okBg }
      : k.toni === "kujdes"
        ? { fg: colors.kujdes, bg: colors.kujdesBg }
        : { fg: colors.petrol, bg: colors.ikonaBg };
  return (
    <View style={[styles.keshille, { backgroundColor: ngjyra.bg }]}>
      <UrezaIcon name={k.ikona} size={20} color={ngjyra.fg} strokeWidth={2.2} />
      <View style={styles.flex}>
        <Text style={[styles.titulli, { color: ngjyra.fg }]}>{k.titulli}</Text>
        <Text style={styles.keshilleTeksti}>{k.teksti}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 2 },
  flexFund: { alignItems: "flex-end" },
  shtypur: { opacity: 0.85 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 10, ...hija.karta },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: {
    width: 44,
    height: 44,
    borderRadius: rrezja.ikona,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  seksioni: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  shuma: { color: colors.ink, fontSize: 32, lineHeight: 38, fontFamily: font.w800 },
  vleraVogel: { color: colors.ink, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  shirit: { height: 10, borderRadius: 5, backgroundColor: colors.background, overflow: "hidden" },
  shiritPlot: { height: 10, borderRadius: 5, backgroundColor: colors.teal },
  grafik: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 130, paddingTop: 4 },
  shtylla: { flex: 1, alignItems: "center", gap: 4 },
  shtyllaVlera: { color: colors.textSecondary, fontSize: 11, fontFamily: font.w700, height: 14 },
  shtyllaHapesira: { width: "70%", height: 80, justifyContent: "flex-end" },
  shtyllaPlot: { width: "100%", minHeight: 2, borderRadius: 6, backgroundColor: colors.teal },
  shtyllaEmri: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tregues: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    gap: 2,
    ...hija.karta,
  },
  yllRresht: { flexDirection: "row", alignItems: "center", gap: 6 },
  yllNumri: { width: 18, color: colors.textSecondary, fontSize: 13, fontFamily: font.w700, textAlign: "center" },
  yllShirit: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.background, overflow: "hidden" },
  yllPlot: { height: 8, borderRadius: 4, backgroundColor: NGJYRA_E_YJEVE },
  koment: { gap: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.background },
  komentTeksti: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  keshille: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderRadius: 16 },
  keshilleTeksti: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  pagesa: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  ndarje: { borderTopWidth: 1, borderTopColor: colors.background },
  pagesaTitulli: { color: colors.ink, fontSize: 15, fontFamily: font.w700 },
  pagesaVlera: { color: colors.petrol, fontSize: 13, fontFamily: font.w800, maxWidth: 140, textAlign: "right" },
});
