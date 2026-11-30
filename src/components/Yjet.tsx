import { Pressable, StyleSheet, View } from "react-native";

import { UrezaIcon } from "@/components/UrezaIcon";
import { FJALET_E_YJEVE } from "@/lib/vleresimi";

const AR = "#C98A12"; // the star colour (amber, darker than colors.amber so it reads on white)

// Five stars: shown only (`vlera`), or chosen by tapping (`onZgjidh`), each star a 44 pt target.
export function Yjet({
  vlera,
  madhesia = 16,
  onZgjidh,
}: {
  vlera: number;
  madhesia?: number;
  onZgjidh?: (yjet: number) => void;
}) {
  if (!onZgjidh) {
    return (
      <View style={styles.rresht} accessible accessibilityLabel={`${vlera} nga 5 yje`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <UrezaIcon key={i} name="star" size={madhesia} color={AR} fill={i <= vlera ? AR : "none"} strokeWidth={1.8} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.rresht} accessibilityRole="radiogroup" accessibilityLabel="Vlerësimi me yje">
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable
          key={i}
          onPress={() => onZgjidh(i)}
          style={({ pressed }) => [styles.yll, pressed && styles.shtypur]}
          accessibilityRole="radio"
          accessibilityState={{ checked: vlera === i }}
          accessibilityLabel={`${i} ${i === 1 ? "yll" : "yje"}: ${FJALET_E_YJEVE[i]}`}
        >
          <UrezaIcon name="star" size={madhesia} color={AR} fill={i <= vlera ? AR : "none"} strokeWidth={1.8} />
        </Pressable>
      ))}
    </View>
  );
}

export const NGJYRA_E_YJEVE = AR;

const styles = StyleSheet.create({
  rresht: { flexDirection: "row", alignItems: "center", gap: 2 },
  yll: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  shtypur: { opacity: 0.7 },
});
