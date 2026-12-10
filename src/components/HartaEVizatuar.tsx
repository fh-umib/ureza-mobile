import { View } from "react-native";

import { colors } from "@/constants/ureza";

import { HartaKosoves, type PikaNeHarte } from "./HartaKosoves";

// The drawn map of Kosovo, in place of the real map: in the browser, and on an Android APK built
// without a Google Maps key (see src/lib/harta.ts).
export function HartaEVizatuar({
  pikat,
  zgjedhurId,
  onZgjidh,
  gjeresia,
  lartesia,
}: {
  pikat: PikaNeHarte[];
  zgjedhurId: string | null;
  onZgjidh: (id: string) => void;
  gjeresia: number;
  lartesia: number;
  siper: number;
}) {
  const brenda = Math.min(gjeresia, (lartesia * 390) / 460);
  return (
    <View
      style={{
        width: gjeresia,
        height: lartesia,
        backgroundColor: colors.hero,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <HartaKosoves pikat={pikat} zgjedhurId={zgjedhurId} onZgjidh={onZgjidh} gjeresia={brenda} />
    </View>
  );
}
