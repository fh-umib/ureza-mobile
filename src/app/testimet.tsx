import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useRevealOnFocus, EkraniMeHero } from "@/components/EkraniMeHero";
import { FletaModale } from "@/components/FletaModale";
import { Fusha } from "@/components/ProfiliIPunes";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font } from "@/constants/ureza";
import {
  BURIMET,
  GJENDJET,
  RENDI_I_GJENDJEVE,
  ROLET_E_TESTUESIT,
  kodiIRadhes,
  useTestimet,
  type BurimiIFeedbackut,
  type FeedbackIRi,
  type Feedbacku,
  type GjendjaEFeedbackut,
  type RoliITestuesit,
} from "@/lib/testimet";
import { dataEPlote, dataMeOre } from "@/lib/vizitat";

// "Feedback-u i testuesve" (Admin only, opened from Paneli): what the people who tested the
// prototype told us, kept as a record (supabase/testimet.sql, TESTIMET.md). Each tester is a code,
// U1, U2, …; the admin writes the feedback as it was sent, then follows it with a state and a note.

type Filtri = "te_gjitha" | GjendjaEFeedbackut;

const ngjyrat = {
  kujdes: { bg: colors.kujdesBg, tekst: colors.kujdes },
  petrol: { bg: colors.ikonaBg, tekst: colors.petrol },
  ok: { bg: colors.okBg, tekst: colors.ok },
} as const;

export default function Testimet() {
  const router = useRouter();
  const testimet = useTestimet();
  const [filtri, setFiltri] = useState<Filtri>("te_gjitha");
  const [forma, setForma] = useState(false);

  const numri = (g: GjendjaEFeedbackut) => testimet.lista.filter((f) => f.gjendja === g).length;
  const neListe = filtri === "te_gjitha" ? testimet.lista : testimet.lista.filter((f) => f.gjendja === filtri);
  const gati = testimet.burimi === "supabase";

  return (
    <EkraniMeHero
      kicker="ADMIN · TESTIMET"
      title="Feedback-u"
      subtitle="Çka na thanë testuesit, e ruajtur si gjurmë."
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      {testimet.burimi === "duke_ngarkuar" ? <SkeletiIKartes /> : null}

      {testimet.burimi === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          ikona="warning"
          titulli="Feedback-u nuk u ngarkua"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void testimet.rifresko() }}
        />
      ) : null}

      {testimet.burimi === "mungon" ? (
        <View style={styles.shenim}>
          <View style={styles.rreshtIkone}>
            <UrezaIcon name="warning" size={20} color={colors.petrol} />
            <Text style={styles.shenimText}>{testimet.mesazhi}</Text>
          </View>
          <Pressable style={styles.dytesor} onPress={() => void testimet.rifresko()} accessibilityRole="button">
            <Text style={styles.dytesorText}>Provo përsëri</Text>
          </Pressable>
        </View>
      ) : null}

      {gati ? (
        <>
          <Text style={styles.hyrje}>
            Çdo testues ka vetëm një kod (U1, U2, …), kurrë emrin. Teksti ruhet siç e dërgoi; ti e ndjek me gjendjen dhe
            shënimin e ekipit.
          </Text>
          <Pressable style={styles.primary} onPress={() => setForma(true)} accessibilityRole="button">
            <UrezaIcon name="plus" size={20} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.primaryText}>Shto feedback ({kodiIRadhes(testimet.lista)})</Text>
          </Pressable>

          <View style={styles.filtrat} accessibilityRole="tablist">
            {(
              [
                { vlera: "te_gjitha", emri: `Të gjitha ${testimet.lista.length}` },
                ...RENDI_I_GJENDJEVE.map((g) => ({ vlera: g, emri: `${GJENDJET[g].emri} ${numri(g)}` })),
              ] as { vlera: Filtri; emri: string }[]
            ).map((f) => {
              const aktiv = filtri === f.vlera;
              return (
                <Pressable
                  key={f.vlera}
                  style={[styles.filtri, aktiv && styles.filtriAktiv]}
                  onPress={() => setFiltri(f.vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                >
                  <Text style={[styles.filtriText, aktiv && styles.filtriTextAktiv]}>{f.emri}</Text>
                </Pressable>
              );
            })}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
              ikona="list"
              titulli={testimet.lista.length === 0 ? "Ende asnjë feedback" : "Asnjë në këtë gjendje"}
              teksti={
                testimet.lista.length === 0
                  ? "Kur një testues të dërgon përshtypjet, shkruaji këtu që të mbeten si gjurmë."
                  : "Zgjidh një filtër tjetër."
              }
            />
          ) : null}
          {neListe.map((f) => (
            <KartaEFeedbackut key={f.id} feedbacku={f} ndiq={testimet.ndiq} />
          ))}
        </>
      ) : null}

      <FletaModale hapur={forma} mbyll={() => setForma(false)} titulli={`Feedback i ri · ${kodiIRadhes(testimet.lista)}`}>
        <FormaEFeedbackut
          shto={async (f) => {
            const mesazh = await testimet.shto(f);
            if (!mesazh) setForma(false);
            return mesazh;
          }}
          anulo={() => setForma(false)}
        />
      </FletaModale>
    </EkraniMeHero>
  );
}

function KartaEFeedbackut({
  feedbacku: f,
  ndiq,
}: {
  feedbacku: Feedbacku;
  ndiq: (id: string, n: { gjendja: GjendjaEFeedbackut; shenimiEkipit: string | null }) => Promise<string | null>;
}) {
  const toast = useToast();
  const revealSoon = useRevealOnFocus();
  const [hapur, setHapur] = useState(false);
  const [redakton, setRedakton] = useState(false);
  const [shenimi, setShenimi] = useState(f.shenimiEkipit ?? "");
  const [fokus, setFokus] = useState(false);
  const [duke, setDuke] = useState<GjendjaEFeedbackut | "shenimi" | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);
  const gjendja = GJENDJET[f.gjendja];
  const ngjyra = ngjyrat[gjendja.ngjyra];
  const roli = ROLET_E_TESTUESIT.find((r) => r.vlera === f.roli)?.emri ?? f.roli;
  const burimi = BURIMET.find((b) => b.vlera === f.burimi)?.emri ?? f.burimi;
  const iGjate = f.teksti.length > 280 || f.teksti.split("\n").length > 6;

  async function ruaj(g: GjendjaEFeedbackut, shenimiIRi: string | null, cfare: GjendjaEFeedbackut | "shenimi") {
    if (duke) return;
    setDuke(cfare);
    setGabim(null);
    const mesazh = await ndiq(f.id, { gjendja: g, shenimiEkipit: shenimiIRi });
    setDuke(null);
    if (mesazh) return setGabim(mesazh);
    if (cfare === "shenimi") {
      setRedakton(false);
      toast.sukses("Shënimi u ruajt.");
    } else toast.sukses(`${f.kodi}: ${GJENDJET[g].emri.toLowerCase()}.`);
  }

  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <View style={styles.kodi}>
          <Text style={styles.kodiText}>{f.kodi}</Text>
        </View>
        <View style={styles.kryeTekst}>
          <Text style={styles.titulli}>
            {f.kodi} · {roli}
          </Text>
          <Text style={styles.nen}>
            {[f.pajisja, burimi, `testuar më ${dataEPlote(f.testuarMe)}`].filter(Boolean).join(" · ")}
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: ngjyra.bg }]}>
          <UrezaIcon name={gjendja.ikona} size={15} color={ngjyra.tekst} strokeWidth={2.4} />
          <Text style={[styles.chipText, { color: ngjyra.tekst }]}>{gjendja.emri}</Text>
        </View>
      </View>

      <Text style={styles.teksti} numberOfLines={hapur || !iGjate ? undefined : 6} selectable>
        {f.teksti}
      </Text>
      {iGjate ? (
        <Pressable style={styles.lidhja} onPress={() => setHapur((h) => !h)} accessibilityRole="button">
          <Text style={styles.dytesorText}>{hapur ? "Më pak" : "Lexoje të plotë"}</Text>
        </Pressable>
      ) : null}

      {redakton ? (
        <View style={styles.shenimiKuti}>
          <Text style={styles.etiketa}>Shënimi i ekipit</Text>
          <TextInput
            style={[styles.input, fokus && styles.inputFokus]}
            value={shenimi}
            onChangeText={setShenimi}
            onFocus={() => {
              setFokus(true);
              revealSoon();
            }}
            onBlur={() => setFokus(false)}
            placeholder="Çka pamë vetë, çka do ta ndryshojmë, kur u rregullua."
            placeholderTextColor="#8FA3AC"
            multiline
            maxLength={2000}
            textAlignVertical="top"
            accessibilityLabel="Shënimi i ekipit"
          />
          <View style={styles.rreshtButonash}>
            <Pressable
              style={[styles.dytesorKuti, styles.flex1]}
              onPress={() => {
                setShenimi(f.shenimiEkipit ?? "");
                setRedakton(false);
              }}
              disabled={duke !== null}
              accessibilityRole="button"
            >
              <Text style={styles.dytesorText}>Anulo</Text>
            </Pressable>
            <Pressable
              style={[styles.ruaj, styles.flex1, duke !== null && styles.disabled]}
              onPress={() => void ruaj(f.gjendja, shenimi.trim() || null, "shenimi")}
              disabled={duke !== null}
              accessibilityRole="button"
            >
              {duke === "shenimi" ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>Ruaj</Text>}
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          style={styles.shenimiKuti}
          onPress={() => setRedakton(true)}
          accessibilityRole="button"
          accessibilityLabel={f.shenimiEkipit ? "Ndrysho shënimin e ekipit" : "Shto shënimin e ekipit"}
        >
          <View style={styles.rreshtIkone}>
            <UrezaIcon name="doc" size={16} color={colors.petrol} strokeWidth={2.2} />
            <Text style={styles.etiketa}>Shënimi i ekipit</Text>
          </View>
          <Text style={f.shenimiEkipit ? styles.shenimiText : styles.nen}>
            {f.shenimiEkipit ?? "Shto çka pamë vetë ose çka do ta ndryshojmë."}
          </Text>
        </Pressable>
      )}

      <View style={styles.gjendjet} accessibilityRole="radiogroup" accessibilityLabel="Gjendja">
        {RENDI_I_GJENDJEVE.map((g) => {
          const aktiv = f.gjendja === g;
          const n = ngjyrat[GJENDJET[g].ngjyra];
          return (
            <Pressable
              key={g}
              style={[styles.gjendja, aktiv && { backgroundColor: n.bg, borderColor: n.tekst }]}
              onPress={() => (aktiv ? undefined : void ruaj(g, f.shenimiEkipit, g))}
              disabled={duke !== null}
              accessibilityRole="radio"
              accessibilityState={{ checked: aktiv, disabled: duke !== null }}
            >
              {duke === g ? (
                <ActivityIndicator color={n.tekst} />
              ) : (
                <Text style={[styles.gjendjaText, aktiv && { color: n.tekst, fontFamily: font.w800 }]}>
                  {GJENDJET[g].emri}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Text style={styles.koha}>
        Shkruar më {dataMeOre(f.krijuarAt)}
        {f.perditesuarAt ? ` · ndryshuar më ${dataMeOre(f.perditesuarAt)}` : ""}
      </Text>
    </View>
  );
}

function FormaEFeedbackut({ shto, anulo }: { shto: (f: FeedbackIRi) => Promise<string | null>; anulo: () => void }) {
  const toast = useToast();
  const [roli, setRoli] = useState<RoliITestuesit>("klient");
  const [burimi, setBurimi] = useState<BurimiIFeedbackut>("email");
  const [pajisja, setPajisja] = useState("");
  const [teksti, setTeksti] = useState("");
  const [shenimi, setShenimi] = useState("");
  const [fokus, setFokus] = useState<"teksti" | "shenimi" | null>(null);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  async function ruaj() {
    if (duke) return;
    const t = teksti.trim();
    const p = pajisja.trim();
    if (t.length < 10) return setGabim("Ngjite feedback-un e testuesit (të paktën 10 shkronja).");
    if (p && p.length < 2) return setGabim("Pajisja ka të paktën 2 shkronja, ose lëre bosh.");
    setDuke(true);
    setGabim(null);
    const mesazh = await shto({ roli, burimi, pajisja: p || null, teksti: t, shenimiEkipit: shenimi.trim() || null });
    setDuke(false);
    if (mesazh) setGabim(mesazh);
    else toast.sukses("Feedback-u u ruajt.");
  }

  return (
    <>
      <Text style={styles.nen}>
        Mos shkruaj emrin e testuesit: kodi mjafton. Hiqe emrin edhe nga teksti, nëse ka.
      </Text>
      <Zgjedhja etiketa="Roli në test" opsionet={ROLET_E_TESTUESIT} vlera={roli} ndrysho={setRoli} />
      <Zgjedhja etiketa="Si erdhi" opsionet={BURIMET} vlera={burimi} ndrysho={setBurimi} />
      <Fusha
        etiketa="Pajisja (opsionale)"
        vlera={pajisja}
        onNdrysho={setPajisja}
        placeholder="p.sh. iPhone 13"
        maks={60}
        onFocus={() => undefined}
      />
      <Text style={styles.etiketa}>Feedback-u, siç e dërgoi</Text>
      <TextInput
        style={[styles.input, styles.inputIGjate, fokus === "teksti" && styles.inputFokus]}
        value={teksti}
        onChangeText={setTeksti}
        onFocus={() => setFokus("teksti")}
        onBlur={() => setFokus(null)}
        placeholder="Ngjite emailin ose shkruaj çka tha."
        placeholderTextColor="#8FA3AC"
        multiline
        maxLength={8000}
        textAlignVertical="top"
        accessibilityLabel="Feedback-u i testuesit"
      />
      <Text style={styles.etiketa}>Shënimi i ekipit (opsional)</Text>
      <TextInput
        style={[styles.input, fokus === "shenimi" && styles.inputFokus]}
        value={shenimi}
        onChangeText={setShenimi}
        onFocus={() => setFokus("shenimi")}
        onBlur={() => setFokus(null)}
        placeholder="Çka pamë vetë gjatë testit."
        placeholderTextColor="#8FA3AC"
        multiline
        maxLength={2000}
        textAlignVertical="top"
        accessibilityLabel="Shënimi i ekipit"
      />
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Pressable
        style={[styles.primary, duke && styles.disabled]}
        onPress={() => void ruaj()}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>Ruaje</Text>}
      </Pressable>
      <Pressable style={styles.dytesor} onPress={anulo} disabled={duke} accessibilityRole="button">
        <Text style={styles.dytesorText}>Anulo</Text>
      </Pressable>
    </>
  );
}

function Zgjedhja<T extends string>({
  etiketa,
  opsionet,
  vlera,
  ndrysho,
}: {
  etiketa: string;
  opsionet: { vlera: T; emri: string }[];
  vlera: T;
  ndrysho: (v: T) => void;
}) {
  return (
    <View style={styles.zgjedhja}>
      <Text style={styles.etiketa}>{etiketa}</Text>
      <View style={styles.filtrat} accessibilityRole="radiogroup" accessibilityLabel={etiketa}>
        {opsionet.map((o) => {
          const aktiv = o.vlera === vlera;
          return (
            <Pressable
              key={o.vlera}
              style={[styles.filtri, aktiv && styles.filtriAktiv]}
              onPress={() => ndrysho(o.vlera)}
              accessibilityRole="radio"
              accessibilityState={{ checked: aktiv }}
            >
              <Text style={[styles.filtriText, aktiv && styles.filtriTextAktiv]}>{o.emri}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hyrje: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  shenim: { gap: 4, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  rreshtIkone: { flexDirection: "row", alignItems: "center", gap: 8 },

  primary: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorKuti: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },

  filtrat: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: "#E3EAF0" },
  filtri: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  filtriAktiv: { backgroundColor: colors.white },
  filtriText: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w700, textAlign: "center" },
  filtriTextAktiv: { color: colors.petrol, fontFamily: font.w800 },

  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 10, borderWidth: 1, borderColor: "#E3EAF0" },
  krye: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  kodi: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.hero,
    alignItems: "center",
    justifyContent: "center",
  },
  kodiText: { color: colors.letra, fontSize: 16, fontFamily: font.w800 },
  kryeTekst: { flex: 1, gap: 2 },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  chip: { height: 30, paddingHorizontal: 10, borderRadius: 15, flexDirection: "row", alignItems: "center", gap: 5 },
  chipText: { fontSize: 13, fontFamily: font.w700 },

  teksti: { color: colors.ink, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
  lidhja: { minHeight: 40, justifyContent: "center", alignSelf: "flex-start" },

  shenimiKuti: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: colors.background },
  etiketa: { color: colors.ink, fontSize: 15, lineHeight: 20, fontFamily: font.w700 },
  shenimiText: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  input: {
    minHeight: 96,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    lineHeight: 23,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputIGjate: { minHeight: 180 },
  inputFokus: { borderColor: colors.petrol },
  rreshtButonash: { flexDirection: "row", gap: 8 },
  flex1: { flex: 1 },
  ruaj: { minHeight: 48, borderRadius: 14, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },

  gjendjet: { flexDirection: "row", gap: 6 },
  gjendja: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  gjendjaText: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },

  zgjedhja: { gap: 6 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  koha: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w500 },
});
