import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";
import { AI_ETIKETA, keshillatJaneTeFreskta, useFototAI, useListaAI, type useRaportiAI } from "@/lib/ai";
import type { Gjuha } from "@/lib/profili";

import { UrezaIcon } from "./UrezaIcon";
import { Skeleti } from "./ui/Skeleti";

// The AI help on the screens (issue #11). Rules: everything the AI wrote carries the "AI" badge;
// the Miku's (or the client's) original stays visible; the photo advice never blocks sending;
// the AI is asked only from a button, since every call costs; nothing shows while AI is switched
// off (samples only with EXPO_PUBLIC_AI_SHEMBUJ=1, see src/lib/ai.ts).
//
// Two badges that must never look alike:
//   AI        petrol, a sparkle: text written by the AI (stays on demo day)
//   Shembull  amber, dashed border: a fixed sample while the AI is off (goes away by itself)

const NGJYRA_AI = { fg: colors.petrol, bg: colors.ikonaBg };

export function DistinktiviAI({ teksti = "AI", shembull = false }: { teksti?: string; shembull?: boolean }) {
  return (
    <View style={styles.distinktivet}>
      <View style={styles.distinktiv} accessible accessibilityLabel={`${teksti}, shkruar nga AI`}>
        <UrezaIcon name="sparkle" size={13} color={NGJYRA_AI.fg} strokeWidth={2.4} />
        <Text style={styles.distinktivText}>{teksti}</Text>
      </View>
      {shembull ? (
        <View style={[styles.distinktiv, styles.shembull]} accessible accessibilityLabel="Shembull, AI ende e fikur">
          <UrezaIcon name="eye" size={13} color={colors.kujdes} strokeWidth={2.4} />
          <Text style={[styles.distinktivText, styles.shembullText]}>Shembull · AI ende e fikur</Text>
        </View>
      ) : null}
    </View>
  );
}

// The one button that asks the AI (and may spend money): outlined, with the sparkle.
function ButoniAI({ teksti, duke, onPress }: { teksti: string; duke: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.butoni, duke && styles.joAktiv, pressed && styles.shtypur]}
      onPress={onPress}
      disabled={duke}
      accessibilityRole="button"
      accessibilityLabel={teksti}
      accessibilityState={{ busy: duke, disabled: duke }}
    >
      <UrezaIcon name="sparkle" size={18} color={colors.petrol} strokeWidth={2.4} />
      <Text style={styles.butoniText}>{duke ? "AI po shkruan…" : teksti}</Text>
    </Pressable>
  );
}

// While the AI writes: lines that pulse (they stop with "Reduce motion").
function SkeletiAI({ rreshta = 3 }: { rreshta?: number }) {
  return (
    <View style={styles.skeleti} accessible accessibilityLabel="AI po shkruan" accessibilityLiveRegion="polite">
      {Array.from({ length: rreshta }, (_, i) => (
        <Skeleti key={i} gjeresia={i === rreshta - 1 ? "62%" : "100%"} lartesia={12} />
      ))}
    </View>
  );
}

function GabimiAI({ teksti, onProvo }: { teksti: string; onProvo?: () => void }) {
  return (
    <View style={styles.gabimKuti} accessibilityRole="alert">
      <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
      <Text style={styles.gabimTeksti}>{teksti}</Text>
      {onProvo ? (
        <Pressable style={styles.gabimProvo} onPress={onProvo} accessibilityRole="button" accessibilityLabel="Provo përsëri">
          <Text style={styles.gabimProvoTeksti}>Provo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// 1 · The report: the summary as a card at the top, and each translated comment under the
// Miku's original (PerkthimiAI, used inside RaportiNeGjuhen). `ai` is useRaportiAI() from the
// report screen, so both read one answer.

type AIRaporti = ReturnType<typeof useRaportiAI>;

export function PermbledhjaAI({ ai, gjuha }: { ai: AIRaporti; gjuha: Gjuha }) {
  const e = AI_ETIKETA[gjuha];
  if (ai.gjendja === "mungon" || ai.gjendja === "duke_ngarkuar") return null;
  return (
    <View style={styles.permbledhja} accessibilityLanguage={gjuha}>
      <DistinktiviAI teksti={e.perkthyer} shembull={ai.shembull} />
      {ai.vlera ? (
        <>
          <Text style={styles.titulli}>{e.permbledhja}</Text>
          <Text style={styles.tekst}>{ai.vlera.permbledhja}</Text>
          <Text style={styles.shenim}>{e.shenim}</Text>
        </>
      ) : ai.duke ? (
        <>
          <Text style={styles.titulli}>{e.permbledhja}</Text>
          <SkeletiAI />
        </>
      ) : ai.gjendja === "pa_lidhje" ? (
        <GabimiAI teksti="Përmbledhja nuk u ngarkua." onProvo={() => void ai.rifresko()} />
      ) : (
        <>
          <Text style={styles.tekstDyte}>
            {gjuha === "sq"
              ? "Një përmbledhje e shkurtër e raportit, e shkruar nga AI-ja."
              : "Një përmbledhje dhe përkthimi i komenteve të Mikut në gjuhën tënde."}
          </Text>
          <ButoniAI teksti={e.butoni} duke={ai.duke} onPress={() => void ai.pyet()} />
        </>
      )}
      {ai.gabim ? <GabimiAI teksti={ai.gabim} onProvo={() => void ai.pyet()} /> : null}
    </View>
  );
}

// A translated comment, right under the Miku's original one.
export function PerkthimiAI({
  teksti,
  gjuha,
  shembull,
}: {
  teksti: string;
  gjuha: Gjuha;
  shembull: boolean;
}) {
  return (
    <View style={styles.perkthimi} accessibilityLanguage={gjuha}>
      <DistinktiviAI teksti={AI_ETIKETA[gjuha].perkthyer} shembull={shembull} />
      <Text style={styles.perkthimiTeksti}>{teksti}</Text>
    </View>
  );
}

const Distinktivi = DistinktiviAI;

// 2 · For the Miku: the client's request (always visible, in the client's words) and under it
// the AI's points to check, then what is outside the service as a warning card.
export function ListaEKerkesesAI({ vizitaId, kerkesa }: { vizitaId: string; kerkesa: string }) {
  const ai = useListaAI(vizitaId);
  if (ai.gjendja === "mungon" || ai.gjendja === "duke_ngarkuar") return null;
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <View style={styles.kryeIkona}>
          <UrezaIcon name="list" size={18} color={colors.petrol} strokeWidth={2.3} />
        </View>
        <Text style={[styles.titulli, styles.flex]} accessibilityRole="header">
          Çka kërkon klienti
        </Text>
      </View>

      {/* the original stays on top: the AI's list never replaces it */}
      <View style={styles.origjinaliKuti}>
        <Text style={styles.etiketa}>KËRKESA ORIGJINALE</Text>
        <Text style={styles.origjinaliTeksti}>“{kerkesa}”</Text>
      </View>

      {ai.vlera ? (
        <>
          <DistinktiviAI teksti="Lista me AI nga kërkesa" shembull={ai.shembull} />
          {ai.vlera.pikat.length === 0 ? (
            <Text style={styles.tekstDyte}>Kërkesa nuk shton asgjë mbi listën e zakonshme.</Text>
          ) : (
            <View style={styles.lista}>
              {ai.vlera.pikat.map((p, i) => (
                <View key={i} style={[styles.pika, i > 0 && styles.pikaNdarje]}>
                  <View style={styles.pikaNr}>
                    <Text style={styles.pikaNrTeksti}>{i + 1}</Text>
                  </View>
                  <Text style={styles.tekst}>{p}</Text>
                </View>
              ))}
            </View>
          )}
          {ai.vlera.jashte.length > 0 ? (
            <View style={styles.paralajmerim} accessible accessibilityLabel={`Mos e bëj, jashtë shërbimit: ${ai.vlera.jashte.join(". ")}`}>
              <View style={styles.paralajmerimKrye}>
                <UrezaIcon name="warning" size={18} color={colors.kujdes} strokeWidth={2.4} />
                <Text style={styles.paralajmerimTitulli}>Mos e bëj · jashtë shërbimit</Text>
              </View>
              {ai.vlera.jashte.map((p, i) => (
                <View key={i} style={styles.rresht}>
                  <UrezaIcon name="close" size={16} color={colors.kujdes} strokeWidth={2.6} />
                  <Text style={[styles.tekst, styles.paralajmerimTeksti]}>{p}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <Text style={styles.shenim}>Kërkesa e klientit me fjalët e veta mbetet ajo që vlen.</Text>
        </>
      ) : ai.duke ? (
        <>
          <DistinktiviAI teksti="Lista me AI nga kërkesa" shembull={ai.shembull} />
          <SkeletiAI rreshta={3} />
        </>
      ) : ai.gjendja === "pa_lidhje" ? (
        <GabimiAI teksti="Lista nuk u ngarkua." onProvo={() => void ai.rifresko()} />
      ) : (
        <>
          <Text style={styles.tekstDyte}>AI-ja e kthen kërkesën në pika të shkurtra për t&apos;i kontrolluar në terren.</Text>
          <ButoniAI teksti="Ktheje kërkesën në listë me AI" duke={ai.duke} onPress={() => void ai.pyet()} />
        </>
      )}
      {ai.gabim ? <GabimiAI teksti={ai.gabim} onProvo={() => void ai.pyet()} /> : null}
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
          <ButoniAI teksti="Kontrollo fotot me AI" duke={ai.duke} onPress={() => void ai.pyet()} />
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
    gap: 5,
    paddingHorizontal: 9,
    height: 26,
    borderRadius: 13,
    backgroundColor: NGJYRA_AI.bg,
  },
  distinktivText: { color: NGJYRA_AI.fg, fontSize: 12, fontFamily: font.w800 },
  distinktivet: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  shembull: { backgroundColor: colors.kujdesBg, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.kujdes },
  shembullText: { color: colors.kujdes },
  permbledhja: {
    gap: 10,
    padding: 14,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: "#F2F8FA",
    borderWidth: 1.5,
    borderColor: colors.ikonaBg,
  },
  tekstDyte: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  skeleti: { gap: 8, paddingVertical: 2 },
  perkthimi: { gap: 6, marginTop: 6, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: colors.ikonaBg },
  perkthimiTeksti: { color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w500 },
  gabimKuti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.errorBg,
  },
  gabimTeksti: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  gabimProvo: { minHeight: 44, minWidth: 44, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  gabimProvoTeksti: { color: colors.error, fontSize: 14, fontFamily: font.w800 },
  joAktiv: { opacity: 0.7 },
  flex: { flex: 1, minWidth: 0 },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  origjinaliKuti: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.background },
  origjinaliTeksti: { color: colors.ink, fontSize: 15, lineHeight: 22, fontFamily: font.w500i },
  lista: { borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 },
  pika: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 10 },
  pikaNdarje: { borderTopWidth: 1, borderTopColor: colors.background },
  pikaNr: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  pikaNrTeksti: { color: colors.petrol, fontSize: 12, fontFamily: font.w800 },
  paralajmerim: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: colors.kujdesBg, borderLeftWidth: 4, borderLeftColor: colors.kujdes },
  paralajmerimKrye: { flexDirection: "row", alignItems: "center", gap: 8 },
  paralajmerimTitulli: { color: colors.kujdes, fontSize: 14, fontFamily: font.w800 },
  paralajmerimTeksti: { color: colors.ink },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 23, fontFamily: font.w800 },
  tekst: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
  etiketa: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.3 },
  koment: { backgroundColor: "#F4F7F9", borderRadius: 12, padding: 10, gap: 4 },
  origjinali: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  rresht: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  shenim: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  butoni: {
    minHeight: 48,
    borderRadius: rrezja.butoni,
    borderWidth: 1.5,
    borderColor: colors.petrol,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
  butoniText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800, textAlign: "center" },
  shtypur: { opacity: 0.85 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
});
