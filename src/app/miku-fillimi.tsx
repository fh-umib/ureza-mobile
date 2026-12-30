import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { Butoni } from "@/components/ui/Butoni";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import { useVerifikimiIm } from "@/lib/admini";
import { LLOJET_E_MIKUT, useProfiliIPunes, type LlojiIMikut } from "@/lib/kontrata";
import { useProfili } from "@/lib/profili";
import { gabimiITelefonit, kufizoTelefonin, pastroTelefonin } from "@/lib/telefoni";

// A new Miku's first steps, from sign-up to the first visit: (1) who you are, (2) how you work,
// (3) what happens next. Every step is saved in the account as soon as it is done (name and phone
// in the profile, the work type in the work profile), so a Miku who leaves and comes back starts
// again at the first step that is still missing. Nothing here changes how that data is stored.

type Hapi = 1 | 2 | 3;
const HAPAT: Hapi[] = [1, 2, 3]; // their names are in src/i18n (mikuFillimi.hapat)

export default function MikuFillimi() {
  const router = useRouter();
  const tx = useTekstet().mikuFillimi;
  const { profili, cilesimet } = useProfili();
  const puna = useProfiliIPunes();

  // the first step that is still missing, from what is saved
  const kaTeDhenat = (profili?.emri ?? "").trim().length >= 2 && (cilesimet.telefoni ?? "") !== "";
  const kaPunen = !!puna.profili?.lloji;
  const hapiIRuajtur: Hapi = !kaTeDhenat ? 1 : !kaPunen ? 2 : 3;

  // `null` follows what is saved; a tap on "Mbrapa" or "Vazhdo" pins a step
  const [zgjedhur, setZgjedhur] = useState<Hapi | null>(null);
  const hapi: Hapi = zgjedhur ?? hapiIRuajtur;

  const mbrapa =
    hapi === 1
      ? { etiketa: tx.meVone, onPress: () => (router.canGoBack() ? router.back() : router.replace("/miku")) }
      : { etiketa: tx.mbrapa, onPress: () => setZgjedhur((hapi - 1) as Hapi) };

  return (
    <EkraniMeHero
      kicker={tx.kicker(hapi)}
      title={tx.titujt[hapi - 1].titulli}
      subtitle={tx.titujt[hapi - 1].nen}
      kthehu={mbrapa}
    >
      <TreguesiIHapave hapi={hapi} kryer={{ 1: kaTeDhenat, 2: kaPunen, 3: false }} />

      {hapi === 1 ? <HapiTeDhenat onVazhdo={() => setZgjedhur(2)} /> : null}
      {hapi === 2 ? <HapiPuna puna={puna} onVazhdo={() => setZgjedhur(3)} /> : null}
      {hapi === 3 ? <HapiMePas onGati={() => router.replace("/miku")} /> : null}
    </EkraniMeHero>
  );
}

// ---------------------------------------------------------------------------------------------
// The step indicator: three numbered dots joined by a line, the current one marked.

function TreguesiIHapave({ hapi, kryer }: { hapi: Hapi; kryer: Record<Hapi, boolean> }) {
  const tx = useTekstet().mikuFillimi;
  return (
    <View
      style={styles.tregues}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={tx.hapiEtiketa(hapi, tx.hapat[hapi - 1])}
      accessibilityValue={{ min: 1, max: 3, now: hapi }}
    >
      {HAPAT.map((nr, i) => {
        const aktiv = nr === hapi;
        const bere = kryer[nr] && !aktiv;
        return (
          <View key={nr} style={styles.treguesHapi}>
            <View style={styles.treguesRresht}>
              <View style={[styles.treguesVija, i === 0 && styles.pa, (bere || aktiv) && styles.treguesVijaPlote]} />
              <View style={[styles.treguesPika, aktiv && styles.treguesPikaAktive, bere && styles.treguesPikaBere]}>
                {bere ? (
                  <UrezaIcon name="check" size={14} color={colors.white} strokeWidth={3} />
                ) : (
                  <Text style={[styles.treguesNumri, aktiv && styles.treguesNumriAktiv]}>{nr}</Text>
                )}
              </View>
              <View style={[styles.treguesVija, i === HAPAT.length - 1 && styles.pa, bere && styles.treguesVijaPlote]} />
            </View>
            <Text style={[styles.treguesEmri, aktiv && styles.treguesEmriAktiv]}>{tx.hapat[i]}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 1: name and phone (saved with useProfili().ruajTeDhenat, the same as on Profili).

function HapiTeDhenat({ onVazhdo }: { onVazhdo: () => void }) {
  const { profili, cilesimet, ruajTeDhenat } = useProfili();
  const tekstet = useTekstet();
  const tx = tekstet.mikuFillimi;
  const toast = useToast();
  const revealSoon = useRevealOnFocus();
  const [emri, setEmri] = useState(profili?.emri ?? "");
  const [telefoni, setTelefoni] = useState(cilesimet.telefoni ?? "");
  const [gabimEmri, setGabimEmri] = useState<string | null>(null);
  const [gabimTelefoni, setGabimTelefoni] = useState<string | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);
  const [duke, setDuke] = useState(false);

  // right after sign-up the profile often arrives after the first render: the fields follow
  // the saved values, unless the Miku has already typed something else
  const emriIRuajtur = profili?.emri ?? "";
  const [burimiEmrit, setBurimiEmrit] = useState(emriIRuajtur);
  if (burimiEmrit !== emriIRuajtur) {
    setBurimiEmrit(emriIRuajtur);
    if (emri === burimiEmrit) setEmri(emriIRuajtur);
  }
  const telefoniIRuajtur = cilesimet.telefoni ?? "";
  const [burimiTelefonit, setBurimiTelefonit] = useState(telefoniIRuajtur);
  if (burimiTelefonit !== telefoniIRuajtur) {
    setBurimiTelefonit(telefoniIRuajtur);
    if (telefoni === burimiTelefonit) setTelefoni(telefoniIRuajtur);
  }

  async function vazhdo() {
    if (duke) return;
    const e = emri.trim();
    const t = pastroTelefonin(telefoni);
    const gE = e.length < 2 ? tx.gabimEmri : null;
    // for a Miku the phone is needed: the team calls before verifying (only the admin sees it,
    // through mikut_per_adminin(); the client never does)
    const gabimiNumrit = gabimiITelefonit(t);
    const gT = t === "" ? tx.gabimTelefoni : gabimiNumrit && gabimi(tekstet, gabimiNumrit);
    setGabimEmri(gE);
    setGabimTelefoni(gT);
    setGabim(null);
    if (gE || gT) return;

    const ndryshime: { emri?: string; telefoni?: string } = {};
    if (e !== profili?.emri) ndryshime.emri = e;
    if (t !== cilesimet.telefoni) ndryshime.telefoni = t;
    if (Object.keys(ndryshime).length > 0) {
      setDuke(true);
      const mesazh = await ruajTeDhenat(ndryshime);
      setDuke(false);
      if (mesazh) {
        setGabim(gabimi(tekstet, mesazh));
        return;
      }
      toast.sukses(tx.uRuajten);
    }
    onVazhdo();
  }

  return (
    <View style={styles.karta}>
      <Fusha
        etiketa={tx.emri}
        ikona="user"
        vlera={emri}
        onNdrysho={(t) => {
          setEmri(t);
          if (gabimEmri) setGabimEmri(null);
        }}
        placeholder={tx.emriShembull}
        gabim={gabimEmri}
        onFocus={revealSoon}
        tipi="emri"
      />
      <Fusha
        etiketa={tx.telefoni}
        ikona="phone"
        vlera={telefoni}
        onNdrysho={(t) => {
          setTelefoni(kufizoTelefonin(t));
          if (gabimTelefoni) setGabimTelefoni(null);
        }}
        placeholder="+383 44 000 000"
        gabim={gabimTelefoni}
        ndihme={tx.telefoniNdihme}
        onFocus={revealSoon}
        tipi="telefoni"
      />
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Butoni etiketa={tx.vazhdo} ikona="arrow" onPress={vazhdo} duke={duke} />
    </View>
  );
}

function Fusha({
  etiketa,
  ikona,
  vlera,
  onNdrysho,
  placeholder,
  gabim,
  ndihme,
  onFocus,
  tipi,
}: {
  etiketa: string;
  ikona: IconName;
  vlera: string;
  onNdrysho: (t: string) => void;
  placeholder: string;
  gabim?: string | null;
  ndihme?: string;
  onFocus: () => void;
  tipi: "emri" | "telefoni" | "tekst" | "numer";
}) {
  const [fokus, setFokus] = useState(false);
  return (
    <View style={styles.fusha}>
      <Text style={styles.label}>{etiketa}</Text>
      <View>
        <View style={styles.fushaIkona} pointerEvents="none">
          <UrezaIcon name={ikona} size={22} color={colors.textSecondary} />
        </View>
        <TextInput
          style={[styles.input, fokus && styles.inputFokus, gabim ? styles.inputGabim : null]}
          value={vlera}
          onChangeText={onNdrysho}
          onFocus={() => {
            setFokus(true);
            onFocus();
          }}
          onBlur={() => setFokus(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.inputBorder}
          maxLength={tipi === "telefoni" ? undefined : tipi === "numer" ? 12 : 80} // the phone has its own limit
          keyboardType={tipi === "telefoni" ? "phone-pad" : tipi === "numer" ? "number-pad" : "default"}
          autoCapitalize={tipi === "emri" ? "words" : "sentences"}
          autoComplete={tipi === "emri" ? "name" : tipi === "telefoni" ? "tel" : "off"}
          accessibilityLabel={etiketa}
        />
      </View>
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : ndihme ? <Text style={styles.ndihme}>{ndihme}</Text> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 2: how the Miku works (saved with useProfiliIPunes().ruaj, as on Profili).

function HapiPuna({
  puna,
  onVazhdo,
}: {
  puna: ReturnType<typeof useProfiliIPunes>;
  onVazhdo: () => void;
}) {
  const toast = useToast();
  const tekstet = useTekstet();
  const tx = tekstet.mikuFillimi;
  const pp = tekstet.punaProfili;
  const revealSoon = useRevealOnFocus();
  const [lloji, setLloji] = useState<LlojiIMikut | null>(puna.profili?.lloji ?? null);
  const [biznesi, setBiznesi] = useState(puna.profili?.biznesi ?? "");
  const [nrb, setNrb] = useState(puna.profili?.nrb ?? "");
  const [gabim, setGabim] = useState<string | null>(null);
  const [duke, setDuke] = useState(false);

  // the saved profile arrived after the first render: the form starts from it
  const [ngarkuar, setNgarkuar] = useState(puna.profili);
  if (ngarkuar !== puna.profili) {
    setNgarkuar(puna.profili);
    if (puna.profili) {
      setLloji(puna.profili.lloji);
      setBiznesi(puna.profili.biznesi ?? "");
      setNrb(puna.profili.nrb ?? "");
    }
  }

  // `gati` is false both while it loads and when supabase/besimi.sql has not been run, so the
  // Miku is never stuck here: they can go on and fill it in later on Profili
  if (!puna.gati) {
    return (
      <GjendjaBosh
        ikona="clock"
        titulli={tx.ngarkohet}
        teksti={tx.ngarkohetNen}
        veprimi={{ etiketa: tx.vazhdo, onPress: onVazhdo }}
      />
    );
  }

  async function vazhdo() {
    if (duke) return;
    if (!lloji) {
      setGabim(pp.zgjidh);
      return;
    }
    const emriBiznesit = biznesi.trim();
    const numri = nrb.replace(/\s+/g, "");
    if (lloji === "kompani" && (emriBiznesit.length < 2 || !/^[0-9]{6,12}$/.test(numri))) {
      setGabim(pp.gabimKompani);
      return;
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await puna.ruaj({
      lloji,
      biznesi: lloji === "kompani" || lloji === "mjeshter" ? emriBiznesit || null : null,
      nrb: lloji === "kompani" ? numri : null,
    });
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(tekstet, mesazh));
      return;
    }
    toast.sukses(pp.uRuajt);
    onVazhdo();
  }

  return (
    <View style={styles.karta}>
      <View style={styles.rrjeta}>
        {LLOJET_E_MIKUT.map((l) => {
          const zgjedhur = l.vlera === lloji;
          return (
            <Pressable
              key={l.vlera}
              onPress={() => {
                setLloji(l.vlera);
                setGabim(null);
              }}
              style={({ pressed }) => [styles.lloji, zgjedhur && styles.llojiZgjedhur, pressed && styles.shtypur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={`${pp.llojet[l.vlera].emri}: ${pp.llojet[l.vlera].pershkrimi}`}
            >
              <View style={[styles.llojiIkona, zgjedhur && styles.llojiIkonaZgjedhur]}>
                <UrezaIcon name={l.ikona} size={20} color={zgjedhur ? colors.white : colors.petrol} strokeWidth={2.2} />
              </View>
              <Text style={styles.llojiEmri}>{pp.llojet[l.vlera].emri}</Text>
              <Text style={styles.llojiPershkrimi}>{pp.llojet[l.vlera].pershkrimi}</Text>
            </Pressable>
          );
        })}
      </View>

      {lloji === "kompani" ? (
        <>
          <Fusha
            etiketa={pp.emriBiznesit}
            ikona="houses"
            vlera={biznesi}
            onNdrysho={setBiznesi}
            placeholder={pp.emriBiznesitShembull}
            onFocus={revealSoon}
            tipi="tekst"
          />
          <Fusha
            etiketa={pp.numriArbk}
            ikona="doc"
            vlera={nrb}
            onNdrysho={setNrb}
            placeholder={pp.numriShembull}
            onFocus={revealSoon}
            tipi="numer"
          />
        </>
      ) : null}
      {lloji === "mjeshter" ? (
        <Fusha
          etiketa={pp.zanatiOpsional}
          ikona="key"
          vlera={biznesi}
          onNdrysho={setBiznesi}
          placeholder={pp.zanatiShembull}
          onFocus={revealSoon}
          tipi="tekst"
        />
      ) : null}

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Butoni etiketa={tx.vazhdo} ikona="arrow" onPress={vazhdo} duke={duke} joAktiv={!lloji} />
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 3: what happens next: verification by the team, a contract for every visit, the terms.

function HapiMePas({ onGati }: { onGati: () => void }) {
  const router = useRouter();
  const tx = useTekstet().mikuFillimi;
  const verifikimi = useVerifikimiIm();
  const verifikuar = verifikimi.njohur && verifikimi.verifikuarAt !== null;

  return (
    <>
      <View style={styles.karta}>
        <RreshtiPas
          ikona={verifikuar ? "shield" : "clock"}
          ngjyra={verifikuar ? colors.ok : colors.kujdes}
          sfondi={verifikuar ? colors.okBg : colors.kujdesBg}
          titulli={verifikuar ? tx.verifikuar : tx.verifikimi}
          teksti={
            verifikuar ? tx.verifikuarNen : tx.verifikimiNen
          }
        />
        <RreshtiPas
          ikona="doc"
          ngjyra={colors.petrol}
          sfondi={colors.ikonaBg}
          titulli={tx.kontrata}
          teksti={tx.kontrataNen}
        />
        <RreshtiPas
          ikona="check"
          ngjyra={colors.teal}
          sfondi={colors.ikonaBg}
          titulli={tx.deshmi}
          teksti={tx.deshmiNen}
          fundit
        />
      </View>

      <Pressable
        style={({ pressed }) => [styles.kushtet, pressed && styles.shtypur]}
        onPress={() => router.push("/kushtet")}
        accessibilityRole="link"
        accessibilityLabel={tx.kushtet}
      >
        <UrezaIcon name="book" size={20} color={colors.petrol} strokeWidth={2.2} />
        <Text style={styles.kushtetTeksti}>{tx.kushtet}</Text>
        <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
      </Pressable>

      <Butoni etiketa={tx.shkoTeKerkesat} ikona="arrow" onPress={onGati} />
    </>
  );
}

function RreshtiPas({
  ikona,
  ngjyra,
  sfondi,
  titulli,
  teksti,
  fundit,
}: {
  ikona: IconName;
  ngjyra: string;
  sfondi: string;
  titulli: string;
  teksti: string;
  fundit?: boolean;
}): ReactNode {
  return (
    <View style={[styles.pas, !fundit && styles.ndarje]} accessible accessibilityLabel={`${titulli}. ${teksti}`}>
      <View style={[styles.pasIkona, { backgroundColor: sfondi }]}>
        <UrezaIcon name={ikona} size={20} color={ngjyra} strokeWidth={2.3} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.pasTitulli}>{titulli}</Text>
        <Text style={styles.ndihme}>{teksti}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pa: { backgroundColor: "transparent" },
  shtypur: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 18, gap: 14, ...hija.karta },

  // step indicator
  tregues: { flexDirection: "row" },
  treguesHapi: { flex: 1, alignItems: "center", gap: 6 },
  treguesRresht: { flexDirection: "row", alignItems: "center", width: "100%" },
  treguesVija: { flex: 1, height: 2, backgroundColor: colors.line },
  treguesVijaPlote: { backgroundColor: colors.petrol },
  treguesPika: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  treguesPikaAktive: { borderColor: colors.petrol, borderWidth: 3 },
  treguesPikaBere: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  treguesNumri: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  treguesNumriAktiv: { color: colors.petrol, fontFamily: font.w800 },
  treguesEmri: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  treguesEmriAktiv: { color: colors.petrol, fontFamily: font.w800 },

  // fields
  fusha: { gap: 6 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700 },
  fushaIkona: { position: "absolute", left: 16, top: 17, zIndex: 1 },
  input: {
    height: 56,
    paddingLeft: 48,
    paddingRight: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  inputGabim: { borderColor: colors.error },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },

  // work type
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  lloji: {
    width: "47%",
    flexGrow: 1,
    minHeight: 120,
    padding: 12,
    gap: 4,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  llojiZgjedhur: { borderColor: colors.petrol, backgroundColor: colors.background },
  llojiIkona: {
    width: 38,
    height: 38,
    borderRadius: rrezja.ikona,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  llojiIkonaZgjedhur: { backgroundColor: colors.petrol },
  llojiEmri: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  llojiPershkrimi: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w500 },

  // what happens next
  pas: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 4 },
  ndarje: { paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.background },
  pasIkona: {
    width: 40,
    height: 40,
    borderRadius: rrezja.ikona,
    alignItems: "center",
    justifyContent: "center",
  },
  pasTitulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  kushtet: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: rrezja.butoni,
    backgroundColor: colors.ikonaBg,
  },
  kushtetTeksti: { flex: 1, color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
});
