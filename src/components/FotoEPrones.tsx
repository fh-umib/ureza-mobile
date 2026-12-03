import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { PronaIlustrim, type Ilustrim } from "./PronaIlustrim";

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

const styles = StyleSheet.create({
  foto: { width: "100%", height: "100%" },
});
