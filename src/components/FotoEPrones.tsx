import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";
import { useTekstet } from "@/i18n";
import type { Prona } from "@/lib/pronat";
import type { IdESherbimit } from "@/lib/sherbimet";

import { PronaIlustrim, type Ilustrim } from "./PronaIlustrim";
import { UrezaIcon } from "./UrezaIcon";

// The picture of a property or a service. Real photos come only from the people of the visit: the
// screens pass the owner's own photo (issue #7, step 2, supabase/fotoja.sql) or, for the client,
// the latest photo of a visit as `uri`. Without one (or if its signed link has expired) a drawing
// in the style of the welcome screen is shown as an example,
// never a stock photo, so nobody takes a general picture for the real house (decided by Flutura on
// 11 Dec 2026, #29). The drawings come from marka/ilustrimet/vizato.py and the welcome house.
// A service card passes `sherbimi`, so the winter, storm and package cards get their own scene.
// "ceti" (a care visit with no property) and a drawing that fails to load fall back to the icon.

type LlojiIFotos = Exclude<Ilustrim, "ceti">;

const ILUSTRIMET: Record<LlojiIFotos, number> = {
  shtepi: require("@/assets/images/ilustrimi-shtepia.jpg"),
  prindert: require("@/assets/images/ilustrimi-prindert.jpg"),
  toke: require("@/assets/images/ilustrimi-toka.jpg"),
};

const ILUSTRIMET_E_SHERBIMEVE: Record<IdESherbimit, number> = {
  shtepia: require("@/assets/images/ilustrimi-shtepia.jpg"),
  toka: require("@/assets/images/ilustrimi-toka.jpg"),
  prindert: require("@/assets/images/ilustrimi-prindert.jpg"),
  dimri: require("@/assets/images/ilustrimi-dimri.jpg"),
  stuhia: require("@/assets/images/ilustrimi-stuhia.jpg"),
  paketa: require("@/assets/images/ilustrimi-paketa.jpg"),
};

// `pronaId` is still accepted from the screens; with one drawing per kind it no longer picks one.
export function FotoEPrones({
  lloji,
  uri,
  sherbimi,
}: {
  lloji: Ilustrim;
  pronaId?: string;
  uri?: string | null;
  sherbimi?: IdESherbimit;
}) {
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
  if (deshtoi || (lloji === "ceti" && !sherbimi)) return <PronaIlustrim lloji={lloji} />;
  const foto = sherbimi ? ILUSTRIMET_E_SHERBIMEVE[sherbimi] : ILUSTRIMET[lloji as LlojiIFotos];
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

// The house as a wide picture with a small label that says honestly what it is: the owner's own
// photo, the latest photo from a visit (client only), or a drawing marked "Shembull" (so nobody
// takes it for the real house).
// `prona.foto` already comes filtered by the server (owner, the visit's Miku, the admin).
// The small label on a property photo, shared by the photo sheet and FotoEShtepise: green with a
// mark when it is a real photo, dark when it is a drawing.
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
  const t = useTekstet().etiketaEFotos;
  if (!prona) return null;
  const ePronarit = !!prona.foto;
  const eVizites = !ePronarit && !!prona.fotoEVizites;
  return (
    <View style={[styles.banderola, { height: lartesia }]}>
      <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto ?? prona.fotoEVizites} />
      <EtiketaEFotos
        eVerteta={ePronarit || eVizites}
        teksti={ePronarit ? t.ngaPronari : eVizites ? t.ngaVizita : t.shembull}
        pershkrimi={
          ePronarit
            ? t.ngaPronariPlote(prona.emri)
            : eVizites
              ? t.ngaVizitaPlote(prona.emri)
              : t.shembullPlote
        }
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
