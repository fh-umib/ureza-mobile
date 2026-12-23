import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import { useDhenat } from "@/lib/dhenat";
import { zgjidhFotonEPrones } from "@/lib/kapja";
import type { Prona } from "@/lib/pronat";

import { FletaModale } from "./FletaModale";
import { EtiketaEFotos, FotoEPrones } from "./FotoEPrones";
import { HapCilesimet, lejaEMbyllur } from "./HapCilesimet";
import { UrezaIcon, type IconName } from "./UrezaIcon";
import { useToast } from "./ui/Toast";

// The owner's own photo of a property (issue #7, step 2): from the camera or the gallery, or
// removed. The photo is shown large; camera and gallery are two equal tiles; removing is a quiet
// action at the bottom (it only brings back the general photo). The photo is made smaller and saved again without the phone's
// data inside it (src/lib/kapja.ts) before it is uploaded (src/lib/dhenat.tsx).
export function FotoEPronesFleta({ prona, mbyll }: { prona: Prona | null; mbyll: () => void }) {
  const { vendosFotonEPrones } = useDhenat();
  const toast = useToast();
  const tekstet = useTekstet();
  const tx = tekstet.fotoFleta;
  const [duke, setDuke] = useState<"kamera" | "galeria" | "hiq" | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);
  const [teCilesimet, setTeCilesimet] = useState(false); // refused for good: only Settings can allow it

  function mbylle() {
    if (duke) return;
    setGabim(null);
    mbyll();
  }

  async function zgjidh(burimi: "kamera" | "galeria") {
    if (!prona || duke) return;
    setGabim(null);
    setTeCilesimet(false);
    setDuke(burimi);
    const r = await zgjidhFotonEPrones(burimi);
    if (!r.ok) {
      setDuke(null);
      if (!r.anuluar) {
        setGabim(gabimi(tekstet, r.mesazh));
        if (burimi === "kamera") setTeCilesimet(await lejaEMbyllur("kamera"));
      }
      return;
    }
    const g = await vendosFotonEPrones(prona.id, r.vlera.uri);
    setDuke(null);
    if (g) {
      setGabim(gabimi(tekstet, g));
      return;
    }
    toast.sukses(tx.uRuajt);
    mbyll();
  }

  async function hiq() {
    if (!prona || duke) return;
    setGabim(null);
    setDuke("hiq");
    const g = await vendosFotonEPrones(prona.id, null);
    setDuke(null);
    if (g) {
      setGabim(gabimi(tekstet, g));
      return;
    }
    toast.info(tx.uHoq);
    mbyll();
  }

  return (
    <FletaModale hapur={prona !== null} mbyll={mbylle} titulli={tx.titulli}>
      {prona ? (
        <>
          <View style={styles.pamja}>
            <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto} />
            {/* whose photo this is: the owner's own, or a general one until they add theirs */}
            <EtiketaEFotos
              eVerteta={!!prona.foto}
              teksti={prona.foto ? tx.jotja : tx.shembull}
              pershkrimi={prona.foto ? tx.jotjaPlote : tx.shembullPlote}
            />
          </View>
          <Text style={styles.tekst}>
            {tx.pse(prona.emri)}
          </Text>

          <View style={styles.burimet}>
            <Pllaka
              ikona="camera"
              teksti={tx.kamera}
              nen={tx.kameraNen}
              kryesore
              duke={duke === "kamera"}
              joAktiv={duke !== null}
              onPress={() => void zgjidh("kamera")}
            />
            <Pllaka
              ikona="download"
              teksti={tx.galeria}
              nen={tx.galeriaNen}
              duke={duke === "galeria"}
              joAktiv={duke !== null}
              onPress={() => void zgjidh("galeria")}
            />
          </View>

          <View style={styles.shenim}>
            <UrezaIcon name="shield" size={18} color={colors.petrol} strokeWidth={2.2} />
            <Text style={styles.shenimTekst}>
              {tx.rregulli}
            </Text>
          </View>

          {gabim ? (
            <View style={styles.gabimKuti} accessibilityRole="alert">
              <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
              <Text style={styles.gabim}>{gabim}</Text>
            </View>
          ) : null}
          {gabim && teCilesimet ? <HapCilesimet etiketa={tekstet.lejet.kameraEtiketa} /> : null}

          <View style={styles.fundi}>
            {prona.foto ? (
              <Pressable
                style={({ pressed }) => [styles.hiq, duke !== null && styles.joAktiv, pressed && styles.shtypur]}
                onPress={() => void hiq()}
                disabled={duke !== null}
                accessibilityRole="button"
                accessibilityLabel={tx.hiqe}
                accessibilityState={{ disabled: duke !== null, busy: duke === "hiq" }}
              >
                {duke === "hiq" ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <>
                    <UrezaIcon name="trash" size={17} color={colors.error} strokeWidth={2.2} />
                    <Text style={styles.hiqTeksti}>{tx.hiqe}</Text>
                  </>
                )}
              </Pressable>
            ) : (
              <View style={styles.flex} />
            )}
            <Pressable style={styles.anulo} onPress={mbylle} accessibilityRole="button" disabled={duke !== null}>
              <Text style={styles.anuloText}>{tx.mbyll}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </FletaModale>
  );
}

// A source of the photo as a tile: icon, word and a short hint. The camera is the filled one.
function Pllaka({
  ikona,
  teksti,
  nen,
  kryesore = false,
  duke,
  joAktiv,
  onPress,
}: {
  ikona: IconName;
  teksti: string;
  nen: string;
  kryesore?: boolean;
  duke: boolean;
  joAktiv: boolean;
  onPress: () => void;
}) {
  const fg = kryesore ? colors.white : colors.petrol;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.pllaka,
        kryesore && styles.pllakaKryesore,
        joAktiv && !duke && styles.joAktiv,
        pressed && styles.shtypur,
      ]}
      onPress={onPress}
      disabled={joAktiv}
      accessibilityRole="button"
      accessibilityLabel={teksti}
      accessibilityState={{ disabled: joAktiv, busy: duke }}
    >
      <View style={[styles.pllakaIkona, kryesore && styles.pllakaIkonaKryesore]}>
        {duke ? <ActivityIndicator color={fg} /> : <UrezaIcon name={ikona} size={24} color={fg} strokeWidth={2.2} />}
      </View>
      <Text style={[styles.pllakaTeksti, { color: fg }]} numberOfLines={2}>
        {teksti}
      </Text>
      <Text style={[styles.pllakaNen, kryesore && styles.pllakaNenKryesore]}>{nen}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pamja: { height: 220, borderRadius: rrezja.karta, overflow: "hidden", backgroundColor: colors.ikonaBg },
  tekst: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  burimet: { flexDirection: "row", gap: 10 },
  pllaka: {
    flex: 1,
    minHeight: 120,
    padding: 14,
    gap: 6,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  pllakaKryesore: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  pllakaIkona: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ikonaBg,
    marginBottom: 2,
  },
  pllakaIkonaKryesore: { backgroundColor: "rgba(255,255,255,0.16)" },
  pllakaTeksti: { fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  pllakaNen: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w600 },
  pllakaNenKryesore: { color: colors.onHeroText },
  joAktiv: { opacity: 0.5 },
  shtypur: { opacity: 0.85 },
  shenim: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.ikonaBg },
  shenimTekst: { flex: 1, color: colors.petrol, fontSize: 14, lineHeight: 19, fontFamily: font.w600 },
  gabimKuti: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  fundi: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  hiq: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4 },
  hiqTeksti: { color: colors.error, fontSize: 16, fontFamily: font.w700 },
  anulo: { minHeight: 44, minWidth: 64, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  anuloText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
});
