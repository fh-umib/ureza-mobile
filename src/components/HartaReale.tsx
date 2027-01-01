import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Circle, Marker, type MapType, type Region } from "react-native-maps";
import Svg, { Path, Rect } from "react-native-svg";

import { colors, font } from "@/constants/ureza";
import { useTekstet } from "@/i18n";
import { RREZJA_E_PRONES } from "@/lib/gjeo";
import { KA_HARTE_REALE } from "@/lib/harta";

import { HartaEVizatuar } from "./HartaEVizatuar";
import type { PikaNeHarte } from "./HartaKosoves";
import { UrezaIcon } from "./UrezaIcon";

// The real map (Apple Maps on the iPhone, no key needed; Google Maps on Android only with our key,
// otherwise the drawn map, see src/lib/harta.ts): satellite with labels, so the houses show
// as they are. Each property is a house with a circle of 150 m around it (the radius inside which the
// GPS of a visit counts as "inside the property"); a property known only by its town gets a big dashed
// circle instead. The web version is in HartaReale.web.tsx.

const KOSOVA: Region = { latitude: 42.58, longitude: 20.9, latitudeDelta: 1.7, longitudeDelta: 1.7 };
const DELTA_E_SAKTE = 0.005; // about 550 m: the house, its circle and the neighbours
const DELTA_E_PERAFERT = 0.06; // about 6 km: the town
const RREZJA_E_QYTETIT = 1500; // metres, the dashed circle of a property placed only by its town

function regjioniNe(p: PikaNeHarte): Region {
  const delta = p.sakte ? DELTA_E_SAKTE : DELTA_E_PERAFERT;
  return { latitude: p.k.lat, longitude: p.k.lng, latitudeDelta: delta, longitudeDelta: delta };
}

type Props = {
  pikat: PikaNeHarte[];
  zgjedhurId: string | null;
  onZgjidh: (id: string) => void;
  gjeresia: number;
  lartesia: number;
  siper: number; // the space at the top taken by the title, so a point never hides behind it
};

export function HartaReale(props: Props) {
  return KA_HARTE_REALE ? <HartaGoogle {...props} /> : <HartaEVizatuar {...props} />;
}

function HartaGoogle({
  pikat,
  zgjedhurId,
  onZgjidh,
  gjeresia,
  lartesia,
  siper,
}: Props) {
  const tx = useTekstet().hartat;
  const hartaRef = useRef<MapView>(null);
  const [gati, setGati] = useState(false);
  const [lloji, setLloji] = useState<MapType>("hybrid");
  const zgjedhur = pikat.find((p) => p.id === zgjedhurId) ?? null;
  // the map opens where the selected property is, without flying in from Kosovo
  const [fillimi] = useState<Region>(() => (zgjedhur ? regjioniNe(zgjedhur) : KOSOVA));

  // fly to the selected property whenever it changes (or its position does)
  useEffect(() => {
    if (!gati || !zgjedhur) return;
    hartaRef.current?.animateToRegion(regjioniNe(zgjedhur), 600);
  }, [gati, zgjedhur?.id, zgjedhur?.k.lat, zgjedhur?.k.lng, zgjedhur?.sakte]); // eslint-disable-line react-hooks/exhaustive-deps

  function teGjitha() {
    hartaRef.current?.fitToCoordinates(
      pikat.map((p) => ({ latitude: p.k.lat, longitude: p.k.lng })),
      { edgePadding: { top: siper + 30, right: 60, bottom: 70, left: 60 }, animated: true },
    );
  }

  return (
    <View style={{ width: gjeresia, height: lartesia }}>
      <MapView
        ref={hartaRef}
        style={StyleSheet.absoluteFill}
        initialRegion={fillimi}
        mapType={lloji}
        onMapReady={() => setGati(true)}
        rotateEnabled={false}
        pitchEnabled={false}
        showsCompass={false}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        accessibilityLabel={tx.pronat}
      >
        {pikat.map((p) => {
          const zgjedhurAktual = p.id === zgjedhurId;
          return p.sakte ? (
            <Circle
              key={`rreth-${p.id}`}
              center={{ latitude: p.k.lat, longitude: p.k.lng }}
              radius={RREZJA_E_PRONES}
              fillColor={zgjedhurAktual ? "rgba(245,241,232,0.30)" : "rgba(245,241,232,0.16)"}
              strokeColor={colors.letra}
              strokeWidth={zgjedhurAktual ? 3 : 2}
            />
          ) : (
            <Circle
              key={`rreth-${p.id}`}
              center={{ latitude: p.k.lat, longitude: p.k.lng }}
              radius={RREZJA_E_QYTETIT}
              fillColor={p.shenja?.lloji === "numer" && p.shenja.urgjente ? "rgba(155,44,44,0.12)" : "rgba(242,196,107,0.14)"}
              strokeColor={p.shenja?.lloji === "numer" && p.shenja.urgjente ? colors.error : colors.amber}
              strokeWidth={2}
              lineDashPattern={[8, 6]}
            />
          );
        })}
        {pikat.map((p) => {
          const zgjedhurAktual = p.id === zgjedhurId;
          return (
            <Marker
              // a new key redraws the marker when it becomes (or stops being) the selected one
              key={`${p.id}-${zgjedhurAktual ? "z" : "j"}`}
              coordinate={{ latitude: p.k.lat, longitude: p.k.lng }}
              onPress={() => onZgjidh(p.id)}
              tracksViewChanges={false}
              anchor={{ x: 0.5, y: zgjedhurAktual ? 0.32 : 0.5 }}
              // Apple Maps does not read the anchor: it puts the middle of the marker on the place, so
              // the marker with the name goes down until the house itself stands there
              centerOffset={{ x: 0, y: zgjedhurAktual && p.shenja?.lloji !== "numer" ? 16 : 0 }}
              zIndex={zgjedhurAktual ? 2 : 1}
              accessibilityLabel={`${p.emri}, ${p.vendi}`}
            >
              {p.shenja?.lloji === "numer" ? (
                <ShenjaENumrit numri={p.shenja.numri} urgjente={p.shenja.urgjente} zgjedhur={zgjedhurAktual} />
              ) : (
                <ShenjaEPrones emri={p.emri} zgjedhur={zgjedhurAktual} />
              )}
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.kontrollet}>
        {pikat.length > 1 ? (
          <Pressable
            style={styles.buton}
            onPress={teGjitha}
            accessibilityRole="button"
            accessibilityLabel={tx.shikoTeGjitha}
          >
            <Text style={styles.butonText}>{tx.teGjitha}</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={styles.buton}
          onPress={() => setLloji((l) => (l === "hybrid" ? "standard" : "hybrid"))}
          accessibilityRole="button"
          accessibilityLabel={lloji === "hybrid" ? tx.kaloTeHarta : tx.kaloTeSateliti}
        >
          <UrezaIcon name="map" size={18} color={colors.white} strokeWidth={2.2} />
          <Text style={styles.butonText}>{lloji === "hybrid" ? tx.harta : tx.satelit}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// A town with requests waiting for a Miku: a round bubble with the number, red when one of them is
// urgent, so it never looks like a house (the exact place is never shown for these).
function ShenjaENumrit({ numri, urgjente, zgjedhur }: { numri: number; urgjente: boolean; zgjedhur: boolean }) {
  return (
    <View
      style={[
        styles.flluska,
        { backgroundColor: urgjente ? colors.error : colors.amber },
        zgjedhur && styles.flluskaZgjedhur,
      ]}
    >
      <Text maxFontSizeMultiplier={1.1} style={[styles.flluskaTeksti, { color: urgjente ? colors.white : colors.ink }]}>{numri}</Text>
    </View>
  );
}

// The house of the design (amber, white outline) when selected, with the name under it;
// a small white one for the other properties.
function ShenjaEPrones({ emri, zgjedhur }: { emri: string; zgjedhur: boolean }) {
  if (!zgjedhur) {
    return (
      <Svg width={30} height={36} viewBox="0 0 44 52">
        <Path
          d="M22 3 L40 19 V41 Q40 43 38 43 H6 Q4 43 4 41 V19 Z"
          fill={colors.white}
          stroke={colors.petrol}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Rect x={17} y={27} width={10} height={16} fill={colors.petrol} />
      </Svg>
    );
  }
  return (
    // collapsable: without its own native view the marker takes the size of the house alone and lands
    // to the right of the place (seen on the iPhone)
    <View style={styles.zgjedhur} collapsable={false}>
      <Svg width={44} height={52} viewBox="0 0 44 52">
        <Path
          d="M22 3 L40 19 V41 Q40 43 38 43 H6 Q4 43 4 41 V19 Z"
          fill={colors.amber}
          stroke={colors.white}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Rect x={17} y={27} width={10} height={16} fill={colors.hero} />
      </Svg>
      <Text style={styles.emri} numberOfLines={1}>
        {emri}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kontrollet: { position: "absolute", right: 12, bottom: 36, flexDirection: "row", gap: 8 },
  buton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(23,63,78,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  butonText: { color: colors.white, fontSize: 14, fontFamily: font.w700 },
  zgjedhur: { width: 200, alignItems: "center", gap: 4 },
  flluska: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  flluskaZgjedhur: { minWidth: 42, height: 42, borderRadius: 21, borderWidth: 4 },
  flluskaTeksti: { fontSize: 16, fontFamily: font.w800 },
  emri: {
    maxWidth: 200,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: colors.white,
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: font.w800,
  },
});
