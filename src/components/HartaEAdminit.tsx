import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { vendiNeHarte } from "@/lib/pronat";
import { kerkesatSipasQytetit, useKerkesatPaMik } from "@/lib/pritja";
import { dataEPlote, titulliIVizites } from "@/lib/vizitat";

import { EkraniMeHero } from "./EkraniMeHero";
import type { PikaNeHarte } from "./HartaKosoves";
import { HartaReale } from "./HartaReale";
import { UrezaIcon } from "./UrezaIcon";

// The admin's map (Harta for the Admin role). Two layers, and never every visit, so the admin's
// privacy rule holds:
//   * the disputed cases, at the property's position (the admin may read these, admini.sql);
//   * the requests still waiting for a Miku, as one ring per town with their number (only the
//     town the client wrote, supabase/pritja.sql; never the property's exact position).
// A plain first look; the design is Tringa's issue.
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
      return prona && vendi ? [{ id: `rast:${v.id}`, emri: `Rast: ${prona.emri}`, vendi: prona.vendi, k: vendi.k, sakte: vendi.sakte }] : [];
    });
    const ngaQytetet = qytetet.map((q) => ({
      id: `qytet:${q.qyteti}`,
      emri: `${q.kerkesat.length} ${q.kerkesat.length === 1 ? "kërkesë" : "kërkesa"} pa Mik`,
      vendi: q.qyteti,
      k: q.k,
      sakte: false,
    }));
    return [...ngaRastet, ...ngaQytetet];
  }, [rastet, pronat, qytetet]);

  const hapur = rastet.filter((v) => !v.shqyrtuarAt).length;
  const zgjedhurQyteti = zgjedhurId?.startsWith("qytet:") ? qytetet.find((q) => `qytet:${q.qyteti}` === zgjedhurId) : null;

  return (
    <EkraniMeHero
      kicker="HARTA"
      title="Harta e adminit"
      subtitle={`${rastet.length} raste të kundërshtuara (${hapur} të hapura) · ${pritja.lista.length} kërkesa pa Mik`}
    >
      <View style={styles.harta} onLayout={(e) => setGjeresia(e.nativeEvent.layout.width)}>
        {gjeresia > 0 ? (
          <HartaReale pikat={pikat} zgjedhurId={zgjedhurId} onZgjidh={setZgjedhurId} gjeresia={gjeresia} lartesia={320} siper={0} />
        ) : null}
      </View>
      <Text style={styles.nen}>
        Shtëpia është një rast i kundërshtuar. Rrethi është një qytet me kërkesa pa Mik: vetëm qyteti, jo vendi i saktë.
      </Text>

      {burimiVizitat === "duke_ngarkuar" || pritja.burimi === "duke_ngarkuar" ? <Text style={styles.nen}>Duke u ngarkuar…</Text> : null}
      {pritja.burimi === "mungon" ? <Text style={styles.nen}>{pritja.gabim}</Text> : null}

      {zgjedhurQyteti ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>{zgjedhurQyteti.qyteti}</Text>
          {zgjedhurQyteti.kerkesat.map((k) => (
            <Text key={k.vizitaId} style={styles.nen}>
              {titulliIVizites(k.lloji)} · {dataEPlote(k.dataVizites)}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={styles.seksioni}>Rastet e kundërshtuara</Text>
      {rastet.length === 0 ? <Text style={styles.nen}>Asnjë rast i kundërshtuar.</Text> : null}
      {rastet.map((v) => {
        const prona = pronat.find((p) => p.id === v.pronaId);
        return (
          <Pressable
            key={v.id}
            style={[styles.karta, zgjedhurId === `rast:${v.id}` && styles.kartaZgjedhur]}
            onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: v.id } })}
            accessibilityRole="button"
          >
            <Text style={styles.titulli}>{prona?.emri ?? "Prona"}</Text>
            <Text style={styles.nen}>
              {prona?.vendi ?? ""} · {dataEPlote(v.data)} · {v.shqyrtuarAt ? "e mbyllur" : "pret vendimin"}
            </Text>
          </Pressable>
        );
      })}

      <Pressable style={styles.rreshti} onPress={() => router.push("/pritja")} accessibilityRole="button">
        <UrezaIcon name="clock" size={22} color={colors.petrol} />
        <Text style={[styles.titulli, styles.flex]}>Kërkesat pa Mik ({pritja.lista.length})</Text>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} />
      </Pressable>
      {panjohur.length > 0 ? (
        <Text style={styles.nen}>
          {panjohur.length} {panjohur.length === 1 ? "kërkesë ka" : "kërkesa kanë"} një vend që harta nuk e njeh: shihi te lista.
        </Text>
      ) : null}
    </EkraniMeHero>
  );
}

const styles = StyleSheet.create({
  harta: { height: 320, borderRadius: 20, overflow: "hidden", backgroundColor: colors.ikonaBg },
  karta: { backgroundColor: colors.white, borderRadius: 18, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.line },
  kartaZgjedhur: { borderColor: colors.petrol, borderWidth: 2 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  seksioni: { color: colors.ink, fontSize: 18, fontFamily: font.w800, marginTop: 8 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  flex: { flex: 1 },
});
