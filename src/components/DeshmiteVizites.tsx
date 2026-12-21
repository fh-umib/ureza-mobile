import { Image } from "expo-image";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { SkeletiIListes } from "./ui/Skeleti";
import { colors, font } from "@/constants/ureza";
import { useDeshmite } from "@/lib/deshmite";
import { useDhenat } from "@/lib/dhenat";
import { useProfili } from "@/lib/profili";
import { useTekstet } from "@/i18n";
import { kohezgjatjaNeTekst, oraNeTekst, type Vizita } from "@/lib/vizitat";

import { GpsKrahasimi } from "./GpsKrahasimi";
import { HartaEDeshmise } from "./HartaEDeshmise";
import { LojtariZanor } from "./LojtariZanor";
import { UrezaIcon } from "./UrezaIcon";

// The evidence of a visit as the client reads it (design: Detajet, tab "Dëshmi"): the GPS
// position, the photos taken during the visit and the voice note.
export function DeshmiteVizites({ vizita }: { vizita: Vizita }) {
  const d = useDeshmite(vizita.id);
  const { pronat } = useDhenat();
  const { profili } = useProfili();
  const prona = pronat.find((p) => p.id === vizita.pronaId);
  const eKlient = profili?.roli !== "miku" && profili?.roli !== "admin";
  const t = useTekstet();

  if (d.burimi === "duke_ngarkuar") return <SkeletiIListes rreshta={3} />;

  if (d.burimi === "pa_lidhje") {
    return (
      <View style={styles.karta}>
        <Text style={styles.titulli}>{t.deshmite.paLidhje}</Text>
        <Text style={styles.tekst}>{t.miku.paLidhjeTeksti}</Text>
        <Pressable style={styles.dytesor} onPress={() => void d.rifresko()} accessibilityRole="button">
          <Text style={styles.dytesorText}>{t.paLidhje.provo}</Text>
        </Pressable>
      </View>
    );
  }

  if (d.deshmite.length === 0) {
    return (
      <View style={styles.karta}>
        <Text style={styles.titulli}>{t.deshmite.titulli}</Text>
        <Text style={styles.tekst}>{d.burimi === "mungon" ? t.deshmite.pasSql : t.deshmite.pritje}</Text>
      </View>
    );
  }

  const gps = d.gps;

  return (
    <>
      {gps && gps.gjeresia !== null && gps.gjatesia !== null ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>{t.deshmite.vendndodhja}</Text>
          <View style={styles.rresht}>
            <UrezaIcon name="pin" size={20} color={colors.petrol} />
            <Text style={styles.vlera}>
              GPS ±{Math.round(gps.saktesia ?? 0)} m · {oraNeTekst(gps.koha)}
            </Text>
          </View>
          <GpsKrahasimi gps={gps} prona={prona} />
          {prona?.koordinatat ? (
            <HartaEDeshmise
              prona={prona.koordinatat}
              gps={{ lat: gps.gjeresia, lng: gps.gjatesia }}
              saktesia={gps.saktesia}
            />
          ) : null}
          {eKlient && prona && !prona.koordinatat ? (
            <Text style={styles.tekst}>{t.deshmite.paVendSakte}</Text>
          ) : null}
          <Text style={styles.tekst}>
            {gps.gjeresia.toFixed(5)}, {gps.gjatesia.toFixed(5)}
          </Text>
          <Pressable
            style={styles.dytesor}
            onPress={() => void Linking.openURL(`https://www.google.com/maps?q=${gps.gjeresia},${gps.gjatesia}`)}
            accessibilityRole="link"
          >
            <Text style={styles.dytesorText}>{t.deshmite.shikoNeHarte}</Text>
          </Pressable>
        </View>
      ) : null}

      {d.fotot.length > 0 ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>{t.deshmite.fotot}</Text>
          <View style={styles.rrjeta}>
            {d.fotot.map((foto) => (
              <View key={foto.id} style={styles.miniatura}>
                {foto.url ? (
                  <Image
                    source={{ uri: foto.url }}
                    style={styles.foto}
                    contentFit="cover"
                    accessibilityLabel={t.deshmite.fotoEtiketa(oraNeTekst(foto.koha))}
                  />
                ) : (
                  <View style={styles.foto} />
                )}
                <View style={styles.fotoOra}>
                  <UrezaIcon name="clock" size={12} color={colors.white} strokeWidth={2.6} />
                  <Text style={styles.fotoOraTeksti}>{oraNeTekst(foto.koha)}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.tekst}>{t.deshmite.vetemKamera}</Text>
        </View>
      ) : null}

      {d.zeri ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>{t.deshmite.zeri}</Text>
          <Text style={styles.tekst}>
            {t.deshmite.regjistruar(kohezgjatjaNeTekst(d.zeri.kohezgjatja ?? 0), oraNeTekst(d.zeri.koha))}
          </Text>
          {d.zeri.url ? <LojtariZanor key={d.zeri.id} url={d.zeri.url} kohezgjatja={d.zeri.kohezgjatja} /> : null}
        </View>
      ) : null}

      <View style={styles.karta}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{t.deshmite.seShpejti}</Text>
        </View>
        <Text style={styles.titulli}>{t.deshmite.permbledhja}</Text>
        <Text style={styles.tekst}>{t.deshmite.permbledhjaTeksti}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 10 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  tekst: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 10 },
  vlera: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
  dytesor: { minHeight: 44, alignItems: "flex-start", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  miniatura: { width: "48%", aspectRatio: 1, borderRadius: 14, overflow: "hidden", backgroundColor: "#E3EAF0" },
  foto: { width: "100%", height: "100%" },
  // the time of the photo as a band along its bottom edge, as in the report
  fotoOra: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "rgba(16,48,59,0.80)",
  },
  fotoOraTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800 },
  pill: { alignSelf: "flex-start", backgroundColor: "#FCEFD2", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { color: "#7A4A06", fontSize: 12, fontFamily: font.w700 },
});
