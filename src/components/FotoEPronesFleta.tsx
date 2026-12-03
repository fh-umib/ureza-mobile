import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { zgjidhFotonEPrones } from "@/lib/kapja";
import type { Prona } from "@/lib/pronat";

import { FletaModale } from "./FletaModale";
import { FotoEPrones } from "./FotoEPrones";
import { UrezaIcon, type IconName } from "./UrezaIcon";
import { useToast } from "./ui/Toast";

// The owner's own photo of a property (issue #7, step 2): from the camera or the gallery, or
// removed. The photo is shown large; camera and gallery are two equal tiles; removing is a quiet
// action at the bottom (it only brings back the general photo). The photo is made smaller and saved again without the phone's
// data inside it (src/lib/kapja.ts) before it is uploaded (src/lib/dhenat.tsx).
export function FotoEPronesFleta({ prona, mbyll }: { prona: Prona | null; mbyll: () => void }) {
  const { vendosFotonEPrones } = useDhenat();
  const toast = useToast();
  const [duke, setDuke] = useState<"kamera" | "galeria" | "hiq" | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);

  function mbylle() {
    if (duke) return;
    setGabim(null);
    mbyll();
  }

  async function zgjidh(burimi: "kamera" | "galeria") {
    if (!prona || duke) return;
    setGabim(null);
    setDuke(burimi);
    const r = await zgjidhFotonEPrones(burimi);
    if (!r.ok) {
      setDuke(null);
      if (!r.anuluar) setGabim(r.mesazh);
      return;
    }
    const g = await vendosFotonEPrones(prona.id, r.vlera.uri);
    setDuke(null);
    if (g) {
      setGabim(g);
      return;
    }
    toast.sukses("Fotoja e pronës u ruajt.");
    mbyll();
  }

  async function hiq() {
    if (!prona || duke) return;
    setGabim(null);
    setDuke("hiq");
    const g = await vendosFotonEPrones(prona.id, null);
    setDuke(null);
    if (g) {
      setGabim(g);
      return;
    }
    toast.info("Fotoja u hoq. Tani shfaqet një foto e përgjithshme.");
    mbyll();
  }

  return (
    <FletaModale hapur={prona !== null} mbyll={mbylle} titulli="Foto e pronës">
      {prona ? (
        <>
          <View style={styles.pamja}>
            <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto} />
            {/* whose photo this is: the owner's own, or a general one until they add theirs */}
            <View
              style={[styles.etiketa, prona.foto ? styles.etiketaImja : styles.etiketaPergjithshme]}
              accessible
              accessibilityLabel={prona.foto ? "Fotoja jote e pronës" : "Foto e përgjithshme, jo e pronës sate"}
            >
              <UrezaIcon name={prona.foto ? "check" : "eye"} size={13} color={colors.white} strokeWidth={2.6} />
              <Text style={styles.etiketaTeksti}>{prona.foto ? "Fotoja jote" : "Foto e përgjithshme"}</Text>
            </View>
          </View>
          <Text style={styles.tekst}>
            Një foto e {prona.emri} të ndihmon ta njohësh pronën, dhe Mikun ta gjejë kur e pranon vizitën.
          </Text>

          <View style={styles.burimet}>
            <Pllaka
              ikona="camera"
              teksti="Bëj foto"
              nen="Me kamerën"
              kryesore
              duke={duke === "kamera"}
              joAktiv={duke !== null}
              onPress={() => void zgjidh("kamera")}
            />
            <Pllaka
              ikona="download"
              teksti="Zgjidh nga galeria"
              nen="Nga telefoni"
              duke={duke === "galeria"}
              joAktiv={duke !== null}
              onPress={() => void zgjidh("galeria")}
            />
          </View>

          <View style={styles.shenim}>
            <UrezaIcon name="shield" size={18} color={colors.petrol} strokeWidth={2.2} />
            <Text style={styles.shenimTekst}>
              Fotografo shtëpinë, jo njerëz, targa ose numrin e shtëpisë. Fotoja e sheh vetëm ti, Miku që e pranon vizitën,
              dhe admini kur ka kundërshtim. Vendndodhja brenda fotos hiqet para ngarkimit.
            </Text>
          </View>

          {gabim ? (
            <View style={styles.gabimKuti} accessibilityRole="alert">
              <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
              <Text style={styles.gabim}>{gabim}</Text>
            </View>
          ) : null}

          <View style={styles.fundi}>
            {prona.foto ? (
              <Pressable
                style={({ pressed }) => [styles.hiq, duke !== null && styles.joAktiv, pressed && styles.shtypur]}
                onPress={() => void hiq()}
                disabled={duke !== null}
                accessibilityRole="button"
                accessibilityLabel="Hiqe foton"
                accessibilityState={{ disabled: duke !== null, busy: duke === "hiq" }}
              >
                {duke === "hiq" ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <>
                    <UrezaIcon name="trash" size={17} color={colors.error} strokeWidth={2.2} />
                    <Text style={styles.hiqTeksti}>Hiqe foton</Text>
                  </>
                )}
              </Pressable>
            ) : (
              <View style={styles.flex} />
            )}
            <Pressable style={styles.anulo} onPress={mbylle} accessibilityRole="button" disabled={duke !== null}>
              <Text style={styles.anuloText}>Mbyll</Text>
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
  etiketa: {
    position: "absolute",
    left: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  etiketaImja: { backgroundColor: "rgba(30,107,62,0.88)" },
  etiketaPergjithshme: { backgroundColor: "rgba(14,47,60,0.72)" },
  etiketaTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800 },
  tekst: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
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
  shenimTekst: { flex: 1, color: colors.petrol, fontSize: 13, lineHeight: 19, fontFamily: font.w600 },
  gabimKuti: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  fundi: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  hiq: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4 },
  hiqTeksti: { color: colors.error, fontSize: 15, fontFamily: font.w700 },
  anulo: { minHeight: 44, minWidth: 64, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  anuloText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
});
