import { useState } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";

import { UrezaIcon, type IconName } from "../UrezaIcon";

// One of the professor's five building blocks: the field. A label above, the input (an optional
// icon inside), a short help line, and the error next to the field in words with an icon, never
// colour alone. The rest of TextInput's props pass through.
export function Fusha({
  etiketa,
  ikona,
  ndihme,
  gabim,
  shumeRreshta = false,
  ...props
}: {
  etiketa: string;
  ikona?: IconName;
  ndihme?: string;
  gabim?: string | null;
  shumeRreshta?: boolean;
} & Omit<TextInputProps, "style" | "multiline">) {
  const [fokus, setFokus] = useState(false);
  return (
    <View style={styles.fusha}>
      <Text style={styles.etiketa}>{etiketa}</Text>
      <View style={[styles.kutia, shumeRreshta && styles.kutiaGjate, fokus && styles.kutiaFokus, gabim ? styles.kutiaGabim : null]}>
        {ikona ? <UrezaIcon name={ikona} size={18} color={fokus ? colors.petrol : colors.textSecondary} strokeWidth={2.2} /> : null}
        <TextInput
          {...props}
          multiline={shumeRreshta}
          textAlignVertical={shumeRreshta ? "top" : "center"}
          style={[styles.input, shumeRreshta && styles.inputGjate]}
          placeholderTextColor="#8FA3AC"
          accessibilityLabel={props.accessibilityLabel ?? etiketa}
          onFocus={(e) => {
            setFokus(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFokus(false);
            props.onBlur?.(e);
          }}
        />
      </View>
      {gabim ? (
        <View style={styles.gabim} accessibilityRole="alert">
          <UrezaIcon name="warning" size={14} color={colors.error} strokeWidth={2.4} />
          <Text style={styles.gabimTeksti}>{gabim}</Text>
        </View>
      ) : ndihme ? (
        <Text style={styles.ndihme}>{ndihme}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fusha: { gap: 6 },
  etiketa: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  kutia: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: rrezja.butoni,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
  },
  kutiaGjate: { alignItems: "flex-start", paddingTop: 12 },
  kutiaFokus: { borderColor: colors.petrol },
  kutiaGabim: { borderColor: colors.error },
  input: { flex: 1, minHeight: 48, color: colors.ink, fontSize: 16, fontFamily: font.w500 },
  inputGjate: { minHeight: 96, paddingTop: 0 },
  ndihme: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, fontFamily: font.w500 },
  gabim: { flexDirection: "row", alignItems: "center", gap: 6 },
  gabimTeksti: { flex: 1, color: colors.error, fontSize: 12, lineHeight: 17, fontFamily: font.w700 },
});
