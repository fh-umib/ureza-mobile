import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { AI_ETIKETA, keshillatJaneTeFreskta, useFototAI, useListaAI, useRaportiAI } from "@/lib/ai";
import type { Gjuha } from "@/lib/profili";

import { UrezaIcon } from "./UrezaIcon";

// The AI help on the screens, in a plain first version (the look is Tringa's next issue).
// Rules: everything the AI wrote carries the "AI" badge; the Miku's original stays visible;
// the photo advice never blocks sending; nothing shows while AI is switched off (samples only
// with EXPO_PUBLIC_AI_SHEMBUJ=1, see src/lib/ai.ts).

function Distinktivi({ teksti, shembull = false }: { teksti: string; shembull?: boolean }) {
  return (
    <View style={styles.distinktivet}>
      <View style={styles.distinktiv} accessibilityLabel={teksti}>
        <UrezaIcon name="star" size={14} color={colors.petrol} strokeWidth={2.4} />
        <Text style={styles.distinktivText}>{teksti}</Text>
      </View>
      {shembull ? (
        <View style={[styles.distinktiv, styles.shembull]} accessibilityLabel="Shembull, AI ende e fikur">
          <Text style={[styles.distinktivText, styles.shembullText]}>Shembull · AI ende e fikur</Text>
        </View>
      ) : null}
    </View>
  );
}

function Butoni({ teksti, duke, onPress }: { teksti: string; duke: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
      onPress={onPress}
      disabled={duke}
      accessibilityRole="button"
      accessibilityState={{ busy: duke }}
    >
      {duke ? <ActivityIndicator color={colors.petrol} /> : <Text style={styles.butoniText}>{teksti}</Text>}
    </Pressable>
  );
}

// 1 · Under the report: the summary and the translated comments, beside the Miku's originals.
export function RaportiMeAI({
  vizitaId,
  gjuha,
  pikat,
}: {
  vizitaId: string;
  gjuha: Gjuha;
  pikat: { id: string; emri: string; koment: string }[];
}) {
  const ai = useRaportiAI(vizitaId, gjuha, pikat);
  const e = AI_ETIKETA[gjuha];
  if (ai.gjendja === "mungon" || ai.gjendja === "duke_ngarkuar") return null;
  return (
    <View style={styles.karta} accessibilityLanguage={gjuha}>
      <Distinktivi teksti={e.perkthyer} shembull={ai.shembull} />
      {ai.vlera ? (
        <>
          <Text style={styles.titulli}>{e.permbledhja}</Text>
          <Text style={styles.tekst}>{ai.vlera.permbledhja}</Text>
          {ai.vlera.komentet.map((k) => {
            const pika = pikat.find((p) => p.id === k.id);
            if (!pika) return null;
            return (
              <View key={k.id} style={styles.koment}>
                <Text style={styles.etiketa}>{pika.emri}</Text>
                <Text style={styles.tekst}>{k.teksti}</Text>
                <Text style={styles.origjinali} accessibilityLanguage="sq">
                  {e.origjinali}: “{pika.koment}”
                </Text>
              </View>
            );
          })}
          {ai.vlera.shenimi ? <Text style={styles.tekst}>{ai.vlera.shenimi}</Text> : null}
          <Text style={styles.shenim}>{e.shenim}</Text>
        </>
      ) : (
        <Butoni teksti={e.butoni} duke={ai.duke} onPress={() => void ai.pyet()} />
      )}
      {ai.gabim ? <Text style={styles.gabim}>{ai.gabim}</Text> : null}
    </View>
  );
}

// 2 · For the Miku: what the client asks, as short things to do.
export function ListaEKerkesesAI({ vizitaId }: { vizitaId: string }) {
  const ai = useListaAI(vizitaId);
  if (ai.gjendja === "mungon" || ai.gjendja === "duke_ngarkuar") return null;
  return (
    <View style={styles.karta}>
      <Distinktivi teksti="Shkruar me AI nga kërkesa e klientit" shembull={ai.shembull} />
      {ai.vlera ? (
        <>
          <Text style={styles.titulli}>Çka të shikosh sipas klientit</Text>
          {ai.vlera.pikat.length === 0 ? (
            <Text style={styles.tekst}>Kërkesa nuk shton asgjë mbi listën e zakonshme.</Text>
          ) : (
            ai.vlera.pikat.map((p, i) => (
              <View key={i} style={styles.rresht}>
                <UrezaIcon name="check" size={18} color={colors.petrol} strokeWidth={2.4} />
                <Text style={styles.tekst}>{p}</Text>
              </View>
            ))
          )}
          {ai.vlera.jashte.length > 0 ? (
            <>
              <Text style={styles.etiketa}>Mos e bëj (jashtë shërbimit)</Text>
              {ai.vlera.jashte.map((p, i) => (
                <View key={i} style={styles.rresht}>
                  <UrezaIcon name="warning" size={18} color={colors.kujdes} strokeWidth={2.4} />
                  <Text style={styles.tekst}>{p}</Text>
                </View>
              ))}
            </>
          ) : null}
          <Text style={styles.shenim}>Kërkesa e klientit me fjalët e veta mbetet ajo që vlen.</Text>
        </>
      ) : (
        <Butoni teksti="Ktheje kërkesën në listë me AI" duke={ai.duke} onPress={() => void ai.pyet()} />
      )}
      {ai.gabim ? <Text style={styles.gabim}>{ai.gabim}</Text> : null}
    </View>
  );
}

// 3 · Before sending, on a property visit: advice on the photos. Never a block.
export function KontrolliIFotoveAI({ vizitaId, rruget }: { vizitaId: string; rruget: string[] }) {
  const ai = useFototAI(vizitaId, rruget, rruget.length > 0);
  if (ai.gjendja === "mungon" || ai.gjendja === "duke_ngarkuar") return null;
  const tefreskta = ai.vlera ? keshillatJaneTeFreskta(ai.vlera, rruget) : false;
  return (
    <View style={styles.karta}>
      <Distinktivi teksti="Këshillë nga AI, jo detyrim" shembull={ai.shembull} />
      {ai.vlera && tefreskta ? (
        <>
          <Text style={styles.tekst}>{ai.vlera.keshillat.permbledhja}</Text>
          {ai.vlera.keshillat.fotot.map((f) => (
            <View key={f.nr} style={styles.rresht}>
              <UrezaIcon
                name={f.gjendja === "mire" ? "check" : "warning"}
                size={18}
                color={f.gjendja === "mire" ? colors.ok : colors.kujdes}
                strokeWidth={2.4}
              />
              <Text style={styles.tekst}>
                Foto {f.nr}: {f.keshilla}
              </Text>
            </View>
          ))}
        </>
      ) : (
        <>
          <Text style={styles.tekst}>
            {ai.vlera ? "Ke bërë foto të reja që nga kontrolli i fundit." : "AI-ja i shikon fotot dhe të thotë nëse ndonjë është e errët ose e paqartë."}
          </Text>
          <Butoni teksti="Kontrollo fotot me AI" duke={ai.duke} onPress={() => void ai.pyet()} />
        </>
      )}
      {ai.gabim ? <Text style={styles.gabim}>{ai.gabim}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.line },
  distinktiv: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.ikonaBg,
  },
  distinktivText: { color: colors.petrol, fontSize: 13, fontFamily: font.w800 },
  distinktivet: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  shembull: { backgroundColor: colors.kujdesBg },
  shembullText: { color: colors.kujdes },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 23, fontFamily: font.w800 },
  tekst: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
  etiketa: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.3 },
  koment: { backgroundColor: "#F4F7F9", borderRadius: 12, padding: 10, gap: 4 },
  origjinali: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  rresht: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  shenim: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  butoni: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.petrol,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  butoniText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800, textAlign: "center" },
  shtypur: { opacity: 0.85 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
});
