import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { zgjidhFotonEPrones } from "@/lib/kapja";
import type { Prona } from "@/lib/pronat";

import { FletaModale } from "./FletaModale";
import { FotoEPrones } from "./FotoEPrones";
import { UrezaIcon, type IconName } from "./UrezaIcon";
import { useToast } from "./ui/Toast";

// The owner's own photo of a property (issue #7, step 2): from the camera or the gallery, or
// removed. A plain first look; the photo is made smaller and saved again without the phone's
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
          </View>
          <Text style={styles.tekst}>
            Një foto e {prona.emri} të ndihmon ta njohësh pronën, dhe Mikun ta gjejë kur e pranon vizitën.
          </Text>

          <Butoni ikona="camera" teksti="Bëj foto" duke={duke === "kamera"} joAktiv={duke !== null} onPress={() => void zgjidh("kamera")} />
          <Butoni
            ikona="download"
            teksti="Zgjidh nga galeria"
            duke={duke === "galeria"}
            joAktiv={duke !== null}
            onPress={() => void zgjidh("galeria")}
          />
          {prona.foto ? (
            <Butoni ikona="trash" teksti="Hiqe foton" duke={duke === "hiq"} joAktiv={duke !== null} dytesor onPress={() => void hiq()} />
          ) : null}

          <View style={styles.shenim}>
            <UrezaIcon name="shield" size={18} color={colors.petrol} strokeWidth={2.2} />
            <Text style={styles.shenimTekst}>
              Fotografo shtëpinë, jo njerëz, targa ose numrin e shtëpisë. Fotoja e sheh vetëm ti, Miku që e pranon vizitën,
              dhe admini kur ka kundërshtim. Vendndodhja brenda fotos hiqet para ngarkimit.
            </Text>
          </View>

          {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
          <Pressable style={styles.anulo} onPress={mbylle} accessibilityRole="button" disabled={duke !== null}>
            <Text style={styles.anuloText}>Mbyll</Text>
          </Pressable>
        </>
      ) : null}
    </FletaModale>
  );
}

function Butoni({
  ikona,
  teksti,
  duke,
  joAktiv,
  dytesor = false,
  onPress,
}: {
  ikona: IconName;
  teksti: string;
  duke: boolean;
  joAktiv: boolean;
  dytesor?: boolean;
  onPress: () => void;
}) {
  const ngjyra = dytesor ? colors.error : colors.white;
  return (
    <Pressable
      style={({ pressed }) => [styles.butoni, dytesor && styles.butoniDytesor, joAktiv && !duke && styles.joAktiv, pressed && styles.shtypur]}
      onPress={onPress}
      disabled={joAktiv}
      accessibilityRole="button"
      accessibilityState={{ disabled: joAktiv, busy: duke }}
    >
      {duke ? (
        <ActivityIndicator color={ngjyra} />
      ) : (
        <>
          <UrezaIcon name={ikona} size={20} color={ngjyra} strokeWidth={2.3} />
          <Text style={[styles.butoniTekst, dytesor && { color: colors.error }]}>{teksti}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pamja: { height: 160, borderRadius: 16, overflow: "hidden", backgroundColor: colors.ikonaBg },
  tekst: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
  butoni: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  butoniDytesor: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.error },
  butoniTekst: { color: colors.white, fontSize: 17, fontFamily: font.w700 },
  joAktiv: { opacity: 0.5 },
  shtypur: { opacity: 0.85 },
  shenim: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.ikonaBg },
  shenimTekst: { flex: 1, color: colors.petrol, fontSize: 13, lineHeight: 19, fontFamily: font.w600 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  anulo: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  anuloText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
});
