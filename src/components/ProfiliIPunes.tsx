import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useToast } from "./ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import { LLOJET_E_MIKUT, useProfiliIPunes, type LlojiIMikut, type ProfiliIPunes } from "@/lib/kontrata";

import { useRevealOnFocus } from "./EkraniMeHero";
import { UrezaIcon, type IconName } from "./UrezaIcon";

// "Si punon si Miku" on Profili: a company registered in Kosovo, an individual, a student or a
// craftsman. A company also gives its name and business number (ARBK); a craftsman their trade.
// It goes into every contract the Miku accepts, and a Miku cannot accept a visit without it.
// `puna` comes from the screen, so the header of Profili and this form share one copy of the data.
export function KartaEProfilitTePunes({ puna }: { puna: ReturnType<typeof useProfiliIPunes> }) {
  const { profili, gati, ruaj } = puna;
  const tx = useTekstet().punaProfili;
  if (!gati) {
    return (
      <View style={styles.karta}>
        <TitulliIKartes />
        <Text style={styles.ndihme}>
          {tx.paSql}
        </Text>
      </View>
    );
  }
  // the form starts from what is saved; `key` resets it when the saved profile changes
  return <Forma key={JSON.stringify(profili)} ruajtur={profili} ruaj={ruaj} />;
}

function Forma({
  ruajtur,
  ruaj,
}: {
  ruajtur: ProfiliIPunes | null;
  ruaj: (p: ProfiliIPunes) => Promise<string | null>;
}) {
  const revealSoon = useRevealOnFocus();
  const [lloji, setLloji] = useState<LlojiIMikut | null>(ruajtur?.lloji ?? null);
  const [biznesi, setBiznesi] = useState(ruajtur?.biznesi ?? "");
  const [nrb, setNrb] = useState(ruajtur?.nrb ?? "");
  const [duke, setDuke] = useState(false);
  const [mesazh, setMesazh] = useState<{ gabim: boolean; tekst: string } | null>(null);
  // a saved profile is shown as a short summary; the form opens only to change it
  const [ndrysho, setNdrysho] = useState(ruajtur === null);
  const toast = useToast();
  const tekstet = useTekstet();
  const tx = tekstet.punaProfili;

  async function ruajeProfilin() {
    if (duke) return;
    if (!lloji) {
      setMesazh({ gabim: true, tekst: tx.zgjidh });
      return;
    }
    const emriBiznesit = biznesi.trim();
    const numri = nrb.replace(/\s+/g, "");
    if (lloji === "kompani" && (emriBiznesit.length < 2 || !/^[0-9]{6,12}$/.test(numri))) {
      setMesazh({ gabim: true, tekst: tx.gabimKompani });
      return;
    }
    if (lloji === "mjeshter" && numri && !/^[0-9]{6,12}$/.test(numri)) {
      setMesazh({ gabim: true, tekst: tx.gabimNumri });
      return;
    }
    setDuke(true);
    setMesazh(null);
    const gabim = await ruaj({
      lloji,
      biznesi: lloji === "kompani" || lloji === "mjeshter" ? emriBiznesit || null : null,
      nrb: lloji === "kompani" || (lloji === "mjeshter" && numri) ? numri : null,
    });
    setDuke(false);
    setMesazh(gabim ? { gabim: true, tekst: gabimi(tekstet, gabim) } : null);
    if (!gabim) toast.sukses(tx.uRuajt);
  }

  if (ruajtur && !ndrysho) {
    const ll = LLOJET_E_MIKUT.find((l) => l.vlera === ruajtur.lloji);
    const rreshtat: { ikona: IconName; etiketa: string; vlera: string }[] = [
      { ikona: ll?.ikona ?? "doc", etiketa: tx.lloji, vlera: ll ? tx.llojet[ll.vlera].emri : "–" },
      ...(ruajtur.biznesi
        ? [{ ikona: "houses" as const, etiketa: ruajtur.lloji === "mjeshter" ? tx.zanati : tx.biznesi, vlera: ruajtur.biznesi }]
        : []),
      ...(ruajtur.nrb ? [{ ikona: "doc" as const, etiketa: tx.numri, vlera: ruajtur.nrb }] : []),
    ];
    return (
      <View style={styles.karta}>
        <TitulliIKartes ruajtur />
        <View style={styles.permbledhja}>
          {rreshtat.map((r, i) => (
            <View
              key={r.etiketa}
              style={[styles.permbledhjaRresht, i > 0 && styles.permbledhjaNdarje]}
              accessible
              accessibilityLabel={`${r.etiketa}: ${r.vlera}`}
            >
              <View style={styles.permbledhjaIkona}>
                <UrezaIcon name={r.ikona} size={18} color={colors.petrol} strokeWidth={2.2} />
              </View>
              <Text style={styles.permbledhjaEtiketa}>{r.etiketa}</Text>
              <Text style={styles.permbledhjaVlera} numberOfLines={1}>
                {r.vlera}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.ndihme}>{tx.delNeKontrate}</Text>
        <Pressable
          style={({ pressed }) => [styles.ndryshoButon, pressed && styles.disabled]}
          onPress={() => setNdrysho(true)}
          accessibilityRole="button"
          accessibilityLabel={tx.ndryshoEtiketa}
        >
          <Text style={styles.ndryshoTeksti}>{tx.ndrysho}</Text>
          <UrezaIcon name="arrow" size={18} color={colors.petrol} strokeWidth={2.4} />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.karta}>
      <TitulliIKartes />
      <Text style={styles.ndihme}>{tx.ndihme}</Text>

      <View style={styles.rrjeta}>
        {LLOJET_E_MIKUT.map((l) => {
          const zgjedhur = l.vlera === lloji;
          return (
            <Pressable
              key={l.vlera}
              onPress={() => {
                setLloji(l.vlera);
                setMesazh(null);
              }}
              style={[styles.lloji, zgjedhur && styles.llojiZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={`${tx.llojet[l.vlera].emri}: ${tx.llojet[l.vlera].pershkrimi}`}
            >
              <View style={[styles.llojiIkona, zgjedhur && styles.llojiIkonaZgjedhur]}>
                <UrezaIcon name={l.ikona} size={20} color={zgjedhur ? colors.white : colors.petrol} strokeWidth={2.2} />
              </View>
              <Text style={styles.llojiEmri}>{tx.llojet[l.vlera].emri}</Text>
              <Text style={styles.llojiPershkrimi}>{tx.llojet[l.vlera].pershkrimi}</Text>
            </Pressable>
          );
        })}
      </View>

      {lloji === "kompani" ? (
        <>
          <Fusha
            etiketa={tx.emriBiznesit}
            vlera={biznesi}
            onNdrysho={setBiznesi}
            placeholder={tx.emriBiznesitShembull}
            onFocus={revealSoon}
          />
          <Fusha
            etiketa={tx.numriArbk}
            vlera={nrb}
            onNdrysho={setNrb}
            placeholder={tx.numriShembull}
            numerike
            onFocus={revealSoon}
          />
        </>
      ) : null}
      {lloji === "mjeshter" ? (
        <>
          <Fusha
            etiketa={tx.zanatiOpsional}
            vlera={biznesi}
            onNdrysho={setBiznesi}
            placeholder={tx.zanatiShembull}
            onFocus={revealSoon}
          />
          <Fusha
            etiketa={tx.numriIndividual}
            vlera={nrb}
            onNdrysho={setNrb}
            placeholder={tx.numriIndividualShembull}
            numerike
            onFocus={revealSoon}
          />
        </>
      ) : null}

      {mesazh ? <Text style={[styles.mesazh, mesazh.gabim && styles.gabim]}>{mesazh.tekst}</Text> : null}

      {ruajtur ? (
        <Pressable style={styles.anulo} onPress={() => setNdrysho(false)} accessibilityRole="button">
          <Text style={styles.ndryshoTeksti}>{tx.anulo}</Text>
        </Pressable>
      ) : null}

      <Pressable
        style={[styles.ruaj, duke && styles.disabled]}
        onPress={ruajeProfilin}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.ruajTeksti}>{tx.ruaj}</Text>
            <UrezaIcon name="check" size={20} color={colors.white} strokeWidth={2.4} />
          </>
        )}
      </Pressable>
    </View>
  );
}

function TitulliIKartes({ ruajtur = false }: { ruajtur?: boolean }) {
  const tx = useTekstet().punaProfili;
  return (
    <View style={styles.krye}>
      <View style={styles.kryeIkona}>
        <UrezaIcon name="doc" size={20} color={colors.petrol} strokeWidth={2.2} />
      </View>
      <Text style={[styles.titulli, styles.flex]} accessibilityRole="header">
        {tx.titulli}
      </Text>
      {ruajtur ? (
        <View style={styles.ruajturChip}>
          <UrezaIcon name="check" size={13} color={colors.ok} strokeWidth={2.6} />
          <Text style={styles.ruajturTeksti}>{tx.ruajtur}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Fusha({
  etiketa,
  vlera,
  onNdrysho,
  placeholder,
  numerike,
  maks,
  onFocus,
}: {
  etiketa: string;
  vlera: string;
  onNdrysho: (t: string) => void;
  placeholder: string;
  numerike?: boolean;
  maks?: number;
  onFocus: () => void;
}) {
  const [fokus, setFokus] = useState(false);
  return (
    <View style={styles.fusha}>
      <Text style={styles.label}>{etiketa}</Text>
      <TextInput
        style={[styles.input, fokus && styles.inputFokus]}
        value={vlera}
        onChangeText={onNdrysho}
        onFocus={() => {
          setFokus(true);
          onFocus();
        }}
        onBlur={() => setFokus(false)}
        placeholder={placeholder}
        placeholderTextColor="#8FA3AC"
        keyboardType={numerike ? "number-pad" : "default"}
        maxLength={maks ?? (numerike ? 12 : 80)}
        accessibilityLabel={etiketa}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 20, gap: 12, ...hija.karta },
  flex: { flex: 1, minWidth: 0 },
  ruajturChip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingVertical: 2, paddingHorizontal: 9, borderRadius: 13, backgroundColor: colors.okBg },
  ruajturTeksti: { color: colors.ok, fontSize: 12, fontFamily: font.w800 },
  permbledhja: { borderRadius: rrezja.kartaVogel, backgroundColor: colors.background, paddingHorizontal: 12 },
  permbledhjaRresht: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10 },
  permbledhjaNdarje: { borderTopWidth: 1, borderTopColor: colors.white },
  permbledhjaIkona: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  permbledhjaEtiketa: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  permbledhjaVlera: { flex: 1, textAlign: "right", color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  ndryshoButon: {
    minHeight: 48,
    borderRadius: rrezja.butoni,
    borderWidth: 1.5,
    borderColor: colors.line,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ndryshoTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  anulo: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  lloji: {
    width: "47%",
    flexGrow: 1,
    padding: 12,
    gap: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  llojiZgjedhur: { borderColor: colors.petrol, backgroundColor: colors.zgjedhurBg },
  llojiIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  llojiIkonaZgjedhur: { backgroundColor: colors.petrol },
  llojiEmri: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  llojiPershkrimi: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w500 },
  fusha: { gap: 6 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700 },
  input: {
    height: 52,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  mesazh: { color: colors.ok, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  gabim: { color: colors.error },
  ruaj: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ruajTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  disabled: { opacity: 0.6 },
});
