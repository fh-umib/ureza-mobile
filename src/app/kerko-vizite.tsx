import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { Kalendari } from "@/components/Kalendari";
import { Kutia } from "@/components/Kutia";
import { FotoEPrones } from "@/components/FotoEPrones";
import { UrezaIcon } from "@/components/UrezaIcon";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import {
  CMIMI_EURO,
  CMIMI_I_PARE,
  VIZITA_E_PARE_TEKST,
  CMIMI_URGJENT,
  PAKETAT,
  PJESA_E_MIKUT_URGJENT,
  cmimiIVizites,
  ndarjaECmimit,
  type LlojiIPaketes,
} from "@/lib/kushtet";
import { datatEPaketes, gjejSherbimin } from "@/lib/sherbimet";
import {
  LLOJET_E_VIZITES,
  dataEPlote,
  dataNeTekst,
  dataShkurt,
  titulliIVizites,
  type LlojiVizites,
} from "@/lib/vizitat";

// "Kërko një vizitë" (design: KrijoKerkese): choose the property, the kind of visit, how often
// (one visit, or a monthly package), the day and what the Miku should look at, then send the
// request. A service of the catalog (src/lib/sherbimet.ts) opens it with the kind and the
// instructions already written.
export default function KerkoVizite() {
  const router = useRouter();

  return (
    <EkraniMeHero
      kicker="KËRKESË E RE"
      title="Kërko një vizitë"
      subtitle="Zgjidh pronën dhe çka duhet parë."
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      <Forma />
    </EkraniMeHero>
  );
}

type Derguar = { prona: string; lloji: LlojiVizites; datat: string[]; paketa: LlojiIPaketes | null; urgjente: boolean };
type Shpeshtesia = "nje" | LlojiIPaketes;

// The three choices with their price and what a package saves on each visit (from src/lib/kushtet.ts).
const SHPESHTESITE: {
  vlera: Shpeshtesia;
  titulli: string;
  nentitulli: string;
  cmimi: number; // what is paid: one visit, or the package for the month
  vizites: number;
  kursen: number; // per visit, against a single visit
}[] = [
  { vlera: "nje", titulli: "Një vizitë", nentitulli: "Vetëm kësaj radhe", cmimi: cmimiIVizites(null), vizites: cmimiIVizites(null), kursen: 0 },
  ...(Object.keys(PAKETAT) as LlojiIPaketes[]).map((k) => ({
    vlera: k,
    titulli: PAKETAT[k].emri,
    nentitulli: PAKETAT[k].shkurt,
    cmimi: PAKETAT[k].cmimiGjithsej,
    vizites: PAKETAT[k].cmimiVizites,
    kursen: CMIMI_EURO - PAKETAT[k].cmimiVizites,
  })),
];

// The days of a package as a small timeline: a dot per visit, joined by a line.
function VijaKohore({ datat, ngaEBardha = false }: { datat: string[]; ngaEBardha?: boolean }) {
  return (
    <View style={styles.vija} accessible accessibilityLabel={datat.map((d, i) => `Vizita ${i + 1}: ${dataEPlote(d)}`).join(". ")}>
      {datat.map((d, i) => (
        <View key={d} style={styles.vijaRresht}>
          <View style={styles.vijaMajtas}>
            <View style={[styles.vijaPika, i === 0 && styles.vijaPikaEPare]}>
              <Text style={[styles.vijaNr, i === 0 && styles.vijaNrEPare]}>{i + 1}</Text>
            </View>
            {i < datat.length - 1 ? <View style={styles.vijaLinja} /> : null}
          </View>
          <View style={styles.vijaTrupi}>
            <Text style={[styles.vijaEtiketa, ngaEBardha && { color: colors.textSecondary }]}>Vizita {i + 1}</Text>
            <Text style={styles.vijaData}>{dataEPlote(d)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Forma() {
  const router = useRouter();
  const revealSoon = useRevealOnFocus();
  const { pronat, burimiPronat, vizitat, kerkoVizite, rifresko } = useDhenat();
  // Ballina and the service page open this form with the kind of visit (and the property, the
  // service, the package) already chosen.
  const params = useLocalSearchParams<{ lloji?: string; pronaId?: string; sherbimi?: string; paketa?: string }>();
  const sherbimi = gjejSherbimin(params.sherbimi);

  const [pronaId, setPronaId] = useState<string | null>(params.pronaId ?? null);
  const [lloji, setLloji] = useState<LlojiVizites>(params.lloji === "kujdes" ? "kujdes" : "inspektim");
  const [data, setData] = useState(() => {
    const sot = new Date();
    return dataNeTekst(new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + 1)); // tomorrow
  });
  const [udhezime, setUdhezime] = useState(sherbimi?.udhezime ?? "");
  const [shpeshtesia, setShpeshtesia] = useState<Shpeshtesia>(
    params.paketa === "dy" || params.paketa === "kater" ? params.paketa : "nje",
  );
  const paketa = shpeshtesia === "nje" ? null : shpeshtesia;
  // urgent: a single visit for today or tomorrow (on the phone's calendar; the server checks
  // Kosovo's), 20 € so that a Miku takes it at once
  const [urgjenteZgjedhur, setUrgjenteZgjedhur] = useState(false);
  const sot = new Date();
  const mundUrgjente =
    !paketa &&
    (data === dataNeTekst(sot) || data === dataNeTekst(new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + 1)));
  const urgjente = mundUrgjente && urgjenteZgjedhur;
  // the client's first visit (no visit yet) costs 10 € when single and not urgent; the server
  // decides it again on sending
  const ePara = vizitat.length === 0;
  const cmimi = cmimiIVizites(paketa, urgjente, ePara);
  const datat = paketa ? datatEPaketes(data, paketa) : [data];
  // written consent (supabase/besimi.sql refuses a request without it); the consent text depends
  // on the kind of visit, so it is asked again when the kind changes
  const [pelqimi, setPelqimi] = useState(false);
  // the terms box names the price, so it counts only for the price it was ticked at: a change of
  // the package, the urgency or the day that changes the price asks for it again
  const [kushtetPer, setKushtetPer] = useState<number | null>(null);
  const kushtet = kushtetPer === cmimi;
  const zgjidhLlojin = (l: LlojiVizites) => {
    if (l !== lloji) setPelqimi(false);
    setLloji(l);
  };
  const [fokus, setFokus] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [derguar, setDerguar] = useState<Derguar | null>(null);

  // the first property is chosen until the user picks another one
  const zgjedhurId = pronat.find((p) => p.id === pronaId)?.id ?? pronat[0]?.id ?? null;

  // days that already have a visit (shown in red in the calendar)
  const meVizita: Record<string, number> = {};
  for (const v of vizitat) meVizita[v.data] = (meVizita[v.data] ?? 0) + 1;
  const vizitatEDites = vizitat.filter((v) => datat.includes(v.data));

  async function dergo() {
    if (duke || !zgjedhurId) return;
    const tekst = udhezime.trim();
    if (tekst.length < 10) {
      setGabim("Shkruaj çka duhet parë (të paktën 10 shkronja), që Miku ta dijë çka të bëjë.");
      return;
    }
    if (!pelqimi || !kushtet) {
      setGabim("Konfirmo pëlqimin dhe kushtet (dy kutitë më lart), pastaj dërgoje kërkesën.");
      return;
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await kerkoVizite({
      pronaId: zgjedhurId,
      lloji,
      data,
      udhezime: tekst,
      pelqimiAt: new Date().toISOString(),
      ...(paketa ? { paketa } : {}),
      ...(urgjente ? { urgjente: true } : {}),
    });
    setDuke(false);
    if (mesazh) {
      setGabim(mesazh);
      return;
    }
    setDerguar({ prona: pronat.find((p) => p.id === zgjedhurId)?.emri ?? "Prona", lloji, datat, paketa, urgjente });
  }

  if (derguar) {
    return (
      <View style={styles.sukses}>
        <View style={styles.suksesIkona}>
          <UrezaIcon name="check" size={30} color={colors.white} strokeWidth={2.6} />
        </View>
        <Text style={styles.suksesTitulli}>
          {derguar.paketa ? "Paketa u dërgua" : derguar.urgjente ? "Kërkesa urgjente u dërgua" : "Kërkesa u dërgua"}
        </Text>
        <View style={styles.suksesChip}>
          <UrezaIcon name={derguar.lloji === "kujdes" ? "heart" : "home"} size={14} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.suksesChipTeksti}>
            {titulliIVizites(derguar.lloji)} · {derguar.prona}
            {derguar.paketa ? ` · ${PAKETAT[derguar.paketa].emri}` : ""}
          </Text>
        </View>
        {derguar.paketa ? (
          <VijaKohore datat={derguar.datat} ngaEBardha />
        ) : (
          <Text style={styles.suksesData}>{dataEPlote(derguar.datat[0])}</Text>
        )}
        <Text style={styles.suksesTeksti}>
          {derguar.paketa
            ? "Çdo vizitë është një kërkesë më vete, me kontratën e vet. Kur një Miku e pranon, e sheh në Odë."
            : "Statusi: Kërkuar. Kur një Miku ta pranojë, do ta shohësh këtu."}
        </Text>
        <Pressable style={styles.primary} onPress={() => router.dismissTo("/oda")} accessibilityRole="button">
          <Text style={styles.primaryText}>Shiko në Odë</Text>
        </Pressable>
        <Pressable style={styles.dytesor} onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.dytesorText}>Mbyll</Text>
        </Pressable>
      </View>
    );
  }

  if (burimiPronat === "duke_ngarkuar") return <SkeletiIListes rreshta={2} />;

  if (burimiPronat === "pa_lidhje") {
    return (
      <View style={styles.bosh}>
        <Text style={styles.boshTitle}>Nuk u lidh me serverin</Text>
        <Text style={styles.boshText}>Kontrollo internetin, pastaj provo përsëri.</Text>
        <Pressable style={styles.dytesor} onPress={() => void rifresko()} accessibilityRole="button">
          <Text style={styles.dytesorText}>Provo përsëri</Text>
        </Pressable>
      </View>
    );
  }

  if (pronat.length === 0) {
    return (
      <View style={styles.bosh}>
        <Text style={styles.boshTitle}>Së pari shto një pronë</Text>
        <Text style={styles.boshText}>Vizita kërkohet për një pronë: shtëpinë, prindërit ose tokën.</Text>
        <Pressable style={styles.primary} onPress={() => router.dismissTo("/pronat")} accessibilityRole="button">
          <Text style={styles.primaryText}>Shko te Pronat</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      {sherbimi ? (
        <View style={styles.sherbimi} accessible accessibilityLabel={`${sherbimi.titulli}: udhëzimet janë shkruar më poshtë, mund t'i ndryshosh.`}>
          <View style={[styles.sherbimiIkona, { backgroundColor: sherbimi.lloji === "kujdes" ? colors.teal : colors.petrol }]}>
            <UrezaIcon name={sherbimi.ikona} size={18} color={colors.white} strokeWidth={2.3} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.sherbimiTitulli}>{sherbimi.titulli}</Text>
            <Text style={styles.sherbimiTeksti}>Udhëzimet janë shkruar më poshtë, mund t&apos;i ndryshosh.</Text>
          </View>
          <UrezaIcon name="sparkle" size={16} color={colors.petrol} strokeWidth={2.3} />
        </View>
      ) : null}

      <View style={styles.seksion}>
        <Text style={styles.kicker}>1 · PRONA</Text>
        {pronat.map((p) => {
          const zgjedhur = p.id === zgjedhurId;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPronaId(p.id)}
              style={[styles.opsion, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={`${p.emri}, ${p.vendi}`}
            >
              <View style={styles.foto}>
                <FotoEPrones lloji={p.lloji} pronaId={p.id} uri={p.foto} />
              </View>
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli} numberOfLines={2}>
                  {p.emri}
                </Text>
                <Text style={styles.opsionNen}>{p.vendi}</Text>
              </View>
              <Radio zgjedhur={zgjedhur} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>2 · LLOJI I VIZITËS</Text>
        {LLOJET_E_VIZITES.map((l) => {
          const zgjedhur = l.vlera === lloji;
          return (
            <Pressable
              key={l.vlera}
              onPress={() => zgjidhLlojin(l.vlera)}
              style={[styles.opsion, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={`${l.titulli}, ${l.nentitulli}`}
            >
              <View style={styles.ikonaPlote}>
                <UrezaIcon name={l.icon} size={26} color={colors.petrol} />
              </View>
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli}>{l.titulli}</Text>
                <Text style={styles.opsionNen}>{l.nentitulli}</Text>
              </View>
              <Radio zgjedhur={zgjedhur} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>3 · SA SHPESH?</Text>
        {SHPESHTESITE.map((sh0) => {
          // a client's first single visit costs 10 € (the server sets it; src/lib/kushtet.ts)
          const sh =
            sh0.vlera === "nje" && ePara
              ? { ...sh0, nentitulli: VIZITA_E_PARE_TEKST, cmimi: CMIMI_I_PARE, vizites: CMIMI_I_PARE }
              : sh0;
          const zgjedhur = sh.vlera === shpeshtesia;
          return (
            <Pressable
              key={sh.vlera}
              onPress={() => setShpeshtesia(sh.vlera)}
              style={[styles.opsion, styles.opsionIUlet, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={`${sh.titulli}, ${sh.nentitulli}, ${sh.cmimi} euro${sh.kursen > 0 ? `, ${sh.vizites} euro vizita, kurseni ${sh.kursen} euro për vizitë` : ""}`}
            >
              <Radio zgjedhur={zgjedhur} />
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli}>{sh.titulli}</Text>
                <Text style={styles.opsionNen}>{sh.nentitulli}</Text>
                {sh.kursen > 0 ? (
                  <View style={styles.kursen}>
                    <UrezaIcon name="sparkle" size={11} color={colors.ok} strokeWidth={2.6} />
                    <Text style={styles.kursenTeksti}>Kurseni {sh.kursen} € për vizitë</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.cmimiOpsionit}>
                <Text style={[styles.cmimiOpsionitVlera, zgjedhur && { color: colors.petrol }]}>{sh.cmimi} €</Text>
                <Text style={styles.opsionNen}>{sh.kursen > 0 ? `${sh.vizites} € vizita` : "për vizitë"}</Text>
              </View>
            </Pressable>
          );
        })}
        {paketa ? (
          <Text style={styles.dataTeksti}>
            Pa rinovim automatik. Çdo vizitë ka kontratën e vet dhe anulohet falas veç e veç derisa ta pranojë një Miku.
          </Text>
        ) : null}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>4 · DATA DHE UDHËZIMET</Text>

        <Text style={styles.label}>{paketa ? "Dita e vizitës së parë" : "Data e vizitës"}</Text>
        <Kalendari zgjedhur={data} onZgjidh={setData} meVizita={meVizita} />
        {paketa ? (
          <View style={styles.datat}>
            <Text style={styles.label}>Datat e paketës</Text>
            <VijaKohore datat={datat} />
          </View>
        ) : (
          <Text style={styles.dataTeksti}>{dataEPlote(data)}</Text>
        )}
        {/* only for today or tomorrow: a calm amber choice with the bolt, never alarming red */}
        {mundUrgjente ? (
          <Pressable
            onPress={() => setUrgjenteZgjedhur((x) => !x)}
            style={({ pressed }) => [styles.urgjente, urgjenteZgjedhur && styles.urgjenteZgjedhur, pressed && styles.shtypur]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: urgjenteZgjedhur }}
            accessibilityLabel={`Urgjente, ${CMIMI_URGJENT} euro. Mikutë e shohin të parën dhe Miku merr ${PJESA_E_MIKUT_URGJENT} euro. Anulohet falas derisa ta pranojë një Miku.`}
          >
            <View style={[styles.urgjenteIkona, urgjenteZgjedhur && styles.urgjenteIkonaZgjedhur]}>
              <UrezaIcon name="bolt" size={20} color={urgjenteZgjedhur ? colors.ink : colors.kujdes} strokeWidth={2.4} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.urgjenteTitulli}>
                Urgjente · {CMIMI_URGJENT} €
              </Text>
              <Text style={styles.urgjenteTeksti}>
                Mikutë e shohin të parën dhe Miku merr {PJESA_E_MIKUT_URGJENT} €. Anulohet falas derisa ta pranojë një Miku.
              </Text>
            </View>
            <View style={[styles.urgjenteKutia, urgjenteZgjedhur && styles.urgjenteKutiaZgjedhur]}>
              {urgjenteZgjedhur ? <UrezaIcon name="check" size={15} color={colors.ink} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        ) : null}
        {vizitatEDites.length > 0 ? (
          <View style={styles.paralajmerim}>
            <UrezaIcon name="warning" size={20} color={colors.vizita} />
            <Text style={styles.paralajmerimText}>
              Ke tashmë {vizitatEDites.length === 1 ? "një vizitë" : `${vizitatEDites.length} vizita`}
              {paketa ? " në këto ditë" : ` më ${dataShkurt(data)}`}:{" "}
              {vizitatEDites
                .map(
                  (v) =>
                    `${titulliIVizites(v.lloji)} (${pronat.find((p) => p.id === v.pronaId)?.emri ?? "Prona"}${paketa ? `, ${dataShkurt(v.data)}` : ""})`,
                )
                .join(", ")}
              . Mund të kërkosh edhe një.
            </Text>
          </View>
        ) : null}

        <Text style={styles.label}>Udhëzime për Mikun</Text>
        <TextInput
          style={[styles.input, fokus && styles.inputFokus]}
          value={udhezime}
          onChangeText={setUdhezime}
          onFocus={() => {
            setFokus(true);
            revealSoon();
          }}
          onBlur={() => setFokus(false)}
          placeholder="p.sh. Shiko çatinë nga jashtë dhe kontrollo a ka pllaka të lëvizura ose shenja uji. Bëj foto nga çdo anë."
          placeholderTextColor="#8FA3AC"
          multiline
          maxLength={500}
          textAlignVertical="top"
          accessibilityLabel="Udhëzime për Mikun"
        />
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>5 · ÇMIMI DHE PËLQIMI</Text>
        <View style={styles.cmimi}>
          <View style={styles.cmimiTekst}>
            <Text style={styles.cmimiVlera}>{paketa ? `${PAKETAT[paketa].cmimiGjithsej} €` : `${cmimi} €`}</Text>
            {urgjente ? (
              <View style={styles.urgjenteChip}>
                <UrezaIcon name="bolt" size={12} color={colors.ink} strokeWidth={2.6} />
                <Text style={styles.urgjenteChipTeksti}>Vizitë urgjente, për {dataEPlote(data)}</Text>
              </View>
            ) : null}
            {paketa ? (
              <Text style={styles.cmimiNen}>
                {PAKETAT[paketa].vizita} × {cmimi} € në muaj
              </Text>
            ) : null}
            <Text style={styles.cmimiNen}>
              {ndarjaECmimit(cmimi).tekst}. Paguhet vetëm për vizitën e kryer; anulimi falas derisa ta pranojë një Miku.
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/kushtet")}
            style={styles.kushtetLidhje}
            accessibilityRole="link"
            accessibilityLabel="Lexo kushtet e vizitës"
          >
            <Text style={styles.kushtetLidhjeTeksti}>Kushtet</Text>
            <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
          </Pressable>
        </View>

        <Kutia
          zgjedhur={pelqimi}
          onPress={() => setPelqimi((x) => !x)}
          teksti={
            lloji === "kujdes"
              ? "E kam njoftuar prindin për vizitën. E di që Miku e pyet vetë para fotove dhe zërit, dhe që vizita është jo mjekësore."
              : "Kam të drejtë ta lejoj hyrjen në këtë pronë dhe pajtohem me fotot dhe shënimin zanor të saj."
          }
        />
        <Kutia
          zgjedhur={kushtet}
          onPress={() => setKushtetPer(kushtet ? null : cmimi)}
          teksti={
            paketa
              ? `Pranoj kushtet dhe kontratën trepalëshe me Mikun dhe Urëzën për secilën vizitë, kërkoj ${PAKETAT[paketa].vizita} vizita (${PAKETAT[paketa].shkurt.toLowerCase()}) dhe pajtohem me çmimin prej ${cmimi} € për vizitë (${PAKETAT[paketa].cmimiGjithsej} € gjithsej) dhe mënyrën e pagesës.`
              : `Pranoj kushtet dhe kontratën trepalëshe me Mikun dhe Urëzën, kërkoj këtë vizitë${urgjente ? " urgjente" : ""} dhe pajtohem me çmimin prej ${cmimi} € dhe mënyrën e pagesës.`
          }
        />
      </View>

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

      <Pressable
        style={[styles.primary, (duke || !pelqimi || !kushtet) && styles.disabled]}
        onPress={dergo}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.primaryText}>{paketa ? `Dërgo ${PAKETAT[paketa].vizita} kërkesat` : "Dërgo kërkesën"}</Text>
            <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.3} />
          </>
        )}
      </Pressable>
    </>
  );
}

function Radio({ zgjedhur }: { zgjedhur: boolean }) {
  return (
    <View style={[styles.radio, zgjedhur && styles.radioZgjedhur]}>
      {zgjedhur ? <UrezaIcon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  seksion: { gap: 10 },
  kicker: { color: colors.teal, fontSize: 12, lineHeight: 16, fontFamily: font.w700, letterSpacing: 1.5 },
  opsion: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: "#E3EAF0",
    borderRadius: 18,
  },
  opsionIUlet: { minHeight: 64, paddingLeft: 16 },
  opsionZgjedhur: { borderColor: colors.petrol },
  foto: { width: 64, height: 64, borderRadius: 14, overflow: "hidden" },
  ikonaPlote: { width: 56, height: 56, borderRadius: 17, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  opsionTekst: { flex: 1, gap: 2 },
  opsionTitulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  opsionNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  radioZgjedhur: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  cmimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.ikonaBg,
  },
  cmimiTekst: { flex: 1, gap: 2 },
  cmimiVlera: { color: colors.ink, fontSize: 26, lineHeight: 32, fontFamily: font.w800 },
  shtypur: { opacity: 0.85 },
  urgjente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  urgjenteZgjedhur: { borderColor: colors.amber, backgroundColor: colors.kujdesBg },
  urgjenteIkona: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.kujdesBg, alignItems: "center", justifyContent: "center" },
  urgjenteIkonaZgjedhur: { backgroundColor: colors.amber },
  urgjenteTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  urgjenteTeksti: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  urgjenteKutia: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  urgjenteKutiaZgjedhur: { backgroundColor: colors.amber, borderColor: colors.amber },
  urgjenteChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    minHeight: 26,
    paddingHorizontal: 9,
    borderRadius: 13,
    backgroundColor: colors.amber,
  },
  urgjenteChipTeksti: { flexShrink: 1, color: colors.ink, fontSize: 12, fontFamily: font.w800 },
  cmimiNen: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  kushtetLidhje: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  kushtetLidhjeTeksti: { color: colors.petrol, fontSize: 15, fontFamily: font.w800 },
  label: { color: colors.ink, fontSize: 15, lineHeight: 20, fontFamily: font.w700, marginTop: 4 },
  paralajmerim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FDECEA",
  },
  paralajmerimText: { flex: 1, color: "#7A1F1B", fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  datat: { gap: 8 },
  flex: { flex: 1, minWidth: 0 },
  sherbimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: colors.zgjedhurBg,
    borderWidth: 1.5,
    borderColor: colors.ikonaBg,
  },
  sherbimiIkona: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sherbimiTitulli: { color: colors.ink, fontSize: 15, fontFamily: font.w800 },
  sherbimiTeksti: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w600 },
  kursen: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.okBg,
    marginTop: 4,
  },
  kursenTeksti: { color: colors.ok, fontSize: 11, fontFamily: font.w800 },
  cmimiOpsionit: { alignItems: "flex-end" },
  cmimiOpsionitVlera: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  vija: { paddingLeft: 2 },
  vijaRresht: { flexDirection: "row", gap: 12 },
  vijaMajtas: { alignItems: "center", width: 26 },
  vijaPika: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.petrol,
  },
  vijaPikaEPare: { backgroundColor: colors.petrol },
  vijaNr: { color: colors.petrol, fontSize: 12, fontFamily: font.w800 },
  vijaNrEPare: { color: colors.white },
  vijaLinja: { flex: 1, width: 2, minHeight: 14, backgroundColor: colors.line },
  vijaTrupi: { flex: 1, paddingBottom: 12 },
  vijaEtiketa: { color: colors.textSecondary, fontSize: 11, letterSpacing: 0.4, fontFamily: font.w800 },
  vijaData: { color: colors.ink, fontSize: 15, fontFamily: font.w700 },
  dataTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  input: {
    minHeight: 104,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    lineHeight: 23,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 17, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  bosh: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 8, borderWidth: 1, borderColor: "#E3EAF0" },
  boshTitle: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  boshText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  sukses: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 24, gap: 14, ...hija.karta },
  suksesChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: colors.ikonaBg,
  },
  suksesChipTeksti: { flexShrink: 1, color: colors.petrol, fontSize: 13, fontFamily: font.w800 },
  suksesData: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  suksesIkona: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
  suksesTitulli: { color: colors.ink, fontSize: 22, lineHeight: 28, fontFamily: font.w800 },
  suksesTeksti: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
});
