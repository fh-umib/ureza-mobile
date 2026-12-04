import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { GrafikuIDiteve, ListaEShiritave, PllakaETreguesit } from "@/components/PaneliGrafiket";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font } from "@/constants/ureza";
import { usePaneliIAdminit, type MikuPerAdminin } from "@/lib/admini";
import { useShpenzimiAI, type ShpenzimiAI } from "@/lib/ai";
import { useDhenat } from "@/lib/dhenat";
import { MUNGON_NJEREZIT_SQL, permbledhjaENjerezve, useNjerezit } from "@/lib/njerezit";
import { MUNGON_PAGESAT_SQL, euroNeTekst, permbledhjaEPagesave, usePagesatEAdminit } from "@/lib/pagesat";
import { MUNGON_PRITJA_SQL, eshteUrgjente, useKerkesatPaMik } from "@/lib/pritja";
import { useProfili } from "@/lib/profili";
import { MUNGON_TESTIMET_SQL, useTestimet } from "@/lib/testimet";
import {
  LLOJET_E_VIZITES,
  STATUSET,
  VENDIMET_E_ADMINIT,
  dataMeOre,
  dataShkurt,
  oraNeTekst,
  titulliIVizites,
  type Statusi,
  type Vizita,
} from "@/lib/vizitat";

// The Admin's home (design: Admin paneli), a dashboard:
//   1. the cases that wait for a decision (the one number that asks the admin to act);
//   2. the key figures, the requests of the last 14 days, where the visits are, their kinds;
//   3. the disputed reports (opening one shows the evidence and the decision form);
//   4. the Mikus and their verification;
//   5. the people: active Mikus and clients, deletion requests (/njerezit, supabase/njerezit.sql).
// Every figure is a number from treguesit_e_panelit() (supabase/admini.sql): the admin never
// reads a visit that was not disputed.

// The steps of a visit, in order, for the "Ku janë vizitat" bars.
const RENDI_I_STATUSEVE: Statusi[] = ["kerkuar", "pranuar", "vizita", "raporti_gati", "miratuar", "kundershtuar"];

// 3.4 -> "3,4 orë"; 0.5 -> "30 min"; 60 -> "2,5 ditë" (Albanian decimal comma)
function kohaNeTekst(ore: number | null): string {
  if (ore === null) return "—";
  const me1 = (n: number) => n.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  if (ore < 1) return `${Math.max(1, Math.round(ore * 60))} min`;
  if (ore < 48) return `${me1(ore)} orë`;
  return `${me1(ore / 24)} ditë`;
}

export default function Paneli() {
  const router = useRouter();
  const { profili } = useProfili();
  const paneli = usePaneliIAdminit();
  // today's AI spend (numbers only, supabase/ai.sql)
  const ai = useShpenzimiAI(profili?.roli === "admin");
  const { vizitat, pronat, burimiVizitat, rifresko: rifreskoVizitat } = useDhenat();
  const [filtriMikut, setFiltriMikut] = useState<"pritje" | "te_gjithe">("pritje");

  // new disputes may have arrived since the visits were loaded
  useFocusEffect(
    useCallback(() => {
      void rifreskoVizitat();
    }, [rifreskoVizitat]),
  );

  function rifreskoKrejt() {
    void paneli.rifresko();
    void ai.rifresko();
    void rifreskoVizitat();
  }

  // --- the disputed cases (they come through DhenatProvider: the admin reads only these visits)
  const teKundershtuara = vizitat.filter((v) => v.statusi === "kundershtuar");
  const teHapura = teKundershtuara
    .filter((v) => !v.shqyrtuarAt)
    .sort((a, b) => (a.vendosurAt ?? a.krijuar).localeCompare(b.vendosurAt ?? b.krijuar)); // oldest first
  const teMbyllura = teKundershtuara
    .filter((v) => v.shqyrtuarAt)
    .sort((a, b) => (b.shqyrtuarAt ?? "").localeCompare(a.shqyrtuarAt ?? ""))
    .slice(0, 5);
  const emriProna = (v: Vizita) => pronat.find((p) => p.id === v.pronaId)?.emri ?? "Prona";

  // --- the figures
  const t = paneli.treguesit;
  const numri = (s: Statusi) => t.statuset[s] ?? 0;
  const gjithsej = RENDI_I_STATUSEVE.reduce((s, st) => s + numri(st), 0);
  const nePune = numri("kerkuar") + numri("pranuar") + numri("vizita") + numri("raporti_gati");
  const teVendosura = numri("miratuar") + numri("kundershtuar");
  const norma = teVendosura > 0 ? Math.round((numri("miratuar") / teVendosura) * 100) : null;
  const kerkesat14 = t.ditet.reduce((s, d) => s + d.numri, 0);

  // --- the Mikus (counted from the list, so a verification shows at once)
  const paVerifikuar = paneli.mikut.filter((m) => !m.verifikuarAt);
  const teVerifikuar = paneli.mikut.length - paVerifikuar.length;
  const mikutNeListe = filtriMikut === "pritje" ? paVerifikuar : paneli.mikut;

  const gati = paneli.burimi === "supabase";

  return (
    <EkraniMeHero
      kicker="ADMIN · PANELI"
      title="Paneli"
      subtitle={profili?.emri ? `${profili.emri} · ekipi i Urëzës` : "Ekipi i Urëzës"}
    >
      {paneli.burimi === "pa_lidhje" ? (
        <View style={styles.karta}>
          <Text style={styles.kartaTitulli}>Paneli nuk u ngarkua</Text>
          <Text style={styles.tekst}>Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri.</Text>
          <Pressable style={styles.dytesor} onPress={rifreskoKrejt} accessibilityRole="button">
            <Text style={styles.dytesorText}>Provo përsëri</Text>
          </Pressable>
        </View>
      ) : null}

      {paneli.burimi === "mungon" ? (
        <View style={styles.shenimKolone}>
          <View style={styles.rreshtIkone}>
            <UrezaIcon name="warning" size={20} color={colors.petrol} />
            <Text style={styles.shenimText}>{paneli.mesazhi}</Text>
          </View>
          {/* e.g. after running the SQL file while this screen was open */}
          <Pressable style={styles.dytesor} onPress={rifreskoKrejt} accessibilityRole="button">
            <Text style={styles.dytesorText}>Provo përsëri</Text>
          </Pressable>
        </View>
      ) : null}

      {/* 1 · What needs the admin now */}
      {burimiVizitat === "duke_ngarkuar" ? (
        <SkeletiIKartes />
      ) : teHapura.length > 0 ? (
        <View style={[styles.karta, styles.kartaRast]}>
          <View style={styles.rreshtIkone}>
            <UrezaIcon name="warning" size={20} color={colors.error} strokeWidth={2.4} />
            <Text style={styles.rastEtiketa}>Presin vendimin tënd</Text>
          </View>
          <Text style={styles.heroNumri}>{teHapura.length}</Text>
          <Text style={styles.rastTekst}>
            {teHapura.length === 1 ? "Një raport i kundërshtuar" : `${teHapura.length} raporte të kundërshtuara`}
            {teHapura[0].vendosurAt ? `, më i vjetri që më ${dataMeOre(teHapura[0].vendosurAt)}.` : "."}
          </Text>
          <Pressable
            style={styles.primary}
            onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: teHapura[0].id } })}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Shqyrto rastin më të vjetër</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.karta, styles.kartaMire]}>
          <View style={styles.rreshtIkone}>
            <UrezaIcon name="check" size={22} color={colors.ok} strokeWidth={2.6} />
            <Text style={[styles.kartaTitulli, styles.mireTitulli]}>Asnjë rast në pritje</Text>
          </View>
          <Text style={styles.mireTekst}>
            Kur një klient e kundërshton një raport, rasti shfaqet këtu me dëshmitë dhe arsyen e klientit.
          </Text>
        </View>
      )}

      {/* 2 · The figures */}
      <Text style={styles.seksioni}>Treguesit</Text>
      {paneli.burimi === "duke_ngarkuar" ? <SkeletiIKartes /> : null}
      {gati ? (
        <>
          <View style={styles.rrjeta}>
            <PllakaETreguesit
              ikona="list"
              etiketa="Vizita gjithsej"
              vlera={String(gjithsej)}
              konteksti={`${nePune} në punë tani`}
            />
            <PllakaETreguesit
              ikona="check"
              etiketa="Norma e miratimit"
              vlera={norma === null ? "—" : `${norma}%`}
              konteksti={teVendosura > 0 ? `${numri("miratuar")} nga ${teVendosura} raporte` : "Ende asnjë vendim"}
            />
            <PllakaETreguesit
              ikona="clock"
              etiketa="Koha deri te pranimi"
              vlera={kohaNeTekst(t.pranimiMesatarOre)}
              konteksti="Mesatarja, nga kërkesa te Miku"
            />
            <PllakaETreguesit
              ikona="shield"
              etiketa="Mikut e verifikuar"
              vlera={`${teVerifikuar}/${paneli.mikut.length}`}
              konteksti={`${t.klientet} ${t.klientet === 1 ? "klient" : "klientë"} në aplikacion`}
              matesi={{ vlera: teVerifikuar, gjithsej: paneli.mikut.length }}
            />
          </View>

          <View style={styles.karta}>
            <Text style={styles.kartaTitulli}>Kërkesat, 14 ditët e fundit</Text>
            <Text style={styles.tekst}>
              {kerkesat14} {kerkesat14 === 1 ? "kërkesë e re" : "kërkesa të reja"}
            </Text>
            <GrafikuIDiteve ditet={t.ditet} />
          </View>

          <View style={styles.karta}>
            <Text style={styles.kartaTitulli}>Ku janë vizitat</Text>
            <Text style={styles.tekst}>Sa vizita janë në secilin hap tani.</Text>
            <ListaEShiritave
              rreshtat={RENDI_I_STATUSEVE.map((s) => ({ emri: STATUSET[s].emri, ikona: STATUSET[s].icon, numri: numri(s) }))}
            />
          </View>

          <View style={styles.karta}>
            <Text style={styles.kartaTitulli}>Llojet e vizitave</Text>
            <ListaEShiritave
              rreshtat={LLOJET_E_VIZITES.map((l) => ({ emri: l.titulli, ikona: l.icon, numri: t.llojet[l.vlera] ?? 0 }))}
            />
          </View>
        </>
      ) : null}

      {/* 3 · Disputed reports */}
      <Text style={styles.seksioni}>Rastet e kundërshtuara</Text>
      {burimiVizitat !== "duke_ngarkuar" && teHapura.length === 0 && teMbyllura.length === 0 ? (
        <GjendjaBosh
          ikona="shield"
          titulli="Asnjë raport i kundërshtuar"
          teksti="Kur një klient kundërshton një raport, rasti shfaqet këtu që ta shqyrtosh."
        />
      ) : null}
      {teHapura.map((v) => (
        <RreshtiIRastit key={v.id} vizita={v} emriProna={emriProna(v)} />
      ))}
      {teMbyllura.length > 0 ? (
        <>
          <Text style={styles.nenSeksioni}>Të shqyrtuara së fundi</Text>
          {teMbyllura.map((v) => (
            <RreshtiIRastit key={v.id} vizita={v} emriProna={emriProna(v)} />
          ))}
        </>
      ) : null}

      {/* Payments outside the app, and requests that wait for a Miku (each opens its own screen) */}
      <Text style={styles.seksioni}>Pagesat dhe pritja</Text>
      <KartaEPagesave />
      <KartaEPritjes />

      <Text style={styles.seksioni}>AI sot</Text>
      <KartaEAI gjendja={ai.gjendja} vlera={ai.vlera} onProvo={() => void ai.rifresko()} />

      {/* 4 · What the testers told us (the record itself is on /testimet) */}
      <Text style={styles.seksioni}>Feedback-u i testuesve</Text>
      <KartaETestimeve />

      {/* 5 · The Mikus */}
      <Text style={styles.seksioni}>Mikut</Text>
      {gati ? (
        <View style={styles.filtrat} accessibilityRole="tablist">
          {(
            [
              { vlera: "pritje", emri: `Presin verifikim (${paVerifikuar.length})` },
              { vlera: "te_gjithe", emri: `Të gjithë (${paneli.mikut.length})` },
            ] as const
          ).map((f) => {
            const aktiv = filtriMikut === f.vlera;
            return (
              <Pressable
                key={f.vlera}
                style={[styles.filtri, aktiv && styles.filtriAktiv]}
                onPress={() => setFiltriMikut(f.vlera)}
                accessibilityRole="tab"
                accessibilityState={{ selected: aktiv }}
              >
                <Text style={[styles.filtriText, aktiv && styles.filtriTextAktiv]}>{f.emri}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {gati && mikutNeListe.length === 0 ? (
        <Text style={styles.tekst}>
          {filtriMikut === "pritje"
            ? "Të gjithë Mikut janë të verifikuar."
            : "Ende asnjë Miku. Kur dikush zgjedh rolin Miku, shfaqet këtu."}
        </Text>
      ) : null}
      {mikutNeListe.map((m) => (
        <RreshtiIMikut key={m.id} miku={m} verifiko={paneli.verifikoMikun} />
      ))}

      {/* 6 · The people: who is active, who never started, which Miku needs a talk, who asked to be deleted */}
      <Text style={styles.seksioni}>Njerëzit</Text>
      <KartaENjerezve />

      {gati && paneli.perditesuarAt ? (
        <View style={styles.fundi}>
          <Text style={styles.fundiText}>Përditësuar në {oraNeTekst(paneli.perditesuarAt)}</Text>
          <Pressable style={styles.rifresko} onPress={rifreskoKrejt} accessibilityRole="button">
            <Text style={styles.dytesorText}>Rifresko</Text>
          </Pressable>
        </View>
      ) : null}
    </EkraniMeHero>
  );
}

// "AI sot": how much of the daily AI budget is spent (a bar, green → amber → red as it fills),
// how many calls were made, and whether the AI is on. Numbers only, from useShpenzimiAI().
function euro(n: number): string {
  return `${n.toFixed(2).replace(".", ",")} €`;
}

function KartaEAI({
  gjendja,
  vlera,
  onProvo,
}: {
  gjendja: string;
  vlera: ShpenzimiAI | null;
  onProvo: () => void;
}) {
  if (gjendja === "duke_ngarkuar") return <SkeletiIKartes />;
  if (gjendja === "pa_lidhje" || gjendja === "mungon" || !vlera) {
    return (
      <View style={styles.karta}>
        <View style={styles.rreshtIkone}>
          <UrezaIcon name="sparkle" size={20} color={colors.petrol} strokeWidth={2.2} />
          <Text style={[styles.tekst, styles.flex1]}>
            {gjendja === "pa_lidhje"
              ? "Shpenzimi i AI-së nuk u ngarkua."
              : "Shpenzimi i AI-së shfaqet pasi të ekzekutohet supabase/ai.sql."}
          </Text>
        </View>
        {gjendja === "pa_lidhje" ? (
          <Pressable style={styles.dytesor} onPress={onProvo} accessibilityRole="button">
            <Text style={styles.dytesorText}>Provo përsëri</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  const pjesa = vlera.limitiEuro > 0 ? Math.min(1, vlera.shpenzuarEuro / vlera.limitiEuro) : 0;
  const ngjyra = pjesa >= 0.9 ? colors.error : pjesa >= 0.6 ? colors.kujdes : colors.ok;
  const mbeten = Math.max(0, vlera.limitiEuro - vlera.shpenzuarEuro);
  return (
    <View style={styles.karta}>
      <View style={styles.aiKrye}>
        <View style={styles.aiIkona}>
          <UrezaIcon name="sparkle" size={20} color={colors.petrol} strokeWidth={2.3} />
        </View>
        <Text style={[styles.kartaTitulli, styles.flex1]}>Buxheti ditor i AI-së</Text>
        <View style={[styles.aiGjendja, { backgroundColor: vlera.aktiv ? colors.okBg : colors.neutralBg }]}>
          <UrezaIcon
            name={vlera.aktiv ? "check" : "moon"}
            size={13}
            color={vlera.aktiv ? colors.ok : colors.neutral}
            strokeWidth={2.6}
          />
          <Text style={[styles.aiGjendjaTeksti, { color: vlera.aktiv ? colors.ok : colors.neutral }]}>
            {vlera.aktiv ? "Aktive" : "E fikur"}
          </Text>
        </View>
      </View>

      <Text style={styles.aiShuma}>
        {euro(vlera.shpenzuarEuro)}
        <Text style={styles.aiNga}> nga {euro(vlera.limitiEuro)}</Text>
      </Text>
      <View
        style={styles.aiShirit}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Shpenzimi i AI-së sot"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(pjesa * 100),
          text: `${euro(vlera.shpenzuarEuro)} nga ${euro(vlera.limitiEuro)}`,
        }}
      >
        <View style={[styles.aiShiritPlot, { width: `${pjesa * 100}%`, backgroundColor: ngjyra }]} />
      </View>

      <View style={styles.aiRresht}>
        <View style={styles.aiFakt}>
          <UrezaIcon name="bolt" size={15} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.nen}>
            {vlera.thirrje} thirrje sot
          </Text>
        </View>
        <View style={styles.aiFakt}>
          <UrezaIcon name={pjesa >= 0.9 ? "warning" : "clock"} size={15} color={ngjyra} strokeWidth={2.4} />
          <Text style={[styles.nen, { color: ngjyra }]}>Mbeten {euro(mbeten)}</Text>
        </View>
      </View>
      {!vlera.aktiv ? (
        <Text style={styles.tekst}>AI-ja ndizet në ditën e demos. Deri atëherë asnjë thirrje nuk kushton.</Text>
      ) : null}
    </View>
  );
}

// A Paneli row that opens its own screen: an icon (amber when something waits for the team), the
// title, and the figures as small badges with colour + icon + word, instead of one long sentence.
type Treguesi = { ikona: IconName; teksti: string; toni: "kujdes" | "ok" | "neutral" | "gabim" };

const TONET_E_TREGUESIT = {
  kujdes: { bg: colors.kujdesBg, fg: colors.kujdes },
  ok: { bg: colors.okBg, fg: colors.ok },
  neutral: { bg: colors.neutralBg, fg: colors.neutral },
  gabim: { bg: colors.errorBg, fg: colors.error },
};

function RreshtiMeTregues({
  ikona,
  titulli,
  per,
  teksti,
  treguesit,
  onPress,
}: {
  ikona: IconName;
  titulli: string;
  per: boolean; // something waits for the team
  teksti: string | null; // loading, missing or error, in words
  treguesit: Treguesi[];
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.rreshti, per && styles.rreshtiPer, pressed && styles.shtypurRresht]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${titulli}. ${teksti ?? treguesit.map((t) => t.teksti).join(", ")}`}
    >
      <View style={[styles.ikona, per && styles.ikonaRe]}>
        <UrezaIcon name={ikona} size={24} color={per ? colors.kujdes : colors.petrol} />
      </View>
      <View style={styles.rreshtiTekst}>
        <Text style={styles.rreshtiTitulli}>{titulli}</Text>
        {teksti ? (
          <Text style={styles.nen}>{teksti}</Text>
        ) : (
          <View style={styles.treguesit}>
            {treguesit.map((t) => (
              <View key={t.teksti} style={[styles.treguesi, { backgroundColor: TONET_E_TREGUESIT[t.toni].bg }]}>
                <UrezaIcon name={t.ikona} size={12} color={TONET_E_TREGUESIT[t.toni].fg} strokeWidth={2.6} />
                <Text style={[styles.treguesiTeksti, { color: TONET_E_TREGUESIT[t.toni].fg }]}>{t.teksti}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={styles.shigjeta}>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

// The money: paid visits, what is owed to Mikus, refunds waiting; opens /pagesat.
function KartaEPagesave() {
  const router = useRouter();
  const { vizitat, pagesat, burimi, gabim } = usePagesatEAdminit();
  const p = permbledhjaEPagesave(vizitat, pagesat);
  const per = p.detyrimeMikut > 0 || p.rimbursimeNePritje > 0 || p.paPaguar > 0;

  const teksti =
    burimi === "duke_ngarkuar"
      ? "Duke u ngarkuar…"
      : burimi === "mungon"
        ? (gabim ?? MUNGON_PAGESAT_SQL)
        : burimi === "pa_lidhje"
          ? "Nuk u lidh me serverin."
          : null;
  const treguesit: Treguesi[] = [
    { ikona: "check", teksti: `${p.vizitaTePaguara} të paguara`, toni: "ok" },
    ...(p.paPaguar > 0 ? [{ ikona: "clock" as const, teksti: `${p.paPaguar} pa paguar`, toni: "kujdes" as const }] : []),
    ...(p.detyrimeMikut > 0
      ? [{ ikona: "star" as const, teksti: `Mikut ${euroNeTekst(p.detyrimeMikut)}`, toni: "kujdes" as const }]
      : []),
    ...(p.rimbursimeNePritje > 0
      ? [{ ikona: "warning" as const, teksti: `${p.rimbursimeNePritje} rimbursim`, toni: "gabim" as const }]
      : []),
  ];

  return (
    <RreshtiMeTregues
      ikona="doc"
      titulli="Pagesat"
      per={per}
      teksti={teksti}
      treguesit={treguesit}
      onPress={() => router.push("/pagesat")}
    />
  );
}

// How many requests wait for a Miku, and how many are urgent; opens /pritja.
function KartaEPritjes() {
  const router = useRouter();
  const { lista, burimi, gabim } = useKerkesatPaMik();
  const urgjente = lista.filter((k) => eshteUrgjente(k)).length;

  const teksti =
    burimi === "duke_ngarkuar"
      ? "Duke u ngarkuar…"
      : burimi === "mungon"
        ? (gabim ?? MUNGON_PRITJA_SQL)
        : burimi === "pa_lidhje"
          ? "Nuk u lidh me serverin."
          : null;
  const treguesit: Treguesi[] =
    lista.length === 0
      ? [{ ikona: "check", teksti: "Çdo kërkesë ka Mik", toni: "ok" }]
      : [
          { ikona: "clock", teksti: `${lista.length} në pritje`, toni: "neutral" },
          ...(urgjente > 0 ? [{ ikona: "warning" as const, teksti: `${urgjente} urgjente`, toni: "kujdes" as const }] : []),
        ];

  return (
    <RreshtiMeTregues
      ikona="clock"
      titulli="Kërkesat pa Mik"
      per={urgjente > 0}
      teksti={teksti}
      treguesit={treguesit}
      onPress={() => router.push("/pritja")}
    />
  );
}

// Active Mikus and clients in a line, and what needs the team (deletion requests, a Miku to talk
// to); opens /njerezit.
function KartaENjerezve() {
  const router = useRouter();
  const { lista, burimi, gabim } = useNjerezit();
  const p = permbledhjaENjerezve(lista);
  const per = p.fshirje > 0 || p.mikutPerVemendje > 0;

  let teksti: string;
  if (burimi === "duke_ngarkuar") teksti = "Duke u ngarkuar…";
  else if (burimi === "mungon") teksti = gabim ?? MUNGON_NJEREZIT_SQL;
  else if (burimi === "pa_lidhje") teksti = "Nuk u lidh me serverin.";
  else {
    teksti = `Mikë aktivë ${p.mikutAktive} nga ${p.mikut} · klientë aktivë ${p.klientetAktive} nga ${p.klientet}`;
    if (p.mikutPerVemendje > 0) teksti += ` · ${p.mikutPerVemendje} Miku për vëmendje`;
    if (p.fshirje > 0) teksti += ` · ${p.fshirje} ${p.fshirje === 1 ? "kërkesë" : "kërkesa"} për fshirje`;
  }

  return (
    <Pressable
      style={styles.rreshti}
      onPress={() => router.push("/njerezit")}
      accessibilityRole="button"
      accessibilityLabel={`Njerëzit. ${teksti}`}
    >
      <View style={[styles.ikona, per && styles.ikonaRe]}>
        <UrezaIcon name="user" size={24} color={per ? colors.kujdes : colors.petrol} />
      </View>
      <View style={styles.rreshtiTekst}>
        <Text style={styles.rreshtiTitulli}>Mikët dhe klientët</Text>
        <Text style={styles.nen}>{teksti}</Text>
      </View>
      <View style={styles.shigjeta}>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

// How many feedbacks there are and how many still need the team; opens the full list.
function KartaETestimeve() {
  const router = useRouter();
  const { lista, burimi } = useTestimet();
  const teReja = lista.filter((f) => f.gjendja === "e_re").length;
  const nePune = lista.filter((f) => f.gjendja === "ne_pune").length;

  let teksti: string;
  if (burimi === "duke_ngarkuar") teksti = "Duke u ngarkuar…";
  else if (burimi === "mungon") teksti = MUNGON_TESTIMET_SQL;
  else if (burimi === "pa_lidhje") teksti = "Nuk u lidh me serverin.";
  else if (lista.length === 0) teksti = "Ende asnjë feedback. Shkruaje këtu kur të vijë nga një testues.";
  else
    teksti = `${lista.length} testues (${lista
      .map((f) => f.kodi)
      .reverse()
      .join(", ")}) · ${teReja} ${teReja === 1 ? "e re" : "të reja"} · ${nePune} në punë`;

  return (
    <Pressable
      style={styles.rreshti}
      onPress={() => router.push("/testimet")}
      accessibilityRole="button"
      accessibilityLabel={`Feedback-u i testuesve. ${teksti}`}
    >
      <View style={[styles.ikona, teReja > 0 && styles.ikonaRe]}>
        <UrezaIcon name={teReja > 0 ? "bell" : "list"} size={24} color={teReja > 0 ? colors.kujdes : colors.petrol} />
      </View>
      <View style={styles.rreshtiTekst}>
        <Text style={styles.rreshtiTitulli}>Çka na thanë testuesit</Text>
        <Text style={styles.nen}>{teksti}</Text>
      </View>
      <View style={styles.shigjeta}>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

function RreshtiIRastit({ vizita, emriProna }: { vizita: Vizita; emriProna: string }) {
  const router = useRouter();
  const vendimi = vizita.vendimiAdminit ? VENDIMET_E_ADMINIT[vizita.vendimiAdminit] : null;
  return (
    <Pressable
      style={styles.rreshti}
      onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${titulliIVizites(vizita.lloji)}, ${emriProna}, ${dataShkurt(vizita.data)}`}
    >
      <View style={[styles.ikona, !vendimi && styles.ikonaRast]}>
        <UrezaIcon name={vendimi ? "check" : "warning"} size={24} color={vendimi ? colors.petrol : colors.error} />
      </View>
      <View style={styles.rreshtiTekst}>
        <Text style={styles.rreshtiTitulli}>{titulliIVizites(vizita.lloji)}</Text>
        <Text style={styles.nen}>
          {emriProna} · {dataShkurt(vizita.data)} · {vizita.mikuEmri ?? "Miku"}
        </Text>
        {vendimi ? (
          <Text style={styles.nen}>
            {vendimi.titulli}
            {vizita.shqyrtuarAt ? ` · ${dataMeOre(vizita.shqyrtuarAt)}` : ""}
          </Text>
        ) : (
          <>
            {vizita.arsyeja ? (
              <Text style={styles.arsyeja} numberOfLines={2}>
                “{vizita.arsyeja}”
              </Text>
            ) : null}
            {vizita.vendosurAt ? <Text style={styles.nen}>Kundërshtuar më {dataMeOre(vizita.vendosurAt)}</Text> : null}
          </>
        )}
      </View>
      <View style={styles.shigjeta}>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

function RreshtiIMikut({
  miku,
  verifiko,
}: {
  miku: MikuPerAdminin;
  verifiko: (id: string, verifikuar: boolean) => Promise<string | null>;
}) {
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [konfirmo, setKonfirmo] = useState(false);
  const toast = useToast();
  const verifikuar = miku.verifikuarAt !== null;

  async function ndrysho(vlera: boolean) {
    if (duke) return;
    setDuke(true);
    setGabim(null);
    const mesazh = await verifiko(miku.id, vlera);
    setDuke(false);
    setKonfirmo(false);
    if (mesazh) setGabim(mesazh);
    else toast.sukses(vlera ? "Miku u verifikua." : "Verifikimi u hoq.");
  }

  return (
    <View style={styles.kartaMiku}>
      <View style={styles.mikuKrye}>
        <View style={styles.rreshtiTekst}>
          <Text style={styles.rreshtiTitulli}>{miku.emri}</Text>
          <Text style={styles.nen}>
            {miku.vizita} {miku.vizita === 1 ? "vizitë" : "vizita"} · regjistruar më {dataMeOre(miku.krijuarAt)}
          </Text>
          {miku.telefoni ? <Text style={styles.nen}>{miku.telefoni}</Text> : null}
        </View>
        <View style={[styles.chip, verifikuar ? styles.chipPo : styles.chipJo]}>
          <UrezaIcon
            name={verifikuar ? "shield" : "clock"}
            size={16}
            color={verifikuar ? colors.ok : colors.kujdes}
            strokeWidth={2.4}
          />
          <Text style={[styles.chipText, { color: verifikuar ? colors.ok : colors.kujdes }]}>
            {verifikuar ? "I verifikuar" : "Pa verifikuar"}
          </Text>
        </View>
      </View>
      {verifikuar && miku.verifikuarAt ? <Text style={styles.nen}>Verifikuar më {dataMeOre(miku.verifikuarAt)}</Text> : null}

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

      {!verifikuar ? (
        <Pressable
          style={[styles.primary, duke && styles.disabled]}
          onPress={() => void ndrysho(true)}
          disabled={duke}
          accessibilityRole="button"
          accessibilityLabel={`Verifiko ${miku.emri}`}
        >
          {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>Verifikoje</Text>}
        </Pressable>
      ) : konfirmo ? (
        <View style={styles.konfirmim}>
          <Text style={styles.konfirmimText}>Ta heqim verifikimin e {miku.emri}?</Text>
          <Pressable
            style={[styles.hiqPlote, duke && styles.disabled]}
            onPress={() => void ndrysho(false)}
            disabled={duke}
            accessibilityRole="button"
          >
            {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>Po, hiqe</Text>}
          </Pressable>
          <Pressable style={styles.dytesor} onPress={() => setKonfirmo(false)} disabled={duke} accessibilityRole="button">
            <Text style={styles.dytesorText}>Jo, mbaje</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.dytesor} onPress={() => setKonfirmo(true)} accessibilityRole="button">
          <Text style={styles.dytesorText}>Hiqe verifikimin</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seksioni: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800, marginTop: 4 },
  nenSeksioni: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 8, borderWidth: 1, borderColor: "#E3EAF0" },
  kartaTitulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  flex1: { flex: 1, minWidth: 0 },
  aiKrye: { flexDirection: "row", alignItems: "center", gap: 10 },
  aiIkona: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  aiGjendja: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13 },
  aiGjendjaTeksti: { fontSize: 12, fontFamily: font.w800 },
  aiShuma: { color: colors.ink, fontSize: 30, lineHeight: 36, fontFamily: font.w800, marginTop: 4 },
  aiNga: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
  aiShirit: { height: 10, borderRadius: 5, backgroundColor: colors.neutralBg, overflow: "hidden" },
  aiShiritPlot: { height: 10, borderRadius: 5 },
  aiRresht: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  aiFakt: { flexDirection: "row", alignItems: "center", gap: 6 },
  tekst: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  shenim: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  shenimKolone: { gap: 4, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  rreshtIkone: { flexDirection: "row", alignItems: "center", gap: 8 },

  kartaRast: { backgroundColor: "#FBE9E9", borderColor: "#F3CFCF" },
  rastEtiketa: { color: "#7A1F1B", fontSize: 15, fontFamily: font.w800 },
  heroNumri: { color: "#7A1F1B", fontSize: 56, lineHeight: 62, fontFamily: font.w800 },
  rastTekst: { color: "#7A1F1B", fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  kartaMire: { backgroundColor: colors.okBg, borderColor: "#CBEBD7" },
  mireTitulli: { color: colors.ok },
  mireTekst: { color: colors.ok, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },

  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

  rreshti: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E3EAF0",
    padding: 14,
  },
  ikona: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  ikonaRast: { backgroundColor: "#FBE9E9" },
  ikonaRe: { backgroundColor: colors.kujdesBg },
  rreshtiPer: { borderColor: "#F2D9B0", backgroundColor: "#FFFCF6" },
  shtypurRresht: { opacity: 0.85 },
  treguesit: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  treguesi: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13 },
  treguesiTeksti: { fontSize: 12, fontFamily: font.w800 },
  rreshtiTekst: { flex: 1, gap: 3 },
  rreshtiTitulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  arsyeja: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  shigjeta: { alignSelf: "center" },

  filtrat: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: "#E3EAF0" },
  filtri: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  filtriAktiv: { backgroundColor: colors.white },
  filtriText: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700, textAlign: "center" },
  filtriTextAktiv: { color: colors.petrol, fontFamily: font.w800 },

  kartaMiku: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 8, borderWidth: 1, borderColor: "#E3EAF0" },
  mikuKrye: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  chip: { height: 32, paddingHorizontal: 10, borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 6 },
  chipPo: { backgroundColor: colors.okBg },
  chipJo: { backgroundColor: colors.kujdesBg },
  chipText: { fontSize: 13, fontFamily: font.w700 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: { height: 52, borderRadius: 16, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  konfirmim: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: "#FDECEA" },
  konfirmimText: { color: "#7A1F1B", fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  hiqPlote: { height: 52, borderRadius: 16, backgroundColor: colors.error, alignItems: "center", justifyContent: "center" },

  fundi: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  fundiText: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w600 },
  rifresko: { minHeight: 44, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
});
