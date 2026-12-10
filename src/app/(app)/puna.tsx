import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { NGJYRA_E_YJEVE, Yjet } from "@/components/Yjet";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { PJESA_E_MIKUT, PJESA_E_MIKUT_E_PARE, PJESA_E_MIKUT_URGJENT, pjesaEMikut } from "@/lib/kushtet";
import { marrjetEMikut, usePagesatEMia } from "@/lib/pagesat";
import {
  NIVELET,
  pamjaEPageses,
  permbledhjaEPunes,
  shkallaEMiratimit,
  type Keshilla,
  type MuajiIPunes,
  type NiveliIMikut,
  type NiveliITanishem,
  type PermbledhjaEPunes,
  type StatistikatEPunes,
} from "@/lib/puna";
import { useSesioni } from "@/lib/sesioni";
import { FJALET_E_YJEVE, mesatarja, useVleresimetEMia, type BurimiIVleresimeve, type Vleresimi } from "@/lib/vleresimi";
import { VENDIMET_E_ADMINIT, dataShkurt, titulliIVizites } from "@/lib/vizitat";

// "Puna ime", the Miku's own page: their level, what they earned month by month, how their visits
// go (on time, time on site, approved), the clients' stars and comments, tips on what to improve,
// the disputes with the client's reason, and every report with its pay. All numbers come from
// permbledhjaEPunes() in src/lib/puna.ts; this screen only draws them, with every chart also
// read out in words for screen readers.
export default function PunaIme() {
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;
  const { vizitat, burimiVizitat, rifresko } = useDhenat();
  const vleresimet = useVleresimetEMia(burimiVizitat !== "demo");
  // the pay the admin recorded as handed over (supabase/pagesat.sql)
  const { pagesat: pagesatEMia } = usePagesatEMia(burimiVizitat !== "demo");
  const p = permbledhjaEPunes(vizitat, uid, vleresimet.lista, marrjetEMikut(pagesatEMia));
  const s = p.statistikat;
  const niveli = NIVELET[p.niveli.niveli];
  // until the visits have arrived the numbers would all be zero ("Miku i ri", 0 €), which reads as
  // a fact; so the cards wait for the data, and the loading or error state stands alone
  const gati = burimiVizitat !== "duke_ngarkuar" && burimiVizitat !== "pa_lidhje";

  return (
    <EkraniMeHero
      kicker="MIKU"
      title="Puna ime"
      subtitle={gati ? `${niveli.emri} · ${s.fituar} € të fituara` : "Niveli, fitimet dhe vlerësimet e tua."}
    >
      {burimiVizitat === "duke_ngarkuar" ? <SkeletiIListes rreshta={3} /> : null}
      {burimiVizitat === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          titulli="Puna nuk u ngarkua"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void rifresko() }}
        />
      ) : null}

      {gati ? (
        <>
          <KartaENivelit niveli={p.niveli} mesYjet={p.mesYjet} />

          <KartaEFitimeve s={s} muajt={p.muajt} marre={p.marre} paMarre={p.paMarre} />

          <KartaEVizitave p={p} />

          <KartaEVleresimit p={p} vleresimet={vleresimet.lista} burimi={vleresimet.burimi} />

          <SeksioniIKeshillave keshillat={p.keshillat} />
          <SeksioniIKundershtimeve kundershtime={p.kundershtime} />
          <SeksioniIPagesave pagesat={p.pagesat} />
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
          <UrezaIcon name={niveli.ikona} size={24} color={colors.ink} strokeWidth={2.2} fill={n.niveli === "i_shkelqyer" ? colors.ink : undefined} />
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
              <UrezaIcon name={bere >= t.synimi ? "check" : "doc"} size={14} color={colors.letra} strokeWidth={2.6} />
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

function KartaEFitimeve({
  s,
  muajt,
  marre = 0,
  paMarre = 0,
}: {
  s: StatistikatEPunes;
  muajt: MuajiIPunes[];
  marre?: number;
  paMarre?: number;
}) {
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
        <Text style={styles.nen}>të fituara gjithsej · {PJESA_E_MIKUT} € për çdo vizitë të miratuar, {PJESA_E_MIKUT_URGJENT} € për urgjente, {PJESA_E_MIKUT_E_PARE} € për vizitën e parë të një klienti</Text>
      </View>

      {/* the money in hand: what the admin recorded as handed over, and what is earned but still to come */}
      {marre > 0 || paMarre > 0 ? (
        <View
          style={styles.marrja}
          accessible
          accessibilityLabel={`Marrë ${marre} euro. Pa marrë ende ${paMarre} euro.`}
        >
          <View style={styles.marrjaShirit}>
            <View style={[styles.marrjaPlot, { flex: marre }]} />
            <View style={{ flex: paMarre }} />
          </View>
          <View style={styles.rrjetaVogel}>
            <View style={[styles.pllake, { backgroundColor: colors.okBg }]}>
              <UrezaIcon name="check" size={18} color={colors.ok} strokeWidth={2.6} />
              <View>
                <Text style={styles.pllakeVlera}>{marre} €</Text>
                <Text style={[styles.pllakeFjala, { color: colors.ok }]}>Marrë</Text>
              </View>
            </View>
            <View style={[styles.pllake, { backgroundColor: paMarre > 0 ? colors.kujdesBg : colors.neutralBg }]}>
              <UrezaIcon name="clock" size={18} color={paMarre > 0 ? colors.kujdes : colors.neutral} strokeWidth={2.4} />
              <View>
                <Text style={styles.pllakeVlera}>{paMarre} €</Text>
                <Text style={[styles.pllakeFjala, { color: paMarre > 0 ? colors.kujdes : colors.neutral }]}>Pa marrë ende</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}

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

// ---------------------------------------------------------------------------------------------
// Visits: a ring for "on the requested day" (with before / after as their own colours and words),
// tiles with icon + number + word, and the split between property and parent visits.

const RRETHI = { madhesia: 108, trashesia: 13 };

// One colour per state, shared by the ring and its legend, so each part matches its word.
const NGJYRAT_E_PERPIKMERISE = {
  neDate: { unaza: colors.ok, ikona: colors.white, numri: colors.ok },
  para: { unaza: colors.amber, ikona: colors.ink, numri: colors.kujdes },
  pas: { unaza: colors.error, ikona: colors.white, numri: colors.error },
};

function UnazaEPerpikmerise({ p }: { p: PermbledhjaEPunes["perpikmeria"] }) {
  const r = (RRETHI.madhesia - RRETHI.trashesia) / 2;
  const perimetri = 2 * Math.PI * r;
  const pjeset = [
    { vlera: p.neDate, ngjyra: NGJYRAT_E_PERPIKMERISE.neDate.unaza },
    { vlera: p.para, ngjyra: NGJYRAT_E_PERPIKMERISE.para.unaza },
    { vlera: p.pas, ngjyra: NGJYRAT_E_PERPIKMERISE.pas.unaza },
  ];
  let kaluar = 0;
  const perqindja = p.gjithsej ? Math.round((p.neDate / p.gjithsej) * 100) : null;
  return (
    <View style={styles.unaza}>
      <Svg width={RRETHI.madhesia} height={RRETHI.madhesia}>
        <Circle
          cx={RRETHI.madhesia / 2}
          cy={RRETHI.madhesia / 2}
          r={r}
          stroke={colors.neutralBg}
          strokeWidth={RRETHI.trashesia}
          fill="none"
        />
        {p.gjithsej > 0
          ? pjeset.map((pj, i) => {
              if (pj.vlera === 0) return null;
              const gjatesia = (pj.vlera / p.gjithsej) * perimetri;
              // a small white gap between touching parts, unless it is the only one
              const hapesira = pj.vlera === p.gjithsej ? 0 : 3;
              const el = (
                <Circle
                  key={i}
                  cx={RRETHI.madhesia / 2}
                  cy={RRETHI.madhesia / 2}
                  r={r}
                  stroke={pj.ngjyra}
                  strokeWidth={RRETHI.trashesia}
                  fill="none"
                  strokeDasharray={`${Math.max(0, gjatesia - hapesira)} ${perimetri}`}
                  strokeDashoffset={-kaluar}
                  transform={`rotate(-90 ${RRETHI.madhesia / 2} ${RRETHI.madhesia / 2})`}
                />
              );
              kaluar += gjatesia;
              return el;
            })
          : null}
      </Svg>
      <View style={styles.unazaMes}>
        <Text style={styles.unazaNumri}>{perqindja === null ? "–" : `${perqindja}%`}</Text>
        <Text style={styles.unazaFjala}>në datë</Text>
      </View>
    </View>
  );
}

function KartaEVizitave({ p }: { p: PermbledhjaEPunes }) {
  const s = p.statistikat;
  const pp = p.perpikmeria;
  const legjenda = [
    { ikona: "check" as const, fjala: "Në datën e kërkuar", n: pp.neDate, ngjyra: NGJYRAT_E_PERPIKMERISE.neDate },
    { ikona: "clock" as const, fjala: "Para datës", n: pp.para, ngjyra: NGJYRAT_E_PERPIKMERISE.para },
    { ikona: "warning" as const, fjala: "Me vonesë", n: pp.pas, ngjyra: NGJYRAT_E_PERPIKMERISE.pas },
  ];
  const gjithsejLlojet = p.llojet.inspektim + p.llojet.kujdes;
  return (
    <>
      <Text style={styles.seksioni}>Vizitat</Text>
      <View style={styles.karta}>
        <View
          style={styles.rresht}
          accessible
          accessibilityLabel={
            pp.gjithsej
              ? `Përpikmëria: ${pp.neDate} në datën e kërkuar, ${pp.para} para datës, ${pp.pas} me vonesë, nga ${pp.gjithsej} vizita`
              : "Përpikmëria: ende asnjë vizitë e nisur"
          }
        >
          <UnazaEPerpikmerise p={pp} />
          <View style={styles.legjenda}>
            <Text style={styles.titulli}>A shkon në kohë?</Text>
            {legjenda.map((l) => (
              <View key={l.fjala} style={styles.legjendaRresht}>
                <View style={[styles.legjendaIkona, { backgroundColor: l.ngjyra.unaza }]}>
                  <UrezaIcon name={l.ikona} size={12} color={l.ngjyra.ikona} strokeWidth={2.8} />
                </View>
                <Text style={styles.legjendaFjala} numberOfLines={1}>
                  {l.fjala}
                </Text>
                <Text style={[styles.legjendaNumri, { color: l.ngjyra.numri }]}>{l.n}</Text>
              </View>
            ))}
          </View>
        </View>
        {pp.gjithsej === 0 ? <Text style={styles.nen}>Unaza mbushet pasi të nisësh vizitën e parë.</Text> : null}
      </View>

      <View style={styles.rrjeta}>
        <Treguesi ikona="check" vlera={String(s.teKryera)} etiketa="Të kryera" fg={colors.ok} bg={colors.okBg} />
        <Treguesi ikona="clock" vlera={String(s.aktive)} etiketa="Aktive" fg={colors.petrol} bg={colors.ikonaBg} />
        <Treguesi ikona="shield" vlera={shkallaEMiratimit(s) ?? "–"} etiketa="Miratuar pa kundërshtim" fg={colors.ok} bg={colors.okBg} />
        <Treguesi
          ikona="pin"
          vlera={p.kohet.neTerrenMin !== null ? `${p.kohet.neTerrenMin} min` : "–"}
          etiketa="Mesatarisht në vend"
          fg={colors.teal}
          bg={colors.ikonaBg}
        />
        <Treguesi
          ikona="bolt"
          vlera={p.kohet.derisaDergohetOre !== null ? `${p.kohet.derisaDergohetOre} orë` : "–"}
          etiketa="Nga pranimi te raporti"
          fg={colors.kujdes}
          bg={colors.kujdesBg}
        />
        <Treguesi ikona="doc" vlera={String(gjithsejLlojet)} etiketa="Raporte të dërguara" fg={colors.petrol} bg={colors.ikonaBg} />
      </View>

      {gjithsejLlojet > 0 ? (
        <View
          style={styles.karta}
          accessible
          accessibilityLabel={`Raportet sipas llojit: ${p.llojet.inspektim} prona, ${p.llojet.kujdes} prindër`}
        >
          <Text style={styles.titulli}>Prona apo prindër</Text>
          <View style={styles.ndarjaShirit}>
            {p.llojet.inspektim > 0 ? (
              <View style={[styles.ndarjaPjese, { flex: p.llojet.inspektim, backgroundColor: colors.petrol }]} />
            ) : null}
            {p.llojet.kujdes > 0 ? (
              <View style={[styles.ndarjaPjese, { flex: p.llojet.kujdes, backgroundColor: colors.amber }]} />
            ) : null}
          </View>
          <View style={styles.rresht}>
            <View style={[styles.rresht, styles.flex]}>
              <UrezaIcon name="home" size={16} color={colors.petrol} strokeWidth={2.4} />
              <Text style={styles.legjendaFjala}>Prona: {p.llojet.inspektim}</Text>
            </View>
            <View style={styles.rresht}>
              <UrezaIcon name="heart" size={16} color={colors.kujdes} strokeWidth={2.4} />
              <Text style={styles.legjendaFjala}>Prindër: {p.llojet.kujdes}</Text>
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

function Treguesi({
  ikona,
  vlera,
  etiketa,
  fg,
  bg,
}: {
  ikona: IconName;
  vlera: string;
  etiketa: string;
  fg: string;
  bg: string;
}) {
  return (
    <View style={styles.tregues} accessible accessibilityLabel={`${etiketa}: ${vlera}`}>
      <View style={[styles.treguesIkona, { backgroundColor: bg }]}>
        <UrezaIcon name={ikona} size={18} color={fg} strokeWidth={2.4} />
      </View>
      <Text style={styles.vleraVogel} numberOfLines={1}>
        {vlera}
      </Text>
      <Text style={styles.treguesFjala} numberOfLines={2}>
        {etiketa}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// The clients' stars, as in an app store: the big average with five stars, a bar per star
// count, and the last three comments.

function KartaEVleresimit({
  p,
  vleresimet,
  burimi,
}: {
  p: PermbledhjaEPunes;
  vleresimet: Vleresimi[];
  burimi: BurimiIVleresimeve;
}) {
  const maks = Math.max(...p.yjet, 1);
  const mes = mesatarja(vleresimet);
  const komentet = vleresimet.filter((v) => (v.komenti ?? "").trim() !== "").slice(0, 3);
  return (
    <>
      <Text style={styles.seksioni}>Vlerësimi nga klientët</Text>
      <View style={styles.karta}>
        {burimi === "mungon" ? (
          <Text style={styles.nen}>Vlerësimet shfaqen pasi të ekzekutohet supabase/vleresimi.sql.</Text>
        ) : p.vleresime === 0 ? (
          <View style={styles.rresht}>
            <View style={[styles.treguesIkona, { backgroundColor: colors.kujdesBg }]}>
              <UrezaIcon name="star" size={18} color={NGJYRA_E_YJEVE} strokeWidth={2.2} />
            </View>
            <Text style={[styles.nen, styles.flex]}>Ende asnjë vlerësim. Klienti të vlerëson pasi ta miratojë raportin.</Text>
          </View>
        ) : (
          <>
            <View style={styles.yjetKrye}>
              <View
                style={styles.yjetMes}
                accessible
                accessibilityLabel={`Mesatarja: ${mes} nga 5 yje, nga ${p.vleresime} ${p.vleresime === 1 ? "vlerësim" : "vlerësime"}`}
              >
                <Text style={styles.yjetNumri}>{mes}</Text>
                <Yjet vlera={Math.round(p.mesYjet ?? 0)} madhesia={14} />
                <Text style={styles.nen}>
                  {p.vleresime} {p.vleresime === 1 ? "vlerësim" : "vlerësime"}
                </Text>
              </View>
              <View style={styles.yjetShiritat}>
                {p.yjet.map((n, i) => (
                  <View
                    key={i}
                    style={styles.yllRresht}
                    accessible
                    accessibilityLabel={`${5 - i} yje (${FJALET_E_YJEVE[5 - i]}): ${n}`}
                  >
                    <Text style={styles.yllNumri}>{5 - i}</Text>
                    <UrezaIcon name="star" size={12} color={NGJYRA_E_YJEVE} fill={NGJYRA_E_YJEVE} />
                    <View style={styles.yllShirit}>
                      <View style={[styles.yllPlot, { width: `${(n / maks) * 100}%` }]} />
                    </View>
                    <Text style={styles.yllSa}>{n}</Text>
                  </View>
                ))}
              </View>
            </View>
            {komentet.length > 0 ? <Text style={styles.titulli}>Komentet e fundit</Text> : null}
            {komentet.map((k) => (
              <View key={k.vizitaId} style={styles.koment}>
                <View style={styles.komentKrye}>
                  <Yjet vlera={k.yjet} madhesia={13} />
                  <Text style={styles.komentData}>{dataShkurt(k.krijuarAt.slice(0, 10))}</Text>
                </View>
                <Text style={styles.komentTeksti}>“{k.komenti}”</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// What to improve: one card per tip, coloured by its tone (green when all is well), with an icon
// and a word so the tone never rests on colour alone.

const TONET: Record<Keshilla["toni"], { fg: string; bg: string; fjala: string }> = {
  mire: { fg: colors.ok, bg: colors.okBg, fjala: "Mirë" },
  kujdes: { fg: colors.kujdes, bg: colors.kujdesBg, fjala: "Kujdes" },
  info: { fg: colors.petrol, bg: colors.ikonaBg, fjala: "Info" },
};

function SeksioniIKeshillave({ keshillat }: { keshillat: Keshilla[] }) {
  if (keshillat.length === 0) return null;
  const kujdes = keshillat.filter((k) => k.toni === "kujdes").length;
  return (
    <>
      <View style={styles.seksioniKrye}>
        <Text style={styles.seksioni}>Çka të përmirësosh</Text>
        {kujdes > 0 ? (
          <View style={[styles.distinktivVogel, { backgroundColor: colors.kujdesBg }]}>
            <UrezaIcon name="warning" size={12} color={colors.kujdes} strokeWidth={2.6} />
            <Text style={[styles.distinktivVogelTeksti, { color: colors.kujdes }]}>{kujdes}</Text>
          </View>
        ) : (
          <View style={[styles.distinktivVogel, { backgroundColor: colors.okBg }]}>
            <UrezaIcon name="check" size={12} color={colors.ok} strokeWidth={2.6} />
            <Text style={[styles.distinktivVogelTeksti, { color: colors.ok }]}>Në rregull</Text>
          </View>
        )}
      </View>
      {keshillat.map((k) => {
        const t = TONET[k.toni];
        return (
          <View
            key={k.titulli}
            style={[styles.keshille, { backgroundColor: t.bg, borderLeftColor: t.fg }]}
            accessible
            accessibilityLabel={`${t.fjala}: ${k.titulli}. ${k.teksti}`}
          >
            <View style={[styles.keshilleIkona, { backgroundColor: colors.white }]}>
              <UrezaIcon name={k.ikona} size={20} color={t.fg} strokeWidth={2.3} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.titulli, { color: t.fg }]}>{k.titulli}</Text>
              <Text style={styles.keshilleTeksti}>{k.teksti}</Text>
            </View>
          </View>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Disputes: the client's reason in quotes and the admin's decision as a badge (or "waiting").

function SeksioniIKundershtimeve({ kundershtime }: { kundershtime: PermbledhjaEPunes["kundershtime"] }) {
  const router = useRouter();
  if (kundershtime.length === 0) return null;
  return (
    <>
      <Text style={styles.seksioni}>Kundërshtimet</Text>
      {kundershtime.map((k) => {
        const pamja = k.pagesa ? pamjaEPageses(k.pagesa, k) : null;
        const ngjyra = pamja ? NGJYRAT_E_PAGESES[pamja.ngjyra] : NGJYRAT_E_PAGESES.kujdes;
        return (
          <Pressable
            key={k.vizitaId}
            style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
            onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: k.vizitaId } })}
            accessibilityRole="button"
            accessibilityLabel={`Kundërshtim, ${dataShkurt(k.data)}. ${k.arsyeja ? `Arsyeja: ${k.arsyeja}. ` : ""}${k.vendimi ? VENDIMET_E_ADMINIT[k.vendimi].titulli : "Pret vendimin e adminit"}`}
          >
            <View style={styles.krye}>
              <View style={[styles.rresht, styles.flex]}>
                <View style={[styles.treguesIkona, { backgroundColor: colors.kujdesBg }]}>
                  <UrezaIcon name="warning" size={18} color={colors.kujdes} strokeWidth={2.4} />
                </View>
                <Text style={styles.titulli}>{dataShkurt(k.data)}</Text>
              </View>
              <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
            </View>
            {k.arsyeja ? (
              <View style={styles.thonjezat}>
                <Text style={styles.komentTeksti}>“{k.arsyeja}”</Text>
                <Text style={styles.nen}>— arsyeja e klientit</Text>
              </View>
            ) : null}
            <View style={[styles.distinktivVogel, { backgroundColor: ngjyra.bg, alignSelf: "flex-start" }]}>
              <UrezaIcon name={k.vendimi ? (pamja?.ikona ?? "doc") : "clock"} size={13} color={ngjyra.fg} strokeWidth={2.6} />
              <Text style={[styles.distinktivVogelTeksti, { color: ngjyra.fg }]}>
                {k.vendimi ? VENDIMET_E_ADMINIT[k.vendimi].titulli : "Pret vendimin e adminit"}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Payments: every report with its date, kind, amount and a coloured badge (colour + icon + word).

const NGJYRAT_E_PAGESES = {
  ok: { fg: colors.ok, bg: colors.okBg },
  kujdes: { fg: colors.kujdes, bg: colors.kujdesBg },
  petrol: { fg: colors.petrol, bg: colors.ikonaBg },
  gabim: { fg: colors.error, bg: colors.errorBg },
};

function SeksioniIPagesave({ pagesat }: { pagesat: PermbledhjaEPunes["pagesat"] }) {
  const router = useRouter();
  if (pagesat.length === 0) return null;
  return (
    <>
      <Text style={styles.seksioni}>Pagesat</Text>
      <View style={styles.karta}>
        {pagesat.map(({ vizita, pagesa, marre }, i) => {
          const pamja = pamjaEPageses(pagesa, vizita);
          const ngjyra = NGJYRAT_E_PAGESES[pamja.ngjyra];
          const shuma =
            pagesa === "fituar" || pagesa === "ne_pritje" ? `${pjesaEMikut(vizita)} €` : pagesa === "pa_pagese" ? "0 €" : "–";
          return (
            <Pressable
              key={vizita.id}
              style={({ pressed }) => [styles.pagesa, i > 0 && styles.ndarje, pressed && styles.shtypur]}
              onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${titulliIVizites(vizita.lloji)}, ${dataShkurt(vizita.data)}, ${pamja.emri}${marre ? `, marrë ${dataShkurt(marre.paguarMe)}` : ""}`}
            >
              <View style={[styles.treguesIkona, { backgroundColor: ngjyra.bg }]}>
                <UrezaIcon name={vizita.lloji === "kujdes" ? "heart" : "home"} size={18} color={ngjyra.fg} strokeWidth={2.3} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.pagesaTitulli} numberOfLines={1}>
                  {titulliIVizites(vizita.lloji)}
                </Text>
                <View style={[styles.distinktivVogel, { backgroundColor: ngjyra.bg, alignSelf: "flex-start" }]}>
                  <UrezaIcon name={pamja.ikona} size={12} color={ngjyra.fg} strokeWidth={2.6} />
                  <Text style={[styles.distinktivVogelTeksti, { color: ngjyra.fg }]} numberOfLines={1}>
                    {pamja.emri}
                  </Text>
                </View>
              </View>
              <View style={styles.pagesaDjathtas}>
                <Text style={[styles.pagesaShuma, pagesa === "pa_pagese" && { color: colors.error }]}>{shuma}</Text>
                <Text style={styles.nen}>{dataShkurt(vizita.data)}</Text>
                {/* the money handed over, as the admin recorded it */}
                {marre ? (
                  <View style={[styles.distinktivVogel, { backgroundColor: colors.okBg }]}>
                    <UrezaIcon name="check" size={11} color={colors.ok} strokeWidth={2.8} />
                    <Text style={[styles.distinktivVogelTeksti, { color: colors.ok }]}>Marrë {dataShkurt(marre.paguarMe)}</Text>
                  </View>
                ) : pagesa === "fituar" ? (
                  <View style={[styles.distinktivVogel, { backgroundColor: colors.kujdesBg }]}>
                    <UrezaIcon name="clock" size={11} color={colors.kujdes} strokeWidth={2.6} />
                    <Text style={[styles.distinktivVogelTeksti, { color: colors.kujdes }]}>Pa marrë ende</Text>
                  </View>
                ) : null}
              </View>
              <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 2 },
  flexFund: { alignItems: "flex-end" },
  shtypur: { opacity: 0.85 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 8, ...hija.karta },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: {
    width: 44,
    height: 44,
    borderRadius: rrezja.ikona,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  seksioni: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  shuma: { color: colors.ink, fontSize: 34, lineHeight: 40, letterSpacing: -0.5, fontFamily: font.w800 },
  vleraVogel: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  kicker: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  distinktivOk: { flexDirection: "row", alignItems: "center", gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.okBg },
  distinktivOkTeksti: { color: colors.ok, fontSize: 14, fontFamily: font.w800 },
  shumaEuro: { color: colors.teal, fontSize: 20, fontFamily: font.w800 },
  niveli: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 14, gap: 12, ...hija.karta },
  niveliDistinktiv: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.amber,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  niveliKicker: { color: colors.letra, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  niveliEmri: { color: colors.white, fontSize: 20, lineHeight: 25, fontFamily: font.w800 },
  niveliTeksti: { color: colors.onHeroText, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  shkalla: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  shkallaHapi: { flex: 1, alignItems: "center", gap: 4 },
  shkallaPika: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  shkallaPikaBere: { backgroundColor: colors.letra },
  shkallaPikaTani: { backgroundColor: colors.amber, borderWidth: 3, borderColor: "rgba(255,255,255,0.35)" },
  shkallaEmri: { color: colors.onHeroText, fontSize: 12, fontFamily: font.w600 },
  shkallaEmriTani: { color: colors.white, fontFamily: font.w800 },
  tjetri: { gap: 6, padding: 10, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)" },
  tjetriTitulli: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
  niveliShirit: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.14)", overflow: "hidden" },
  niveliShiritPlot: { height: 8, borderRadius: 4, backgroundColor: colors.letra },
  kushtet: { gap: 4 },
  kushti: { flexDirection: "row", alignItems: "center", gap: 6 },
  kushtiTeksti: { color: colors.onHeroText, fontSize: 14, lineHeight: 18, fontFamily: font.w600 },
  grafik: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 112, paddingTop: 2 },
  shtylla: { flex: 1, alignItems: "center", gap: 3, height: "100%" },
  shtyllaVlera: { color: colors.textSecondary, fontSize: 12, lineHeight: 14, fontFamily: font.w700 },
  shtyllaVleraTani: { color: colors.petrol, fontFamily: font.w800 },
  shtyllaHapesira: { flex: 1, width: "100%", maxWidth: 26, justifyContent: "flex-end", borderRadius: 8, backgroundColor: colors.background },
  shtyllaPlot: { width: "100%", borderRadius: 8, backgroundColor: "#B8CCD4" },
  shtyllaPlotTani: { backgroundColor: colors.teal },
  shtyllaEmri: { color: colors.textSecondary, fontSize: 12, lineHeight: 15, fontFamily: font.w700 },
  shtyllaEmriTani: { color: colors.petrol, fontFamily: font.w800 },
  shtyllaVizita: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w600 },
  marrja: { gap: 8 },
  marrjaShirit: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: colors.kujdesBg },
  marrjaPlot: { backgroundColor: colors.ok, borderRadius: 4 },
  rrjetaVogel: { flexDirection: "row", gap: 10 },
  pllake: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: rrezja.kartaVogel },
  pllakeVlera: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  pllakeFjala: { fontSize: 12, fontFamily: font.w800 },
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tregues: {
    flexBasis: "30%",
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: rrezja.kartaVogel,
    padding: 10,
    gap: 3,
    ...hija.karta,
  },
  treguesIkona: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  treguesFjala: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w700 },
  unaza: { width: RRETHI.madhesia, height: RRETHI.madhesia },
  unazaMes: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  unazaNumri: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  unazaFjala: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  legjenda: { flex: 1, minWidth: 0, gap: 8 },
  legjendaRresht: { flexDirection: "row", alignItems: "center", gap: 8 },
  legjendaIkona: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  legjendaFjala: { flexShrink: 1, color: colors.ink, fontSize: 14, fontFamily: font.w600 },
  legjendaNumri: { marginLeft: "auto", fontSize: 16, fontFamily: font.w800 },
  ndarjaShirit: { flexDirection: "row", gap: 3, height: 14, borderRadius: 7, overflow: "hidden" },
  ndarjaPjese: { height: "100%" },
  yjetKrye: { flexDirection: "row", alignItems: "center", gap: 16 },
  yjetMes: { alignItems: "center", gap: 3, minWidth: 84 },
  yjetNumri: { color: colors.ink, fontSize: 34, lineHeight: 40, letterSpacing: -0.5, fontFamily: font.w800 },
  yjetShiritat: { flex: 1, gap: 5 },
  yllRresht: { flexDirection: "row", alignItems: "center", gap: 6 },
  yllNumri: { width: 12, color: colors.textSecondary, fontSize: 12, fontFamily: font.w700, textAlign: "center" },
  yllSa: { width: 20, color: colors.textSecondary, fontSize: 12, fontFamily: font.w700, textAlign: "right" },
  yllShirit: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.background, overflow: "hidden" },
  yllPlot: { height: 10, borderRadius: 5, backgroundColor: NGJYRA_E_YJEVE },
  koment: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: colors.kujdesBg },
  komentKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  komentData: { color: colors.kujdes, fontSize: 12, fontFamily: font.w700 },
  komentTeksti: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  keshille: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 16, borderLeftWidth: 4 },
  keshilleIkona: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  seksioniKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  distinktivVogel: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13, maxWidth: "100%" },
  distinktivVogelTeksti: { fontSize: 12, fontFamily: font.w800, flexShrink: 1 },
  thonjezat: { gap: 2, paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: colors.kujdesBg },
  pagesaDjathtas: { alignItems: "flex-end", gap: 2 },
  pagesaShuma: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  keshilleTeksti: { color: colors.ink, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  pagesa: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  ndarje: { borderTopWidth: 1, borderTopColor: colors.background },
  pagesaTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
});
