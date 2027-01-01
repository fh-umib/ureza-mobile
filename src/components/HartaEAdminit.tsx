import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { vendiNeHarte } from "@/lib/pronat";
import { eshteUrgjente, kerkesatSipasQytetit, kohaNePritje, useKerkesatPaMik } from "@/lib/pritja";
import { LLOJET_E_VIZITES, dataShkurt, titulliIVizites } from "@/lib/vizitat";

import { EkraniMeHero } from "./EkraniMeHero";
import type { PikaNeHarte } from "./HartaKosoves";
import { HartaReale } from "./HartaReale";
import { UrezaIcon, type IconName } from "./UrezaIcon";

// The admin's map (Harta for the Admin role). Two layers, and never every visit, so the admin's
// privacy rule holds:
//   * the disputed cases, at the property's position (the admin may read these, admini.sql);
//   * the requests still waiting for a Miku, as one ring per town with their number (only the
//     town the client wrote, supabase/pritja.sql; never the property's exact position).
// Two kinds of marks: a house for a case (a tap opens the visit), a number bubble for a town (red
// when a request there is urgent; a tap lists that town's requests under the map).
export function HartaEAdminit() {
  const router = useRouter();
  const { vizitat, pronat, burimiVizitat } = useDhenat();
  const pritja = useKerkesatPaMik();
  const [gjeresia, setGjeresia] = useState(0);
  const [zgjedhurId, setZgjedhurId] = useState<string | null>(null);

  const rastet = useMemo(() => vizitat.filter((v) => v.statusi === "kundershtuar"), [vizitat]);
  const { qytetet, panjohur } = useMemo(() => kerkesatSipasQytetit(pritja.lista), [pritja.lista]);

  const pikat = useMemo<PikaNeHarte[]>(() => {
    const ngaRastet = rastet.flatMap((v) => {
      const prona = pronat.find((p) => p.id === v.pronaId);
      const vendi = prona ? vendiNeHarte(prona) : null;
      return prona && vendi
        ? [{ id: `rast:${v.id}`, emri: `Rast: ${prona.emri}`, vendi: prona.vendi, k: vendi.k, sakte: vendi.sakte, shenja: { lloji: "shtepi" as const } }]
        : [];
    });
    const ngaQytetet = qytetet.map((q) => ({
      id: `qytet:${q.qyteti}`,
      emri: `${q.kerkesat.length} ${q.kerkesat.length === 1 ? "kërkesë" : "kërkesa"} pa Mik`,
      vendi: q.qyteti,
      k: q.k,
      sakte: false,
      shenja: { lloji: "numer" as const, numri: q.kerkesat.length, urgjente: q.urgjente > 0 },
    }));
    return [...ngaRastet, ...ngaQytetet];
  }, [rastet, pronat, qytetet]);

  const hapur = rastet.filter((v) => !v.shqyrtuarAt).length;
  const zgjedhurQyteti = zgjedhurId?.startsWith("qytet:") ? qytetet.find((q) => `qytet:${q.qyteti}` === zgjedhurId) : null;
  const urgjente = pritja.lista.filter((k) => eshteUrgjente(k)).length;

  // a case opens its visit; a town is selected and its requests are listed under the map
  function zgjidh(id: string) {
    if (id.startsWith("rast:")) {
      router.push({ pathname: "/vizita/[id]", params: { id: id.slice(5) } });
      return;
    }
    setZgjedhurId(id);
  }

  return (
    <EkraniMeHero
      kicker="HARTA"
      title="Harta e adminit"
      subtitle={`${rastet.length} raste të kundërshtuara (${hapur} të hapura) · ${pritja.lista.length} kërkesa pa Mik`}
    >
      <View style={styles.treguesit}>
        <Treguesi ikona="home" teksti={`${hapur} ${hapur === 1 ? "rast i hapur" : "raste të hapura"}`} bg={colors.kujdesBg} fg={colors.kujdes} />
        <Treguesi ikona="clock" teksti={`${pritja.lista.length} pa Mik`} bg={colors.neutralBg} fg={colors.neutral} />
        {urgjente > 0 ? <Treguesi ikona="warning" teksti={`${urgjente} urgjente`} bg={colors.errorBg} fg={colors.error} /> : null}
      </View>

      <View style={styles.harta} onLayout={(e) => setGjeresia(e.nativeEvent.layout.width)}>
        {gjeresia > 0 ? (
          <HartaReale pikat={pikat} zgjedhurId={zgjedhurId} onZgjidh={zgjidh} gjeresia={gjeresia} lartesia={340} siper={0} />
        ) : null}
      </View>

      {/* the legend: what each mark means, and the privacy rule in one line */}
      <View style={styles.legjenda}>
        <View style={styles.legjendaRresht}>
          <View style={[styles.legjendaShenja, styles.legjendaShtepi]}>
            <UrezaIcon name="home" size={13} color={colors.petrol} strokeWidth={2.6} />
          </View>
          <Text style={styles.legjendaTeksti}>Rast i kundërshtuar · prek për ta hapur</Text>
        </View>
        <View style={styles.legjendaRresht}>
          <View style={[styles.legjendaShenja, { backgroundColor: colors.amber }]}>
            <Text maxFontSizeMultiplier={1.1} style={[styles.legjendaNumri, { color: colors.ink }]}>2</Text>
          </View>
          <Text style={styles.legjendaTeksti}>Qytet me kërkesa pa Mik</Text>
        </View>
        <View style={styles.legjendaRresht}>
          <View style={[styles.legjendaShenja, { backgroundColor: colors.error }]}>
            <Text maxFontSizeMultiplier={1.1} style={[styles.legjendaNumri, { color: colors.white }]}>1</Text>
          </View>
          <Text style={styles.legjendaTeksti}>Qytet me një kërkesë urgjente</Text>
        </View>
        <View style={styles.privatesia}>
          <UrezaIcon name="shield" size={13} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.privatesiaTeksti}>Kërkesat pa Mik dalin vetëm si qytet, kurrë si vendi i saktë.</Text>
        </View>
      </View>

      {burimiVizitat === "duke_ngarkuar" || pritja.burimi === "duke_ngarkuar" ? <Text style={styles.nen}>Duke u ngarkuar…</Text> : null}
      {pritja.burimi === "mungon" ? <Text style={styles.nen}>{pritja.gabim}</Text> : null}

      {zgjedhurQyteti ? (
        <View style={styles.karta}>
          <View style={styles.krye}>
            <View style={[styles.kryeIkona, zgjedhurQyteti.urgjente > 0 && { backgroundColor: colors.errorBg }]}>
              <UrezaIcon name="pin" size={18} color={zgjedhurQyteti.urgjente > 0 ? colors.error : colors.petrol} strokeWidth={2.4} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.titulli}>{zgjedhurQyteti.qyteti}</Text>
              <Text style={styles.nen}>
                {zgjedhurQyteti.kerkesat.length} {zgjedhurQyteti.kerkesat.length === 1 ? "kërkesë pa Mik" : "kërkesa pa Mik"}
                {zgjedhurQyteti.urgjente > 0 ? ` · ${zgjedhurQyteti.urgjente} urgjente` : ""}
              </Text>
            </View>
            <Pressable
              style={styles.mbyll}
              onPress={() => setZgjedhurId(null)}
              accessibilityRole="button"
              accessibilityLabel="Mbyll listën e qytetit"
            >
              <UrezaIcon name="close" size={18} color={colors.textSecondary} strokeWidth={2.4} />
            </Pressable>
          </View>
          {zgjedhurQyteti.kerkesat.map((k) => {
            const u = eshteUrgjente(k);
            const ikona: IconName = LLOJET_E_VIZITES.find((l) => l.vlera === k.lloji)?.icon ?? "home";
            return (
              <View key={k.vizitaId} style={styles.kerkesa}>
                <UrezaIcon name={ikona} size={16} color={colors.petrol} strokeWidth={2.3} />
                <View style={styles.flex}>
                  <Text style={styles.kerkesaTitulli}>
                    {titulliIVizites(k.lloji)} · {dataShkurt(k.dataVizites)}
                  </Text>
                  <Text style={styles.nen}>Pret {kohaNePritje(k.oreNePritje)}</Text>
                </View>
                {u ? <Treguesi ikona="warning" teksti="Urgjente" bg={colors.errorBg} fg={colors.error} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}

      <Text style={styles.seksioni}>Rastet e kundërshtuara</Text>
      {rastet.length === 0 ? (
        <View style={styles.karta}>
          <View style={styles.krye}>
            <View style={[styles.kryeIkona, { backgroundColor: colors.okBg }]}>
              <UrezaIcon name="check" size={18} color={colors.ok} strokeWidth={2.6} />
            </View>
            <Text style={[styles.nen, styles.flex]}>Asnjë rast i kundërshtuar.</Text>
          </View>
        </View>
      ) : null}
      {rastet.map((v) => {
        const prona = pronat.find((p) => p.id === v.pronaId);
        const mbyllur = !!v.shqyrtuarAt;
        return (
          <Pressable
            key={v.id}
            style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
            onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: v.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${prona?.emri ?? "Prona"}, ${prona?.vendi ?? ""}, ${dataShkurt(v.data)}, ${mbyllur ? "e mbyllur" : "pret vendimin"}`}
          >
            <View style={styles.krye}>
              <View style={[styles.kryeIkona, !mbyllur && { backgroundColor: colors.kujdesBg }]}>
                <UrezaIcon name="home" size={18} color={mbyllur ? colors.petrol : colors.kujdes} strokeWidth={2.3} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.titulli} numberOfLines={1}>
                  {prona?.emri ?? "Prona"}
                </Text>
                <Text style={styles.nen} numberOfLines={1}>
                  {prona?.vendi ?? ""} · {dataShkurt(v.data)}
                </Text>
              </View>
              <Treguesi
                ikona={mbyllur ? "check" : "clock"}
                teksti={mbyllur ? "E mbyllur" : "Pret vendimin"}
                bg={mbyllur ? colors.okBg : colors.kujdesBg}
                fg={mbyllur ? colors.ok : colors.kujdes}
              />
              <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
            </View>
          </Pressable>
        );
      })}

      <Pressable
        style={({ pressed }) => [styles.rreshti, pressed && styles.shtypur]}
        onPress={() => router.push("/pritja")}
        accessibilityRole="button"
        accessibilityLabel={`Kërkesat pa Mik: ${pritja.lista.length}`}
      >
        <View style={styles.kryeIkona}>
          <UrezaIcon name="clock" size={18} color={colors.petrol} strokeWidth={2.4} />
        </View>
        <Text style={[styles.titulli, styles.flex]}>Kërkesat pa Mik ({pritja.lista.length})</Text>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </Pressable>
      {panjohur.length > 0 ? (
        <Text style={styles.nen}>
          {panjohur.length} {panjohur.length === 1 ? "kërkesë ka" : "kërkesa kanë"} një vend që harta nuk e njeh: shihi te lista.
        </Text>
      ) : null}
    </EkraniMeHero>
  );
}

function Treguesi({ ikona, teksti, bg, fg }: { ikona: IconName; teksti: string; bg: string; fg: string }) {
  return (
    <View style={[styles.treguesi, { backgroundColor: bg }]}>
      <UrezaIcon name={ikona} size={12} color={fg} strokeWidth={2.6} />
      <Text style={[styles.treguesiTeksti, { color: fg }]}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85 },
  harta: { height: 340, borderRadius: rrezja.karta, overflow: "hidden", backgroundColor: colors.ikonaBg },
  treguesit: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  treguesi: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13 },
  treguesiTeksti: { fontSize: 12, fontFamily: font.w800 },
  legjenda: { gap: 8, padding: 12, borderRadius: rrezja.kartaVogel, backgroundColor: colors.white, ...hija.karta },
  legjendaRresht: { flexDirection: "row", alignItems: "center", gap: 10 },
  legjendaShenja: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  legjendaShtepi: { borderRadius: 7, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.petrol },
  legjendaNumri: { fontSize: 12, fontFamily: font.w800 },
  legjendaTeksti: { flex: 1, color: colors.ink, fontSize: 14, fontFamily: font.w600 },
  privatesia: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.background },
  privatesiaTeksti: { flex: 1, color: colors.petrol, fontSize: 12, lineHeight: 17, fontFamily: font.w700 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 10, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  mbyll: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  kerkesa: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.background },
  kerkesaTitulli: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  seksioni: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800, marginTop: 4 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 14,
    borderRadius: rrezja.karta,
    backgroundColor: colors.white,
    ...hija.karta,
  },
});
