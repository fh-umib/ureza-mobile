import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { NumriIMesazheve } from "@/components/Biseda";
import { EkraniMeHero } from "@/components/EkraniMeHero";
import { LejoNjoftimet } from "@/components/LejoNjoftimet";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { dataShkurt, useTekstet } from "@/i18n";
import { kaBisede, useMesazhetEFundit, useTePalexuara } from "@/lib/biseda";
import { useDhenat } from "@/lib/dhenat";
import { useProfili } from "@/lib/profili";
import { dataNeTekst, oraNeTekst } from "@/lib/vizitat";

// The Biseda tab of the client and the Miku: every visit that has a chat (/biseda/[id]), the newest
// message first, so nobody has to look for the chat inside a visit.
export default function Bisedat() {
  const router = useRouter();
  const tx = useTekstet();
  const t = tx.biseda;
  const { profili } = useProfili();
  const { vizitat, pronat, burimiVizitat } = useDhenat();
  const { burimi, eFundit, rifresko } = useMesazhetEFundit();
  const numrat = useTePalexuara();
  const eMiku = profili?.roli === "miku";

  const bisedat = vizitat
    .filter((v) => kaBisede(v, false))
    .map((v) => ({ v, m: eFundit.get(v.id) ?? null }))
    // chats with messages first, the newest on top; then the ones still empty, by the visit's date
    .sort((a, b) =>
      a.m && b.m
        ? Date.parse(b.m.krijuarAt) - Date.parse(a.m.krijuarAt)
        : a.m || b.m
          ? a.m
            ? -1
            : 1
          : b.v.data.localeCompare(a.v.data),
    );

  const kur = (iso: string) => {
    const dita = dataNeTekst(new Date(iso));
    return dita === dataNeTekst(new Date()) ? oraNeTekst(iso) : dataShkurt(tx, dita);
  };

  return (
    <EkraniMeHero kicker={t.listaKicker} title={t.listaTitulli} subtitle={eMiku ? t.listaNenMiku : t.listaNenKlient}>
      <LejoNjoftimet />
      {burimi === "duke_ngarkuar" || burimiVizitat === "duke_ngarkuar" ? (
        <SkeletiIKartes />
      ) : burimi !== "ok" ? (
        <GjendjaBosh
          toni="gabim"
          titulli={burimi === "pa_lidhje" ? tx.paLidhje.titulli : t.mungon}
          teksti={burimi === "pa_lidhje" ? tx.paLidhje.teksti : t.mungonTeksti}
          veprimi={{ etiketa: tx.paLidhje.provo, onPress: () => void rifresko() }}
        />
      ) : bisedat.length === 0 ? (
        <GjendjaBosh
          ikona="chat"
          titulli={t.listaBosh}
          teksti={eMiku ? t.listaBoshMiku : t.listaBoshKlient}
          veprimi={
            eMiku
              ? { etiketa: t.shikoKerkesat, onPress: () => router.navigate("/miku") }
              : { etiketa: t.kerkoVizite, onPress: () => router.push("/kerko-vizite") }
          }
        />
      ) : (
        bisedat.map(({ v, m }) => {
          const n = numrat?.get(v.id) ?? 0;
          const titulli = eMiku ? t.klienti : (v.mikuEmri ?? t.miku);
          const nen = `${pronat.find((p) => p.id === v.pronaId)?.emri ?? tx.vizita.prona} · ${dataShkurt(tx, v.data)}`;
          const imja = m !== null && m.nga === (eMiku ? "miku" : "klient");
          const teksti = m ? (imja ? `${t.ti}: ${m.teksti}` : m.teksti) : t.paMesazhe;
          return (
            <Pressable
              key={v.id}
              style={({ pressed }) => [styles.karta, n > 0 && styles.kartaERe, pressed && styles.shtypur]}
              onPress={() => router.push({ pathname: "/biseda/[id]", params: { id: v.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${titulli}, ${nen}. ${n > 0 ? `${t.teReja(n)}. ` : ""}${teksti}`}
            >
              <View style={styles.ikona}>
                <UrezaIcon name="chat" size={20} color={colors.petrol} strokeWidth={2.2} />
              </View>
              <View style={styles.tekst}>
                <View style={styles.rreshti}>
                  <Text style={styles.titulli} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {titulli}
                  </Text>
                  {m ? <Text style={styles.kur}>{kur(m.krijuarAt)}</Text> : null}
                </View>
                <Text style={styles.nen} numberOfLines={1}>
                  {nen}
                </Text>
                <Text style={[styles.mesazhi, n > 0 && styles.mesazhiIRi]} numberOfLines={1}>
                  {teksti}
                </Text>
              </View>
              {n > 0 ? <NumriIMesazheve n={n} /> : <UrezaIcon name="arrow" size={18} color={colors.petrol} strokeWidth={2.4} />}
            </Pressable>
          );
        })
      )}
    </EkraniMeHero>
  );
}

const styles = StyleSheet.create({
  karta: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: colors.white,
    ...hija.karta,
  },
  kartaERe: { borderColor: colors.petrol, backgroundColor: colors.zgjedhurBg },
  shtypur: { opacity: 0.85 },
  ikona: {
    width: 40,
    height: 40,
    borderRadius: rrezja.ikona,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ikonaBg,
  },
  tekst: { flex: 1, gap: 2 },
  rreshti: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  titulli: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w700 },
  kur: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  nen: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  mesazhi: { color: colors.textSecondary, fontSize: 15, lineHeight: 20, fontFamily: font.w500 },
  mesazhiIRi: { color: colors.ink, fontFamily: font.w700 },
});
