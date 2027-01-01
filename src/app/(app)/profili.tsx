import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef, type RefObject } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { FletaModale } from "@/components/FletaModale";
import { KartaEProfilitTePunes } from "@/components/ProfiliIPunes";
import { NGJYRA_E_YJEVE, Yjet } from "@/components/Yjet";
import { KartaETeDhenaveTeKontrates } from "@/components/TeDhenatPerKontrate";
import { RreshtiNdezes } from "@/components/RreshtiNdezes";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija } from "@/constants/ureza";
import { useVerifikimiIm } from "@/lib/admini";
import { useDhenat } from "@/lib/dhenat";
import { LLOJET_E_MIKUT, useProfiliIPunes } from "@/lib/kontrata";
import { mbledhTeDhenat, ndajTeDhenat } from "@/lib/eksporti";
import { gjendjaELejes, hapCilesimetETelefonit, kerkoLejen, type GjendjaELejes } from "@/lib/pajisja";
import { hapatEProfilit, plotesimi } from "@/lib/plotesimi";
import { dataMeOre, dataShkurt, gabimi, tekstetPer, useTekstet } from "@/i18n";
import { GJUHET, useProfili, type Gjuha, type Ndryshimet } from "@/lib/profili";
import { dil, useSesioni } from "@/lib/sesioni";
import { gabimiITelefonit, kufizoTelefonin, pastroTelefonin } from "@/lib/telefoni";
import { mesatarja, useVleresimetEMia, type BurimiIVleresimeve, type Vleresimi } from "@/lib/vleresimi";

// "Profili im" (design: Profili): the completeness of the profile, the personal data, the
// notification choices, privacy (download the data, ask for the account to be deleted) and sign out.
// The settings are saved in the account (supabase/profili.sql); until that file is run they stay on
// the phone, and the screen says so.

// The name and phone fields, so a missing step in the completeness card can take the person
// straight to the field (focusing it also scrolls it into view).
type Fusha = ComponentRef<typeof TextInput>;
type FushatEProfilit = { emriRef: RefObject<Fusha | null>; telefoniRef: RefObject<Fusha | null> };

export default function Profili() {
  const { profili, rifresko } = useProfili();
  const roli = profili?.roli ?? "klient";
  // one copy of the Miku's work profile for the header and the "Si punon si Miku" form
  const puna = useProfiliIPunes();
  // the clients' stars, for a Miku (supabase/vleresimi.sql): one copy for the header and the comments
  const vleresimet = useVleresimetEMia(roli === "miku");
  const emriRef = useRef<Fusha>(null);
  const telefoniRef = useRef<Fusha>(null);
  const t = useTekstet();

  // the bell on Ballina opens this page at "Njoftimet"
  const { te, kerkesa } = useLocalSearchParams<{ te?: string; kerkesa?: string }>();
  const [njoftimetY, setNjoftimetY] = useState<number | null>(null);
  const [deriNe, setDeriNe] = useState<number | null>(null);
  useEffect(() => {
    if (te !== "njoftimet" || njoftimetY === null) return;
    const ora = setTimeout(() => setDeriNe(njoftimetY), 250); // after the cards above have settled
    return () => {
      clearTimeout(ora);
      setDeriNe(null);
    };
  }, [te, kerkesa, njoftimetY]);

  return (
    <EkraniMeHero kicker={t.profili.kicker} title={t.profili.titulli} subtitle={t.profili.nentitulli} deriNe={deriNe}>
      {profili ? (
        <>
          <KokaEProfilit puna={puna} vleresimet={vleresimet.lista} burimiVleresimeve={vleresimet.burimi} />
          {roli === "miku" ? <KartaEKomenteve vleresimet={vleresimet.lista} /> : null}
          <KartaEPlotesimit emriRef={emriRef} telefoniRef={telefoniRef} />
          <KartaETeDhenave emriRef={emriRef} telefoniRef={telefoniRef} />
          {roli === "klient" ? (
            <View onLayout={(e) => setNjoftimetY(e.nativeEvent.layout.y)}>
              <KartaENjoftimeve />
            </View>
          ) : null}
          {roli === "miku" ? <KartaEProfilitTePunes puna={puna} /> : null}
          {roli === "klient" || roli === "miku" ? <KartaETeDhenaveTeKontrates roli={roli} /> : null}
          <KartaEPrivatesise />
        </>
      ) : (
        <KartaPaProfil onProvo={() => void rifresko()} />
      )}

      <DilButon />
    </EkraniMeHero>
  );
}

// ---------------------------------------------------------------------------------------------
// Header and completeness

function inicialet(emri: string | null | undefined, email: string | null | undefined): string {
  const fjalet = (emri ?? "").trim().split(/\s+/).filter(Boolean);
  if (fjalet.length >= 2) return (fjalet[0].charAt(0) + fjalet[1].charAt(0)).toUpperCase();
  if (fjalet.length === 1) return fjalet[0].charAt(0).toUpperCase();
  return (email ?? "?").charAt(0).toUpperCase();
}

const ROLET: Record<"klient" | "miku" | "admin", { ikona: IconName; bg: string; fg: string }> = {
  klient: { ikona: "user", bg: colors.ikonaBg, fg: colors.petrol },
  miku: { ikona: "compass", bg: colors.ikonaBg, fg: colors.teal },
  admin: { ikona: "key", bg: colors.kujdesBg, fg: colors.kujdes },
};

// The top of Profili: a round badge with the initials, the name and email, the role, and for a
// Miku how they work ("Kompani · Shtëpia e Sigurt") and, once the Urëza team has verified them,
// "I verifikuar".
function KokaEProfilit({
  puna,
  vleresimet,
  burimiVleresimeve,
}: {
  puna: ReturnType<typeof useProfiliIPunes>;
  vleresimet: Vleresimi[];
  burimiVleresimeve: BurimiIVleresimeve;
}) {
  const { perdoruesi } = useSesioni();
  const { profili } = useProfili();
  const t = useTekstet();
  const verifikimi = useVerifikimiIm();
  const roli = profili?.roli ?? "klient";
  const r = ROLET[roli];
  const eVerifikuar = roli === "miku" && verifikimi.njohur && verifikimi.verifikuarAt !== null;
  const lloji = roli === "miku" ? puna.profili?.lloji : null;
  const llojiTeksti = lloji
    ? `${t.punaProfili.llojet[lloji].emri}${puna.profili?.biznesi ? ` · ${puna.profili.biznesi}` : ""}`
    : null;
  const llojiIkona = LLOJET_E_MIKUT.find((l) => l.vlera === lloji)?.ikona ?? "doc";
  const mes = mesatarja(vleresimet);
  const nrYjeve = mes ? Math.round(Number(mes.replace(",", "."))) : 0;

  return (
    <View style={[styles.karta, styles.kokaKarta]}>
      <View style={styles.koka}>
        <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.avatarText}>{inicialet(profili?.emri, perdoruesi?.email)}</Text>
        </View>
        <View style={styles.kryeTekst}>
          <Text style={styles.emri} numberOfLines={1} accessibilityRole="header">
            {profili?.emri ?? perdoruesi?.email}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {perdoruesi?.email}
          </Text>
          <View style={styles.distinktivet}>
            <View style={[styles.distinktiv, { backgroundColor: r.bg }]} accessible accessibilityLabel={t.profili.roliEtiketa(t.profili.rolet[roli])}>
              <UrezaIcon name={r.ikona} size={14} color={r.fg} strokeWidth={2.4} />
              <Text style={[styles.distinktivText, { color: r.fg }]}>{t.profili.rolet[roli]}</Text>
            </View>
            {llojiTeksti ? (
              <View
                style={[styles.distinktiv, styles.distinktivPuna, { backgroundColor: colors.ikonaBg }]}
                accessible
                accessibilityLabel={t.profili.punonSi(llojiTeksti)}
              >
                <UrezaIcon name={llojiIkona} size={14} color={colors.petrol} strokeWidth={2.4} />
                <Text style={[styles.distinktivText, { color: colors.petrol }]} numberOfLines={1}>
                  {llojiTeksti}
                </Text>
              </View>
            ) : null}
            {eVerifikuar ? (
              <View style={[styles.distinktiv, { backgroundColor: colors.okBg }]} accessible accessibilityLabel={t.profili.verifikuarEtiketa}>
                <UrezaIcon name="shield" size={14} color={colors.ok} strokeWidth={2.4} />
                <Text style={[styles.distinktivText, { color: colors.ok }]}>{t.profili.verifikuar}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* the Miku's stars belong to who they are, so they sit in the header, not in a list below */}
      {roli === "miku" && burimiVleresimeve === "supabase" ? (
        <View
          style={styles.kokaYjet}
          accessible
          accessibilityLabel={
            mes ? t.profili.vleresimiEtiketa(mes, vleresimet.length) : t.profili.paVleresimeEtiketa
          }
        >
          <View style={styles.kokaYjetNumri}>
            <UrezaIcon name="star" size={22} color={NGJYRA_E_YJEVE} fill={mes ? NGJYRA_E_YJEVE : "none"} strokeWidth={2} />
            <Text style={styles.kokaYjetVlera}>{mes ?? "–"}</Text>
          </View>
          <View style={styles.flex1}>
            {mes ? <Yjet vlera={nrYjeve} madhesia={14} /> : null}
            <Text style={styles.kokaYjetTeksti}>
              {mes ? t.profili.vleresimeNgaKlientet(vleresimet.length) : t.profili.paVleresime}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// The last few things clients wrote about the Miku's visits (only ratings with a comment).
function KartaEKomenteve({ vleresimet }: { vleresimet: Vleresimi[] }) {
  const meKoment = vleresimet.filter((v) => (v.komenti ?? "").trim() !== "").slice(0, 3);
  const t = useTekstet();
  if (meKoment.length === 0) return null;
  return (
    <View style={[styles.karta, styles.hije]}>
      <TitulliIGrupit ikona="star" titulli={t.profili.caThone} />
      {meKoment.map((v, i) => (
        <View key={v.vizitaId} style={[styles.komenti, i > 0 && styles.komentiNdarje]}>
          <View style={styles.komentiKrye}>
            <Yjet vlera={v.yjet} madhesia={14} />
            <Text style={styles.komentiData}>{dataShkurt(t, v.krijuarAt.slice(0, 10))}</Text>
          </View>
          <Text style={styles.komentiTeksti}>“{v.komenti}”</Text>
        </View>
      ))}
    </View>
  );
}

function KartaEPlotesimit({ emriRef, telefoniRef }: FushatEProfilit) {
  const router = useRouter();
  const { perdoruesi } = useSesioni();
  const { profili, cilesimet } = useProfili();
  const { pronat } = useDhenat();
  const roli = profili?.roli ?? "klient";
  const t = useTekstet();

  const hapat = hapatEProfilit({
    roli,
    emri: profili?.emri ?? null,
    email: perdoruesi?.email ?? null,
    telefoni: cilesimet.telefoni,
    ka_prona: pronat.length > 0,
    ka_vendndodhje: pronat.some((p) => p.koordinatat !== null),
  });
  const p = plotesimi(hapat);

  const mungojne = hapat.filter((h) => !h.kryer);

  return (
    <View style={[styles.karta, styles.hije]}>
      <View style={styles.progresi}>
        <UnazaEProgresit perqindja={p.perqindja} />
        <View style={styles.kryeTekst}>
          <Text style={styles.progresiTitulli}>
            {p.perqindja === 100 ? t.profili.iPlote : t.profili.ploteso}
          </Text>
          <Text style={styles.ndihme}>{t.profili.hapaKryer(p.kryer, p.total, p.perqindja === 100)}</Text>
        </View>
      </View>

      {mungojne.length > 0 ? (
        <View>
          {mungojne.map((h) => {
            const shko = SHKO_TE_HAPI[h.etiketa];
            const fusha = FUSHA_E_HAPIT[h.etiketa];
            return (
              <Rreshti
                key={h.etiketa}
                ikona={shko?.ikona ?? (fusha === "telefoni" ? "phone" : fusha === "emri" ? "user" : "plus")}
                titulli={t.profili.hapat[h.etiketa]?.titulli ?? h.etiketa}
                nentitulli={t.profili.hapat[h.etiketa]?.keshille ?? h.keshille}
                onPress={
                  shko
                    ? () => router.navigate(shko.faqja)
                    : fusha
                      ? () => (fusha === "emri" ? emriRef : telefoniRef).current?.focus()
                      : undefined
                }
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

// the steps that are filled in the form below (the email cannot be changed from the app)
const FUSHA_E_HAPIT: Record<string, "emri" | "telefoni"> = { Emri: "emri", Telefoni: "telefoni" };

// the steps that are filled on another screen
const SHKO_TE_HAPI: Record<string, { faqja: "/pronat" | "/harta"; ikona: IconName }> = {
  Prona: { faqja: "/pronat", ikona: "houses" },
  "Vendndodhja e pronës": { faqja: "/harta", ikona: "pin" },
};

// The percentage as a ring (react-native-svg): a light track and a teal arc from the top.
function UnazaEProgresit({ perqindja }: { perqindja: number }) {
  const madhesia = 76;
  const trashesia = 8;
  const r = (madhesia - trashesia) / 2;
  const perimetri = 2 * Math.PI * r;
  const t = useTekstet();
  return (
    <View
      style={{ width: madhesia, height: madhesia }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t.profili.perqindja(perqindja)}
      accessibilityValue={{ min: 0, max: 100, now: perqindja }}
    >
      <Svg width={madhesia} height={madhesia}>
        <Circle cx={madhesia / 2} cy={madhesia / 2} r={r} stroke={colors.line} strokeWidth={trashesia} fill="none" />
        <Circle
          cx={madhesia / 2}
          cy={madhesia / 2}
          r={r}
          stroke={colors.teal}
          strokeWidth={trashesia}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${perimetri} ${perimetri}`}
          strokeDashoffset={perimetri * (1 - perqindja / 100)}
          transform={`rotate(-90 ${madhesia / 2} ${madhesia / 2})`}
        />
      </Svg>
      <View style={styles.unazaMes} pointerEvents="none">
        <Text style={styles.unazaNumri}>{perqindja}%</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Rows and group titles: every row has an icon on the left and the text; a row that opens
// something has an arrow on the right.

function TitulliIGrupit({ ikona, titulli }: { ikona: IconName; titulli: string }) {
  return (
    <View style={styles.grupiKrye}>
      <View style={styles.grupiIkona}>
        <UrezaIcon name={ikona} size={20} color={colors.petrol} strokeWidth={2.2} />
      </View>
      <Text style={styles.titulli} accessibilityRole="header">
        {titulli}
      </Text>
    </View>
  );
}

function Rreshti({
  ikona,
  titulli,
  nentitulli,
  ngjyra = colors.ink,
  shenja,
  duke = false,
  onPress,
}: {
  ikona: IconName;
  titulli: string;
  nentitulli?: string;
  ngjyra?: string;
  shenja?: string; // a small "✓ …" chip under the text, e.g. "Gjithmonë"; the row keeps its full width
  duke?: boolean;
  onPress?: () => void;
}) {
  const etiketa = [titulli, nentitulli, shenja].filter(Boolean).join(". ");
  const brenda = (
    <>
      <View style={styles.rreshtiIkona}>
        <UrezaIcon name={ikona} size={20} color={ngjyra === colors.ink ? colors.petrol : ngjyra} strokeWidth={2.2} />
      </View>
      <View style={styles.lidhjaTekst}>
        <Text style={[styles.rreshtiTitulli, { color: ngjyra }]}>{titulli}</Text>
        {nentitulli ? <Text style={styles.ndihme}>{nentitulli}</Text> : null}
        {shenja ? (
          <View style={styles.aktive}>
            <UrezaIcon name="check" size={14} color={colors.ok} strokeWidth={2.8} />
            <Text style={styles.aktiveText}>{shenja}</Text>
          </View>
        ) : null}
      </View>
      {duke ? (
        <ActivityIndicator color={colors.petrol} />
      ) : onPress ? (
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View style={styles.rreshti} accessible accessibilityLabel={etiketa}>
        {brenda}
      </View>
    );
  }
  return (
    <Pressable
      style={({ pressed }) => [styles.rreshti, (duke || pressed) && styles.shtypur]}
      onPress={onPress}
      disabled={duke}
      accessibilityRole="button"
      accessibilityLabel={titulli}
      accessibilityHint={nentitulli}
    >
      {brenda}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------------------------
// Personal data

type Statusi = { gabim: string } | null;

function KartaETeDhenave({ emriRef, telefoniRef }: FushatEProfilit) {
  const router = useRouter();
  const { perdoruesi } = useSesioni();
  const { profili, burimi, cilesimet, cilesimetNeLlogari, ruajTeDhenat } = useProfili();
  const toast = useToast();
  const revealSoon = useRevealOnFocus();

  const emriRuajtur = profili?.emri ?? "";
  const telefoniRuajtur = cilesimet.telefoni ?? "";
  const t = useTekstet();

  const [emri, setEmri] = useState(emriRuajtur);
  const [telefoni, setTelefoni] = useState(telefoniRuajtur);
  // the language is saved on its own, at the tap: the whole app switches at once
  const gjuha = cilesimet.gjuha;
  const [dukeGjuha, setDukeGjuha] = useState<Gjuha | null>(null);
  const [fokus, setFokus] = useState<"emri" | "telefoni" | null>(null);
  const [gabimEmri, setGabimEmri] = useState<string | null>(null);
  const [gabimTelefoni, setGabimTelefoni] = useState<string | null>(null);
  const [duke, setDuke] = useState(false);
  const [statusi, setStatusi] = useState<Statusi>(null);

  // what is saved changed (the profile arrived, or the save worked): the form shows it.
  // Adjusted while rendering (not in an effect), so the old value never shows for a frame.
  const [ruajturParaprak, setRuajturParaprak] = useState({ emri: emriRuajtur, telefoni: telefoniRuajtur });
  if (ruajturParaprak.emri !== emriRuajtur || ruajturParaprak.telefoni !== telefoniRuajtur) {
    if (ruajturParaprak.emri !== emriRuajtur) setEmri(emriRuajtur);
    if (ruajturParaprak.telefoni !== telefoniRuajtur) setTelefoni(telefoniRuajtur);
    setRuajturParaprak({ emri: emriRuajtur, telefoni: telefoniRuajtur });
  }

  // a number saved before the rule of src/lib/telefoni.ts stays until the user changes it
  const telefoniNdryshoi = telefoni.trim() !== telefoniRuajtur && pastroTelefonin(telefoni) !== telefoniRuajtur;
  const eNdryshuar = emri.trim() !== emriRuajtur || telefoniNdryshoi;
  const kontrolloTelefonin = () => {
    const g = telefoniNdryshoi ? gabimiITelefonit(telefoni) : null;
    return g && gabimi(t, g);
  };

  async function ndryshoGjuhen(kodi: Gjuha) {
    if (kodi === gjuha || dukeGjuha) return;
    setStatusi(null);
    setDukeGjuha(kodi);
    const gabim = await ruajTeDhenat({ gjuha: kodi });
    setDukeGjuha(null);
    if (gabim) setStatusi({ gabim });
    else toast.sukses(tekstetPer(kodi).profili.gjuhaUNdrua);
  }

  async function ruaj() {
    if (duke) return;
    const emriIPastruar = emri.trim();
    const gEmri = emriIPastruar.length < 2 ? t.profili.gabimEmri : null;
    const gTelefoni = kontrolloTelefonin();
    setGabimEmri(gEmri);
    setGabimTelefoni(gTelefoni);
    setStatusi(null);
    if (gEmri || gTelefoni) return;

    const n: Ndryshimet = {};
    if (emriIPastruar !== emriRuajtur) n.emri = emriIPastruar;
    const telefoniIPastruar = pastroTelefonin(telefoni);
    if (telefoniNdryshoi) n.telefoni = telefoniIPastruar === "" ? null : telefoniIPastruar;

    setDuke(true);
    const gabim = await ruajTeDhenat(n);
    setDuke(false);
    setStatusi(gabim ? { gabim } : null);
    if (!gabim) toast.sukses(t.profili.uRuajten);
  }

  return (
    <View style={[styles.karta, styles.hije]}>
      <TitulliIGrupit ikona="user" titulli={t.profili.teDhenat} />

      {!cilesimetNeLlogari ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>
            {burimi === "demo"
              ? t.profili.paTabele
              : t.profili.paSql}
          </Text>
        </View>
      ) : null}

      <View style={styles.forma}>
        <View style={styles.fusha}>
          <Text style={styles.label}>{t.profili.emriMbiemri}</Text>
          <View>
            <View style={styles.ikona} pointerEvents="none">
              <UrezaIcon name="user" size={22} color={colors.textSecondary} />
            </View>
            <TextInput
              ref={emriRef}
              style={[styles.input, fokus === "emri" && styles.inputFokus, gabimEmri ? styles.inputGabim : null]}
              value={emri}
              onChangeText={(t) => {
                setEmri(t);
                setStatusi(null);
                if (gabimEmri) setGabimEmri(null);
              }}
              onFocus={() => {
                setFokus("emri");
                revealSoon();
              }}
              onBlur={() => setFokus(null)}
              placeholder={t.mikuFillimi.emriShembull}
              placeholderTextColor="#8FA3AC"
              maxLength={40}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              accessibilityLabel={t.profili.emriMbiemri}
            />
          </View>
          {gabimEmri ? <Text style={styles.gabim}>{gabimEmri}</Text> : null}
        </View>

        <View style={styles.fusha}>
          <Text style={styles.label}>Email</Text>
          <View>
            <View style={styles.ikona} pointerEvents="none">
              <UrezaIcon name="mail" size={22} color={colors.textSecondary} />
            </View>
            <View
              style={[styles.input, styles.inputPaNdryshim]}
              accessible
              accessibilityLabel={`Email: ${perdoruesi?.email ?? ""}`}
            >
              <Text style={styles.inputPaNdryshimText} numberOfLines={1}>
                {perdoruesi?.email}
              </Text>
            </View>
          </View>
          <Text style={styles.ndihme}>
            {t.profili.emailNdihme}
          </Text>
        </View>

        <View style={styles.fusha}>
          <Text style={styles.label}>{t.profili.telefoni}</Text>
          <View>
            <View style={styles.ikona} pointerEvents="none">
              <UrezaIcon name="phone" size={22} color={colors.textSecondary} />
            </View>
            <TextInput
              ref={telefoniRef}
              style={[
                styles.input,
                fokus === "telefoni" && styles.inputFokus,
                gabimTelefoni ? styles.inputGabim : null,
              ]}
              value={telefoni}
              onChangeText={(t) => {
                setTelefoni(kufizoTelefonin(t));
                setStatusi(null);
                if (gabimTelefoni) setGabimTelefoni(null);
              }}
              onFocus={() => {
                setFokus("telefoni");
                revealSoon();
              }}
              onBlur={() => {
                setFokus(null);
                const g = kontrolloTelefonin();
                setGabimTelefoni(g);
                if (!g && telefoniNdryshoi) setTelefoni(pastroTelefonin(telefoni));
              }}
              placeholder="+383 44 000 000"
              placeholderTextColor="#8FA3AC"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              accessibilityLabel={t.profili.telefoni}
            />
          </View>
          {gabimTelefoni ? (
            <Text style={styles.gabim}>{gabimTelefoni}</Text>
          ) : (
            <Text style={styles.ndihme}>{t.profili.telefoniNdihme}</Text>
          )}
        </View>

        <View style={styles.fusha}>
          <Text style={styles.label} nativeID="gjuha-etiketa">
            {t.profili.gjuha}
          </Text>
          <View style={styles.zgjedhesi}>
            <View pointerEvents="none">
              <UrezaIcon name="globe" size={22} color={colors.textSecondary} />
            </View>
            {GJUHET.map((g) => {
              const aktive = (dukeGjuha ?? gjuha) === g.kodi;
              return (
                <Pressable
                  key={g.kodi}
                  style={[styles.gjuha, aktive && styles.gjuhaAktive]}
                  onPress={() => void ndryshoGjuhen(g.kodi)}
                  disabled={dukeGjuha !== null}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: aktive }}
                  aria-checked={aktive}
                  accessibilityLabel={g.emri}
                >
                  <Text style={[styles.gjuhaText, aktive && styles.gjuhaTextAktive]}>{g.emri}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.ndihme}>{t.profili.gjuhaNdihme}</Text>
        </View>

        <Pressable
          style={[styles.primary, (!eNdryshuar || duke) && styles.disabled]}
          onPress={ruaj}
          disabled={!eNdryshuar || duke}
          accessibilityRole="button"
          accessibilityLabel={t.profili.ruaj}
          accessibilityState={{ disabled: !eNdryshuar || duke }}
        >
          {duke ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Text style={styles.primaryText}>{t.profili.ruaj}</Text>
              <UrezaIcon name="check" size={22} color={colors.white} strokeWidth={2.3} />
            </>
          )}
        </Pressable>

        {statusi && "gabim" in statusi ? <Text style={styles.gabim}>{statusi.gabim}</Text> : null}
      </View>

      {profili && profili.roli !== "admin" ? (
        <Rreshti
          ikona="sparkle"
          titulli={t.profili.ndryshoRolin}
          nentitulli={t.profili.ndryshoRolinNen(profili.roli === "klient", burimi === "demo")}
          onPress={() => router.push("/roli")}
        />
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Notifications

type FushaENjoftimit = "njoftoPranimin" | "njoftoRaportin" | "njoftoKujtesen";

// A switch that is saved at once: it flips right away and goes back when the save fails.
function NdezesIRuajtur({
  ikona,
  titulli,
  nentitulli,
  fusha,
  onGabim,
}: {
  ikona: IconName;
  titulli: string;
  nentitulli: string;
  fusha: FushaENjoftimit;
  onGabim: (mesazh: string | null) => void;
}) {
  const { cilesimet, ruajTeDhenat } = useProfili();
  const [pritje, setPritje] = useState<boolean | null>(null);
  const vlera = pritje ?? cilesimet[fusha];

  async function ndrysho(i_ri: boolean) {
    setPritje(i_ri);
    onGabim(null);
    const n: Ndryshimet = {};
    n[fusha] = i_ri;
    const gabim = await ruajTeDhenat(n);
    setPritje(null);
    if (gabim) onGabim(gabim);
  }

  return <RreshtiNdezes ikona={ikona} titulli={titulli} nentitulli={nentitulli} vlera={vlera} onNdrysho={ndrysho} />;
}

function KartaENjoftimeve() {
  const [gabim, setGabim] = useState<string | null>(null);
  const t = useTekstet();
  // whether the phone lets Urëza show notifications (the switches below are only the account's wish)
  const [leja, setLeja] = useState<GjendjaELejes | null>(null);
  useEffect(() => {
    void gjendjaELejes().then(setLeja);
  }, []);
  return (
    <View style={[styles.karta, styles.hije]}>
      <TitulliIGrupit ikona="bell" titulli={t.profili.njoftimet} />
      <Text style={styles.ndihme}>{t.profili.njoftimetNdihme}</Text>
      <View style={styles.listaNdezesish}>
        <NdezesIRuajtur
          ikona="check"
          titulli={t.profili.njoftoPranimin}
          nentitulli={t.profili.njoftoPranimin2}
          fusha="njoftoPranimin"
          onGabim={setGabim}
        />
        <NdezesIRuajtur
          ikona="doc"
          titulli={t.profili.njoftoRaportin}
          nentitulli={t.profili.njoftoRaportin2}
          fusha="njoftoRaportin"
          onGabim={setGabim}
        />
        <NdezesIRuajtur
          ikona="clock"
          titulli={t.profili.njoftoKujtesen}
          nentitulli={t.profili.njoftoKujtesen2}
          fusha="njoftoKujtesen"
          onGabim={setGabim}
        />
      </View>
      {leja === "pa_pyetur" ? (
        <Pressable
          style={styles.dytesor}
          onPress={() => void kerkoLejen(t.njoftimet.kanali).then(setLeja)}
          accessibilityRole="button"
        >
          <Text style={styles.dytesorText}>{t.njoftimet.lejo}</Text>
        </Pressable>
      ) : leja === "refuzuar" ? (
        <>
          <Text style={styles.ndihme}>{t.njoftimet.teFikura}</Text>
          <Pressable style={styles.dytesor} onPress={hapCilesimetETelefonit} accessibilityRole="button">
            <Text style={styles.dytesorText}>{t.njoftimet.hapCilesimet}</Text>
          </Pressable>
        </>
      ) : leja === "pa_mbeshtetje" ? (
        <Text style={styles.ndihme}>{t.njoftimet.paMbeshtetje}</Text>
      ) : null}
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Privacy

function KartaEPrivatesise() {
  const router = useRouter();
  const { perdoruesi } = useSesioni();
  const { profili, fshirjaKerkuar, kerkoFshirjen } = useProfili();
  const roli = profili?.roli ?? "klient";
  const t = useTekstet();
  const [duke, setDuke] = useState(false);
  const [gabimShkarkimi, setGabimShkarkimi] = useState<string | null>(null);
  const [konfirmim, setKonfirmim] = useState(false);
  const [dukeFshirja, setDukeFshirja] = useState(false);
  const [gabimFshirja, setGabimFshirja] = useState<string | null>(null);

  async function shkarko() {
    if (duke || !perdoruesi) return;
    setDuke(true);
    setGabimShkarkimi(null);
    const r = await mbledhTeDhenat({ id: perdoruesi.id, email: perdoruesi.email ?? null });
    if (!r.ok) {
      setDuke(false);
      setGabimShkarkimi(gabimi(t, r.mesazh));
      return;
    }
    const gabim = await ndajTeDhenat(r.tekst);
    setDuke(false);
    if (gabim) setGabimShkarkimi(gabimi(t, gabim));
  }

  async function dergoKerkesen(kerkuar: boolean) {
    if (dukeFshirja) return;
    setDukeFshirja(true);
    setGabimFshirja(null);
    const gabim = await kerkoFshirjen(kerkuar);
    setDukeFshirja(false);
    if (gabim) {
      setGabimFshirja(gabimi(t, gabim));
      return;
    }
    setKonfirmim(false);
  }

  return (
    <View style={[styles.karta, styles.hije]}>
      <TitulliIGrupit ikona="shield" titulli={t.profili.privatesia} />

      <View>
        {roli !== "admin" ? (
          <Rreshti
            ikona="doc"
            titulli={roli === "miku" ? t.profili.kushtetMiku : t.profili.kushtetKlienti}
            nentitulli={roli === "miku" ? t.profili.kushtetMikuNen : t.profili.kushtetKlientiNen}
            onPress={() => router.push("/kushtet")}
          />
        ) : null}

        <Rreshti
          ikona="shield"
          titulli={t.profili.njoftimiPrivatesi}
          nentitulli={t.profili.njoftimiPrivatesiNen}
          onPress={() => router.push("/privatesia")}
        />

        {roli !== "admin" ? (
          <Rreshti
            ikona="eye"
            titulli={roli === "klient" ? t.profili.fototKlienti : t.profili.fototMiku}
            nentitulli={roli === "klient" ? t.profili.fototKlientiNen : t.profili.fototMikuNen}
            shenja={t.profili.gjithmone}
          />
        ) : null}

        <Rreshti
          ikona="download"
          titulli={t.profili.shkarko}
          nentitulli={t.profili.shkarkoNen}
          duke={duke}
          onPress={shkarko}
        />
        {gabimShkarkimi ? <Text style={styles.gabim}>{gabimShkarkimi}</Text> : null}
      </View>

      {roli !== "admin" ? (
        fshirjaKerkuar ? (
          <View style={styles.kerkesa}>
            <Text style={styles.kerkesaTitulli}>{t.profili.fshirjaUDergua}</Text>
            <Text style={styles.kerkesaText}>{t.profili.fshirjaTeksti(dataMeOre(t, fshirjaKerkuar))}</Text>
            {gabimFshirja ? <Text style={styles.gabim}>{gabimFshirja}</Text> : null}
            <Pressable
              style={[styles.dytesor, dukeFshirja && styles.disabled]}
              onPress={() => void dergoKerkesen(false)}
              disabled={dukeFshirja}
              accessibilityRole="button"
            >
              {dukeFshirja ? (
                <ActivityIndicator color={colors.petrol} />
              ) : (
                <Text style={styles.dytesorText}>{t.profili.anuloKerkesen}</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <Rreshti
            ikona="trash"
            titulli={t.profili.fshij}
            nentitulli={t.profili.fshijNen}
            ngjyra={colors.error}
            onPress={() => {
              setGabimFshirja(null);
              setKonfirmim(true);
            }}
          />
        )
      ) : null}

      <FletaModale hapur={konfirmim} mbyll={() => !dukeFshirja && setKonfirmim(false)} titulli={t.profili.teFshihet}>
        <Text style={styles.ndihmeMadhe}>{t.profili.fshijTeksti1}</Text>
        <Text style={styles.ndihmeMadhe}>{t.profili.fshijTeksti2}</Text>
        {gabimFshirja ? <Text style={styles.gabim}>{gabimFshirja}</Text> : null}
        <Pressable
          style={[styles.rrezik, dukeFshirja && styles.disabled]}
          onPress={() => void dergoKerkesen(true)}
          disabled={dukeFshirja}
          accessibilityRole="button"
          accessibilityLabel={t.profili.dergoFshirjen}
        >
          {dukeFshirja ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.primaryText}>{t.profili.dergoFshirjen}</Text>
          )}
        </Pressable>
        <Pressable
          style={styles.dytesor}
          onPress={() => setKonfirmim(false)}
          disabled={dukeFshirja}
          accessibilityRole="button"
          accessibilityLabel={t.profili.mosEFshi}
        >
          <Text style={styles.dytesorText}>{t.profili.mosEFshi}</Text>
        </Pressable>
      </FletaModale>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// No profile yet, and sign out

function KartaPaProfil({ onProvo }: { onProvo: () => void }) {
  const { perdoruesi } = useSesioni();
  const { burimi } = useProfili();
  const t = useTekstet();
  return (
    <View style={styles.karta}>
      <Text style={styles.titulli}>{burimi === "pa_lidhje" ? t.paLidhje.titulli : t.profili.ngarkohet}</Text>
      <Text style={styles.ndihmeMadhe}>
        {burimi === "pa_lidhje" ? t.paLidhje.teksti : t.profili.ngarkohenTeDhenat(perdoruesi?.email ?? null)}
      </Text>
      {burimi === "pa_lidhje" ? (
        <Pressable style={styles.dytesor} onPress={onProvo} accessibilityRole="button">
          <Text style={styles.dytesorText}>{t.paLidhje.provo}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function DilButon() {
  const [duke, setDuke] = useState(false);
  const toast = useToast();
  const t = useTekstet();

  async function dilNga() {
    setDuke(true);
    try {
      await dil();
    } catch (e) {
      toast.gabim(t.profili.daljaGabim((e as Error).message));
    } finally {
      setDuke(false);
    }
  }

  return (
    <Pressable
      style={[styles.dil, duke && styles.disabled]}
      onPress={dilNga}
      disabled={duke}
      accessibilityRole="button"
      accessibilityLabel={t.profili.dilEtiketa}
    >
      {duke ? (
        <ActivityIndicator color={colors.error} />
      ) : (
        <>
          <UrezaIcon name="logout" size={22} color={colors.error} strokeWidth={2.3} />
          <Text style={styles.dilText}>{t.profili.dil}</Text>
        </>
      )}
    </Pressable>
  );
}


const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 22, padding: 20, gap: 12 },
  hije: hija.karta,
  shtypur: { opacity: 0.85 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },

  // header
  kokaKarta: { gap: 16, ...hija.karta },
  koka: { flexDirection: "row", alignItems: "center", gap: 16 },
  flex1: { flex: 1, minWidth: 0, gap: 2 },
  kokaYjet: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.kujdesBg,
  },
  kokaYjetNumri: { flexDirection: "row", alignItems: "center", gap: 6 },
  kokaYjetVlera: { color: colors.ink, fontSize: 26, lineHeight: 32, fontFamily: font.w800 },
  kokaYjetTeksti: { color: colors.kujdes, fontSize: 14, lineHeight: 18, fontFamily: font.w700 },
  komenti: { gap: 6, paddingVertical: 4 },
  komentiNdarje: { borderTopWidth: 1, borderTopColor: colors.background, paddingTop: 12 },
  komentiKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  komentiData: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w600 },
  komentiTeksti: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w500i },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.petrol,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.white, fontSize: 26, fontFamily: font.w800 },
  kryeTekst: { flex: 1, minWidth: 0 },
  emri: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  email: { color: colors.textSecondary, fontSize: 16, lineHeight: 21, fontFamily: font.w500 },
  distinktivet: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  distinktivPuna: { maxWidth: "100%", flexShrink: 1 },
  distinktiv: {
    minHeight: 28,
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  distinktivText: { fontSize: 14, fontFamily: font.w800 },

  // completeness
  progresi: { flexDirection: "row", alignItems: "center", gap: 16 },
  progresiTitulli: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  unazaMes: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  unazaNumri: { color: colors.ink, fontSize: 20, fontFamily: font.w800 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  ndihmeMadhe: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },

  // form
  forma: { gap: 14, marginTop: 4 },
  fusha: { gap: 6 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700 },
  ikona: { position: "absolute", left: 16, top: 17, zIndex: 1 },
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
  inputPaNdryshim: { backgroundColor: "#EEF3F6", borderColor: colors.line, justifyContent: "center" },
  inputPaNdryshimText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w500 },
  zgjedhesi: {
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 6,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  gjuha: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  gjuhaAktive: { backgroundColor: colors.ikonaBg },
  gjuhaText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w600 },
  gjuhaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  rrezik: {
    height: 56,
    borderRadius: 16,
    backgroundColor: "#B3261E",
    alignItems: "center",
    justifyContent: "center",
  },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.5 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  shenim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },

  // groups and rows
  listaNdezesish: { marginTop: 2 },
  grupiKrye: { flexDirection: "row", alignItems: "center", gap: 10 },
  grupiIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  aktive: {
    alignSelf: "flex-start",
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.okBg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  aktiveText: { color: colors.ok, fontSize: 12, fontFamily: font.w700 },
  lidhjaTekst: { flex: 1, minWidth: 0 },
  kerkesa: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: colors.kujdesBg },
  kerkesaTitulli: { color: colors.kujdes, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  kerkesaText: { color: colors.kujdes, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },

  // one row: icon on the left, the text, an arrow on the right when it opens something
  rreshti: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  rreshtiIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  rreshtiTitulli: { fontSize: 16, lineHeight: 22, fontFamily: font.w700 },

  // sign out: set apart, soft red, not a strong red button
  dil: {
    height: 56,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.errorLine,
    backgroundColor: colors.errorBg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dilText: { color: colors.error, fontSize: 16, fontFamily: font.w800 },
});
