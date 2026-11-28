import { useRouter } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { KartaEKushteve } from "@/components/KartaEKushteve";
import { colors, font } from "@/constants/ureza";
import { KUSHTET_VERSIONI, PRIVATESIA } from "@/lib/kushtet";
import { dataEPlote } from "@/lib/vizitat";

// "Njoftimi për privatësi" (art. 13.8 of the contract): who processes the data, which data, why,
// for how long, and the rights of the people concerned. Opened from Kushtet and Profili.
export default function Privatesia() {
  const router = useRouter();

  return (
    <EkraniMeHero
      kicker="URËZA"
      title="Privatësia"
      subtitle="Çka ruajmë, pse dhe për sa kohë."
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      {PRIVATESIA.map((s) => (
        <KartaEKushteve key={s.titulli} seksioni={s} />
      ))}
      <Text style={styles.versioni}>
        Sipas Ligjit Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale · {dataEPlote(KUSHTET_VERSIONI)}
      </Text>
    </EkraniMeHero>
  );
}

const styles = StyleSheet.create({
  versioni: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, textAlign: "center", fontFamily: font.w400 },
});
