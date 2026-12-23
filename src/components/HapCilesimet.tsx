import { getCameraPermissionsAsync } from "expo-image-picker";
import { getForegroundPermissionsAsync } from "expo-location";
import { Linking, Platform, Pressable, StyleSheet, Text } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useTekstet } from "@/i18n";

// "Hap Cilësimet": shown when a permission was refused for good. After the second refusal Android
// (and after the first one iOS) no longer asks, so only the phone's Settings can allow it.

// Whether the phone will not ask again for this permission. Called after a capture has failed.
export async function lejaEMbyllur(leja: "vendndodhja" | "kamera"): Promise<boolean> {
  try {
    const p = leja === "kamera" ? await getCameraPermissionsAsync() : await getForegroundPermissionsAsync();
    return !p.granted && !p.canAskAgain;
  } catch {
    return false;
  }
}

export function HapCilesimet({ etiketa }: { etiketa: string }) {
  const teksti = useTekstet().lejet.hapCilesimet;
  if (Platform.OS === "web") return null; // a browser has no such page to open
  return (
    <Pressable style={styles.buton} onPress={() => void Linking.openSettings()} accessibilityRole="button" accessibilityLabel={etiketa}>
      <Text style={styles.teksti}>{teksti}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buton: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  teksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800, textDecorationLine: "underline" },
});
