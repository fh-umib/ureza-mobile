import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { UrezaIcon } from "@/components/UrezaIcon";
import { ZgjedhesiIRolit, type Zgjedhja } from "@/components/ZgjedhesiIRolit";
import { colors, font } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import { FAQJA_KRYESORE } from "@/lib/faqet";
import { useProfili } from "@/lib/profili";
import { dil } from "@/lib/sesioni";
import { kthehu } from "@/lib/kthehu";

// "Zgjidh rolin" (design: Roli). Shown once after the first sign-in, and again from
// Profili > "Ndrysho rolin" so one account can try both sides of the app (prototype).
// Admin is given by the Urëza team in the database, it cannot be chosen here.

export default function ZgjidhRolin() {
  const router = useRouter();
  const { profili, burimi } = useProfili();
  const tx = useTekstet().roli;
  // opened to choose the first role (as opposed to changing the one already chosen)
  // (kept from the first render, so it does not change when the profile arrives)
  const [eParia] = useState(profili === null);

  // signed in, but the server cannot be reached: the title speaks of the connection, not of the role
  const paLidhje = eParia && burimi === "pa_lidhje";

  // If the profile turns up while this screen is open (e.g. after "Provo përsëri"), move on.
  useEffect(() => {
    if (eParia && profili) router.replace(FAQJA_KRYESORE[profili.roli] as Href);
  }, [eParia, profili, router]);

  return (
    <EkraniMeHero
      kicker={eParia ? tx.mireSeErdhe : tx.profili}
      title={paLidhje ? tx.paLidhjeTitulli : eParia ? tx.kushJe : tx.ndrysho}
      subtitle={
        paLidhje ? tx.paLidhjeNentitulli : eParia ? tx.kushJeNen : tx.ndryshoNen
      }
      kthehu={eParia ? undefined : { etiketa: tx.mbrapa, onPress: kthehu }}
    >
      {paLidhje ? <PaLidhje /> : <Forma eParia={eParia} />}
    </EkraniMeHero>
  );
}

function PaLidhje() {
  const { rifresko } = useProfili();
  const tx = useTekstet().roli;
  return (
    <View style={styles.bosh}>
      <Text style={styles.boshTitle}>{tx.paLidhje}</Text>
      <Text style={styles.boshText}>{tx.paLidhjeNen}</Text>
      <Pressable style={styles.dytesor} onPress={() => void rifresko()} accessibilityRole="button">
        <Text style={styles.dytesorText}>{tx.provoPerseri}</Text>
      </Pressable>
      <DilButon />
    </View>
  );
}

function DilButon() {
  const tx = useTekstet().roli;
  return (
    <Pressable style={styles.dytesor} onPress={() => void dil()} accessibilityRole="button">
      <Text style={styles.dilText}>{tx.dil}</Text>
    </Pressable>
  );
}

function Forma({ eParia }: { eParia: boolean }) {
  const router = useRouter();
  const revealSoon = useRevealOnFocus();
  const { profili, burimi, deklarimi, ruaje } = useProfili();
  const tekstet = useTekstet();
  const tx = tekstet.roli;

  // an older account without a profile arrives here with the role it chose before signing in
  const [emri, setEmri] = useState(profili?.emri ?? deklarimi?.emri ?? "");
  const [roli, setRoli] = useState<Zgjedhja>(profili ? (profili.roli === "miku" ? "miku" : "klient") : (deklarimi?.roli ?? "klient"));
  const [fokus, setFokus] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  async function vazhdo() {
    const t = emri.trim();
    if (t.length < 2) {
      setGabim(tekstet.hyrja.shkruajEmrin);
      return;
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await ruaje(t, roli);
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(tekstet, mesazh));
      return;
    }
    // first time: the effect in the screen moves on; changing the role: go back to the tabs
    if (!eParia) router.dismissTo(FAQJA_KRYESORE[roli] as Href);
  }

  return (
    <>
      <View style={styles.fusha}>
        <Text style={styles.label}>{tekstet.hyrja.emri}</Text>
        <TextInput
          style={[styles.input, fokus && styles.inputFokus]}
          value={emri}
          onChangeText={setEmri}
          onFocus={() => {
            setFokus(true);
            revealSoon();
          }}
          onBlur={() => setFokus(false)}
          placeholder={tekstet.hyrja.emriShembull}
          placeholderTextColor="#8FA3AC"
          maxLength={40}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel={tekstet.hyrja.emri}
        />
      </View>

      <Text style={styles.label}>{tx.roli}</Text>
      <ZgjedhesiIRolit roli={roli} onZgjidh={setRoli} />

      {burimi === "demo" ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>
            {tx.demo}
          </Text>
        </View>
      ) : null}

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

      <Pressable
        style={[styles.primary, duke && styles.disabled]}
        onPress={vazhdo}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.primaryText}>{eParia ? tx.vazhdo : tx.ruaj}</Text>
            <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.3} />
          </>
        )}
      </Pressable>

      {eParia ? <DilButon /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  fusha: { gap: 8 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700 },
  input: {
    height: 56,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  shenim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  dilText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
  bosh: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 4, borderWidth: 1, borderColor: "#E3EAF0" },
  boshTitle: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  boshText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
});
