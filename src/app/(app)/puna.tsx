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
import {
  NIVELET,
  PAGESAT,
  permbledhjaEPunes,
  shkallaEMiratimit,
  type Keshilla,
  type MuajiIPunes,
  type NiveliIMikut,
  type NiveliITanishem,
  type StatistikatEPunes,
} from "@/lib/puna";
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

      <KartaENivelit niveli={p.niveli} mesYjet={p.mesYjet} />

      <KartaEFitimeve s={s} muajt={p.muajt} />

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

// ---------------------------------------------------------------------------------------------
// The level: a big badge, the three levels as a ladder, and how far the next one is.

const RENDI_I_NIVELEVE: NiveliIMikut[] = ["i_ri", "i_besuar", "i_shkelqyer"];

function KartaENivelit({ niveli: n, mesYjet }: { niveli: NiveliITanishem; mesYjet: number | null }) {
  const niveli = NIVELET[n.niveli];
  const iTanishem = RENDI_I_NIVELEVE.indexOf(n.niveli);
  const t = n.tjetri;
  const bere = t ? Math.min(t.miratuara, t.synimi) : 0;
  const yjetMjaftojne = t ? (mesYjet ?? 0) >= t.yjetSynimi : true;
  return (
    <View style={styles.niveli}>
      <View style={styles.rresht}>
        <View style={styles.niveliDistinktiv}>
          <UrezaIcon name={niveli.ikona} size={30} color={colors.ink} strokeWidth={2.2} fill={n.niveli === "i_shkelqyer" ? colors.ink : undefined} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.niveliKicker}>NIVELI YT</Text>
          <Text style={styles.niveliEmri} accessibilityRole="header">
            {niveli.emri}
          </Text>
          <Text style={styles.niveliTeksti}>{niveli.teksti}</Text>
        </View>
      </View>

      {/* the ladder: done levels filled, the current one ringed */}
      <View style={styles.shkalla} accessible accessibilityLabel={`Niveli ${iTanishem + 1} nga 3: ${niveli.emri}`}>
        {RENDI_I_NIVELEVE.map((id, i) => (
          <View key={id} style={styles.shkallaHapi}>
            <View style={[styles.shkallaPika, i <= iTanishem && styles.shkallaPikaBere, i === iTanishem && styles.shkallaPikaTani]}>
              <UrezaIcon
                name={NIVELET[id].ikona}
                size={14}
                color={i <= iTanishem ? colors.ink : colors.onHeroText}
                strokeWidth={2.4}
              />
            </View>
            <Text style={[styles.shkallaEmri, i === iTanishem && styles.shkallaEmriTani]} numberOfLines={1}>
              {NIVELET[id].emri.replace("Miku i ", "")}
            </Text>
          </View>
        ))}
      </View>

      {t ? (
        <View style={styles.tjetri}>
          <Text style={styles.tjetriTitulli}>Deri te «{NIVELET[t.niveli].emri}»</Text>
          <View
            style={styles.niveliShirit}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Deri te ${NIVELET[t.niveli].emri}`}
            accessibilityValue={{ min: 0, max: t.synimi, now: bere, text: `${bere} nga ${t.synimi} vizita të miratuara` }}
          >
            <View style={[styles.niveliShiritPlot, { width: `${(bere / t.synimi) * 100}%` }]} />
          </View>
          <View style={styles.kushtet}>
            <View style={styles.kushti}>
              <UrezaIcon name={bere >= t.synimi ? "check" : "doc"} size={14} color={colors.mint} strokeWidth={2.6} />
              <Text style={styles.kushtiTeksti}>
                {bere} nga {t.synimi} vizita të miratuara
              </Text>
            </View>
            <View style={styles.kushti}>
              <UrezaIcon name={yjetMjaftojne ? "check" : "star"} size={14} color={colors.amber} strokeWidth={2.6} />
              <Text style={styles.kushtiTeksti}>
                ★ {String(t.yjetSynimi).replace(".", ",")} mesatarisht
                {mesYjet !== null ? ` (ti: ${mesYjet.toFixed(1).replace(".", ",")})` : ""}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.kushti}>
          <UrezaIcon name="sparkle" size={14} color={colors.amber} strokeWidth={2.6} />
          <Text style={styles.kushtiTeksti}>Ke arritur nivelin më të lartë.</Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Earnings: the total as the screen's big number, this month as a badge, six months as bars
// (euros, with the reports sent under each month), and what still waits.

function KartaEFitimeve({ s, muajt }: { s: StatistikatEPunes; muajt: MuajiIPunes[] }) {
  const maks = Math.max(...muajt.map((m) => m.euro), 1);
  const kaFitime = muajt.some((m) => m.euro > 0);
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <Text style={styles.kicker}>FITIMET</Text>
        <View style={styles.distinktivOk}>
          <UrezaIcon name="sparkle" size={13} color={colors.ok} strokeWidth={2.4} />
          <Text style={styles.distinktivOkTeksti}>
            {s.fituarKeteMuaj > 0 ? `+${s.fituarKeteMuaj} €` : "0 €"} këtë muaj
          </Text>
        </View>
      </View>
      <View accessible accessibilityLabel={`${s.fituar} euro të fituara gjithsej`}>
        <Text style={styles.shuma}>
          {s.fituar}
          <Text style={styles.shumaEuro}> €</Text>
        </Text>
        <Text style={styles.nen}>të fituara gjithsej · {PJESA_E_MIKUT} € për çdo vizitë të miratuar</Text>
      </View>

      <View
        style={styles.grafik}
        accessible
        accessibilityLabel={`Fitimet e 6 muajve të fundit: ${muajt.map((m) => `${m.emri} ${m.euro} euro, ${m.vizita} raporte`).join("; ")}`}
      >
        {muajt.map((m, i) => {
          const tani = i === muajt.length - 1;
          return (
            <View key={`${m.viti}-${m.muaji}`} style={styles.shtylla}>
              <Text style={[styles.shtyllaVlera, tani && styles.shtyllaVleraTani]}>{m.euro > 0 ? `${m.euro} €` : ""}</Text>
              <View style={styles.shtyllaHapesira}>
                <View
                  style={[
                    styles.shtyllaPlot,
                    { height: `${m.euro > 0 ? Math.max(8, (m.euro / maks) * 100) : 0}%` },
                    tani && styles.shtyllaPlotTani,
                  ]}
                />
              </View>
              <Text style={[styles.shtyllaEmri, tani && styles.shtyllaEmriTani]}>{m.emri}</Text>
              <Text style={styles.shtyllaVizita}>{m.vizita > 0 ? `${m.vizita} rap.` : "·"}</Text>
            </View>
          );
        })}
      </View>
      {!kaFitime ? <Text style={styles.nen}>Shtyllat mbushen me vizitat e para të miratuara.</Text> : null}

      <View style={styles.rrjetaVogel}>
        <View style={[styles.pllake, { backgroundColor: colors.kujdesBg }]} accessible accessibilityLabel={`Në pritje: ${s.nePritje} euro`}>
          <UrezaIcon name="clock" size={18} color={colors.kujdes} strokeWidth={2.4} />
          <View>
            <Text style={styles.pllakeVlera}>{s.nePritje} €</Text>
            <Text style={[styles.pllakeFjala, { color: colors.kujdes }]}>Në pritje</Text>
          </View>
        </View>
        <View style={[styles.pllake, { backgroundColor: colors.ikonaBg }]} accessible accessibilityLabel={`Sipas vendimit të adminit: ${s.sipasVendimit} vizita`}>
          <UrezaIcon name="doc" size={18} color={colors.petrol} strokeWidth={2.4} />
          <View>
            <Text style={styles.pllakeVlera}>{s.sipasVendimit}</Text>
            <Text style={[styles.pllakeFjala, { color: colors.petrol }]}>Sipas adminit</Text>
          </View>
        </View>
      </View>
      <Text style={styles.nen}>Në prototip pagesa bëhet ende jashtë aplikacionit.</Text>
    </View>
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
  shuma: { color: colors.ink, fontSize: 44, lineHeight: 50, letterSpacing: -1, fontFamily: font.w800 },
  vleraVogel: { color: colors.ink, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  kicker: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  distinktivOk: { flexDirection: "row", alignItems: "center", gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.okBg },
  distinktivOkTeksti: { color: colors.ok, fontSize: 13, fontFamily: font.w800 },
  shumaEuro: { color: colors.teal, fontSize: 28, fontFamily: font.w800 },
  niveli: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 18, gap: 16, ...hija.karta },
  niveliDistinktiv: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.amber,
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  niveliKicker: { color: colors.mint, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  niveliEmri: { color: colors.white, fontSize: 24, lineHeight: 30, fontFamily: font.w800 },
  niveliTeksti: { color: colors.onHeroText, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  shkalla: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  shkallaHapi: { flex: 1, alignItems: "center", gap: 4 },
  shkallaPika: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  shkallaPikaBere: { backgroundColor: colors.mint },
  shkallaPikaTani: { backgroundColor: colors.amber, borderWidth: 3, borderColor: "rgba(255,255,255,0.35)" },
  shkallaEmri: { color: colors.onHeroText, fontSize: 12, fontFamily: font.w600 },
  shkallaEmriTani: { color: colors.white, fontFamily: font.w800 },
  tjetri: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.08)" },
  tjetriTitulli: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
  niveliShirit: { height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.14)", overflow: "hidden" },
  niveliShiritPlot: { height: 10, borderRadius: 5, backgroundColor: colors.mint },
  kushtet: { gap: 4 },
  kushti: { flexDirection: "row", alignItems: "center", gap: 6 },
  kushtiTeksti: { color: colors.onHeroText, fontSize: 13, lineHeight: 18, fontFamily: font.w600 },
  grafik: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 150, paddingTop: 4 },
  shtylla: { flex: 1, alignItems: "center", gap: 3, height: "100%" },
  shtyllaVlera: { color: colors.textSecondary, fontSize: 11, lineHeight: 14, fontFamily: font.w700 },
  shtyllaVleraTani: { color: colors.petrol, fontFamily: font.w800 },
  shtyllaHapesira: { flex: 1, width: "100%", maxWidth: 32, justifyContent: "flex-end", borderRadius: 8, backgroundColor: colors.background },
  shtyllaPlot: { width: "100%", borderRadius: 8, backgroundColor: "#A9D9CD" },
  shtyllaPlotTani: { backgroundColor: colors.teal },
  shtyllaEmri: { color: colors.textSecondary, fontSize: 12, lineHeight: 15, fontFamily: font.w700 },
  shtyllaEmriTani: { color: colors.petrol, fontFamily: font.w800 },
  shtyllaVizita: { color: colors.textSecondary, fontSize: 10, lineHeight: 12, fontFamily: font.w600 },
  rrjetaVogel: { flexDirection: "row", gap: 10 },
  pllake: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: rrezja.kartaVogel },
  pllakeVlera: { color: colors.ink, fontSize: 18, lineHeight: 22, fontFamily: font.w800 },
  pllakeFjala: { fontSize: 12, fontFamily: font.w800 },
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
