import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";
import type { Prona } from "@/lib/pronat";

import { PronaIlustrim, type Ilustrim } from "./PronaIlustrim";
import { UrezaIcon } from "./UrezaIcon";

// The picture of a property: a real photo (free licence, see assets/images/pronat/BURIMET.md)
// instead of a drawing, so the client recognises a house, not a sketch. A property always gets
// the same photo, picked from its id, so it does not change between screens or visits. Without an
// id (a general tile) the first photo of the kind is used. "ceti" (a care visit with no
// property) and a photo that fails to load fall back to the drawing.
// The owner's own photo (issue #7, step 2, supabase/fotoja.sql) comes first when there is one; if
// it fails to load (e.g. its signed link has expired), the stock photo is shown instead.

type LlojiIFotos = Exclude<Ilustrim, "ceti">;

const FOTOT: Record<LlojiIFotos, number[]> = {
  shtepi: [require("@/assets/images/pronat/shtepi-1.jpg"), require("@/assets/images/pronat/shtepi-2.jpg")],
  prindert: [require("@/assets/images/pronat/prindert-1.jpg"), require("@/assets/images/pronat/prindert-2.jpg")],
  toke: [require("@/assets/images/pronat/toke-1.jpg"), require("@/assets/images/pronat/toke-2.jpg")],
};

// A small, stable number from the id (the same id always gives the same photo).
function indeksi(id: string, sa: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % sa;
}

export function FotoEPrones({ lloji, pronaId, uri }: { lloji: Ilustrim; pronaId?: string; uri?: string | null }) {
  const [deshtoi, setDeshtoi] = useState(false);
  const [eSajaDeshtoi, setESajaDeshtoi] = useState<string | null>(null);
  if (uri && eSajaDeshtoi !== uri) {
    return (
      <Image
        source={{ uri }}
        style={styles.foto}
        contentFit="cover"
        transition={150}
        onError={() => setESajaDeshtoi(uri)}
        accessibilityIgnoresInvertColors
        accessible={false}
      />
    );
  }
  if (lloji === "ceti" || deshtoi) return <PronaIlustrim lloji={lloji} />;
  const lista = FOTOT[lloji];
  const foto = lista[pronaId ? indeksi(pronaId, lista.length) : 0];
  return (
    <Image
      source={foto}
      style={styles.foto}
      contentFit="cover"
      transition={150}
      onError={() => setDeshtoi(true)}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

// The house as a wide picture with a small label that says honestly whose photo it is: the
// owner's own, or a general one (so a Miku never takes a stock photo for the real house).
// `prona.foto` already comes filtered by the server (owner, the visit's Miku, the admin).
// The small label on a property photo, shared by the photo sheet and FotoEShtepise: green with a
// mark when it is the owner's own photo, dark when it is a general one.
export function EtiketaEFotos({ eVerteta, teksti, pershkrimi }: { eVerteta: boolean; teksti: string; pershkrimi: string }) {
  return (
    <View
      style={[styles.etiketa, eVerteta ? styles.etiketaEVerteta : styles.etiketaPergjithshme]}
      accessible
      accessibilityLabel={pershkrimi}
    >
      <UrezaIcon name={eVerteta ? "home" : "eye"} size={13} color={colors.white} strokeWidth={2.5} />
      <Text style={styles.etiketaTeksti}>{teksti}</Text>
    </View>
  );
}

export function FotoEShtepise({ prona, lartesia = 150 }: { prona?: Prona; lartesia?: number }) {
  if (!prona) return null;
  const eVerteta = !!prona.foto;
  return (
    <View style={[styles.banderola, { height: lartesia }]}>
      <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto} />
      <EtiketaEFotos
        eVerteta={eVerteta}
        teksti={eVerteta ? "Fotoja nga pronari" : "Foto e përgjithshme"}
        pershkrimi={eVerteta ? `Fotoja e ${prona.emri} nga pronari` : "Foto e përgjithshme, jo e kësaj shtëpie"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  foto: { width: "100%", height: "100%" },
  banderola: { borderRadius: rrezja.kartaVogel, overflow: "hidden", backgroundColor: colors.ikonaBg },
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
  etiketaEVerteta: { backgroundColor: "rgba(30,107,62,0.88)" },
  etiketaPergjithshme: { backgroundColor: "rgba(14,47,60,0.72)" },
  etiketaTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800 },
});
