import { useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import type { Prona } from "@/lib/pronat";
import {
  KUFIJTE_E_SHPENZIMIT,
  UDHEZIMET_BOSH,
  kaUdhezime,
  duketSiKod,
  tekstiIShpenzimit,
  useUdhezimet,
  vendosUdhezimet,
  type UdhezimetEPrones,
} from "@/lib/udhezimet";

import { FletaModale } from "./FletaModale";
import { UrezaIcon } from "./UrezaIcon";
import { useToast } from "./ui/Toast";

// The owner's standing instructions for one property (src/lib/udhezimet.ts): the key, an
// emergency contact, how much a tradesperson may cost, and notes. Opened from "Udhëzimet" on a
// card in Pronat. A plain first look; the design is Tringa's issue.
export function UdhezimetFleta({ prona, mbyll }: { prona: Prona | null; mbyll: () => void }) {
  return (
    <FletaModale hapur={prona !== null} mbyll={mbyll} titulli="Udhëzimet e pronës">
      {prona ? <Forma key={prona.id} prona={prona} mbyll={mbyll} /> : null}
    </FletaModale>
  );
}

function Forma({ prona, mbyll }: { prona: Prona; mbyll: () => void }) {
  const gjendja = useUdhezimet(prona.id);
  if (gjendja.burimi === "duke_ngarkuar") return <ActivityIndicator color={colors.petrol} />;
  if (gjendja.burimi !== "ok") {
    return (
      <View style={styles.gabimKuti} accessibilityRole="alert">
        <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
        <Text style={styles.gabim}>{gjendja.mesazh}</Text>
      </View>
    );
  }
  return <Fushat prona={prona} fillimi={gjendja.udhezimet ?? UDHEZIMET_BOSH} mbyll={mbyll} />;
}

function Fushat({ prona, fillimi, mbyll }: { prona: Prona; fillimi: UdhezimetEPrones; mbyll: () => void }) {
  const toast = useToast();
  const [u, setU] = useState<UdhezimetEPrones>(fillimi);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const ndrysho = (pjesa: Partial<UdhezimetEPrones>) => setU((x) => ({ ...x, ...pjesa }));
  const kod = duketSiKod(u.celesi) || duketSiKod(u.shenime);

  async function ruaj() {
    if (duke) return;
    setDuke(true);
    setGabim(null);
    const g = await vendosUdhezimet(prona.id, u);
    setDuke(false);
    if (g) {
      setGabim(g);
      return;
    }
    toast.sukses("Udhëzimet u ruajtën.");
    mbyll();
  }

  return (
    <>
      <Text style={styles.tekst}>
        Shkruaji një herë për {prona.emri}. I sheh vetëm Miku që e pranon vizitën, dhe vetëm derisa vizita të mbyllet.
      </Text>

      <Text style={styles.label}>Kush e ka çelësin, ose si hyn Miku</Text>
      <TextInput
        style={styles.input}
        value={u.celesi}
        onChangeText={(t) => ndrysho({ celesi: t })}
        placeholder="p.sh. Çelësin e ka fqinji në shtëpinë ngjitur"
        placeholderTextColor="#8FA3AC"
        maxLength={120}
        accessibilityLabel="Kush e ka çelësin"
      />

      <Text style={styles.label}>Kontakti për urgjencë në Kosovë</Text>
      <View style={styles.rresht}>
        <TextInput
          style={[styles.input, styles.flex]}
          value={u.kontaktiEmri}
          onChangeText={(t) => ndrysho({ kontaktiEmri: t })}
          placeholder="Emri"
          placeholderTextColor="#8FA3AC"
          maxLength={60}
          accessibilityLabel="Emri i kontaktit për urgjencë"
        />
        <TextInput
          style={[styles.input, styles.flex]}
          value={u.kontaktiTelefoni}
          onChangeText={(t) => ndrysho({ kontaktiTelefoni: t })}
          placeholder="+383 …"
          placeholderTextColor="#8FA3AC"
          keyboardType="phone-pad"
          maxLength={20}
          accessibilityLabel="Telefoni i kontaktit për urgjencë"
        />
      </View>

      <Text style={styles.label}>Nëse duhet një mjeshtër në urgjencë</Text>
      <View style={styles.rresht}>
        {KUFIJTE_E_SHPENZIMIT.map((k) => {
          const zgjedhur = u.shpenzimiMax === k;
          return (
            <Pressable
              key={k}
              onPress={() => ndrysho({ shpenzimiMax: k })}
              style={[styles.chip, zgjedhur && styles.chipZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={k === 0 ? "Më pyet së pari" : `Deri në ${k} euro`}
            >
              <Text style={[styles.chipTeksti, zgjedhur && styles.chipTekstiZgjedhur]}>{k === 0 ? "Më pyet" : `${k} €`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.nen}>{tekstiIShpenzimit(u.shpenzimiMax)}. Miku nuk paguan dhe nuk riparon vetë.</Text>

      <Text style={styles.label}>Shënime të tjera</Text>
      <TextInput
        style={[styles.input, styles.inputMadh]}
        value={u.shenime}
        onChangeText={(t) => ndrysho({ shenime: t })}
        placeholder="p.sh. Uji mbyllet te bodrumi, majtas pas derës"
        placeholderTextColor="#8FA3AC"
        multiline
        maxLength={300}
        textAlignVertical="top"
        accessibilityLabel="Shënime të tjera"
      />

      <View style={[styles.shenim, kod && styles.shenimKujdes]}>
        <UrezaIcon name="shield" size={18} color={kod ? colors.kujdes : colors.petrol} strokeWidth={2.2} />
        <Text style={styles.shenimTekst}>
          {kod
            ? "Duket si një kod ose fjalëkalim. Mos i shkruaj këtu: jepja Mikut drejtpërdrejt dhe ndërroje pas vizitës."
            : "Mos shkruaj kode dere, PIN ose fjalëkalime. Nëse Miku ka nevojë për një kod, jepja drejtpërdrejt dhe ndërroje pas vizitës."}
        </Text>
      </View>

      {gabim ? (
        <View style={styles.gabimKuti} accessibilityRole="alert">
          <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
          <Text style={styles.gabim}>{gabim}</Text>
        </View>
      ) : null}

      <Pressable style={[styles.primary, duke && styles.joAktiv]} onPress={() => void ruaj()} disabled={duke} accessibilityRole="button">
        {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryTeksti}>Ruaj udhëzimet</Text>}
      </Pressable>
    </>
  );
}

// The instructions on a visit: for the Miku of an accepted visit (the key, whom to call, the
// spending limit), and for the owner as a reminder of what the Miku reads. Hidden when there is
// nothing to show (or the SQL file was not run).
export function KartaEUdhezimeve({ pronaId, pronari }: { pronaId: string; pronari: boolean }) {
  const router = useRouter();
  const gjendja = useUdhezimet(pronaId);
  if (gjendja.burimi !== "ok") return null;
  const u = gjendja.udhezimet;
  if (!kaUdhezime(u) || !u) {
    if (!pronari) return null;
    return (
      <Pressable style={styles.karta} onPress={() => router.navigate("/pronat")} accessibilityRole="button">
        <View style={styles.krye}>
          <UrezaIcon name="key" size={20} color={colors.petrol} />
          <Text style={[styles.kartaTitulli, styles.flex]}>Udhëzimet e pronës</Text>
          <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
        </View>
        <Text style={styles.nen}>Shkruaj te Pronat kush e ka çelësin dhe kë të thërrasë Miku në urgjencë.</Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <UrezaIcon name="key" size={20} color={colors.petrol} />
        <Text style={[styles.kartaTitulli, styles.flex]}>Udhëzimet e pronës</Text>
      </View>
      {u.celesi ? <Pika ikona="key" tekst={u.celesi} /> : null}
      {u.kontaktiEmri ? (
        <Pressable
          style={styles.pika}
          onPress={() => void Linking.openURL(`tel:${u.kontaktiTelefoni.replace(/ /g, "")}`)}
          accessibilityRole="link"
          accessibilityLabel={`Thirr ${u.kontaktiEmri}`}
        >
          <UrezaIcon name="phone" size={16} color={colors.petrol} strokeWidth={2.3} />
          <Text style={[styles.pikaTeksti, styles.lidhje]}>
            Urgjencë: {u.kontaktiEmri}, {u.kontaktiTelefoni}
          </Text>
        </Pressable>
      ) : null}
      <Pika ikona="warning" tekst={`${tekstiIShpenzimit(u.shpenzimiMax)}.`} />
      {u.shenime ? <Pika ikona="list" tekst={u.shenime} /> : null}
      {pronari ? <Text style={styles.nen}>I ndryshon te Pronat. Miku i sheh vetëm derisa vizita të mbyllet.</Text> : null}
    </View>
  );
}

function Pika({ ikona, tekst }: { ikona: "key" | "warning" | "list"; tekst: string }) {
  return (
    <View style={styles.pika}>
      <UrezaIcon name={ikona} size={16} color={colors.petrol} strokeWidth={2.3} />
      <Text style={styles.pikaTeksti}>{tekst}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 10, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kartaTitulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  pika: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  pikaTeksti: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w500 },
  lidhje: { color: colors.petrol, fontFamily: font.w700 },
  tekst: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: font.w500 },
  label: { color: colors.ink, fontSize: 15, lineHeight: 20, fontFamily: font.w700, marginTop: 4 },
  nen: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  rresht: { flexDirection: "row", gap: 8 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputMadh: { minHeight: 84, paddingTop: 12, paddingBottom: 12 },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  chipZgjedhur: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  chipTeksti: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  chipTekstiZgjedhur: { color: colors.white },
  shenim: { flexDirection: "row", gap: 10, padding: 12, borderRadius: rrezja.karta, backgroundColor: colors.ikonaBg },
  shenimKujdes: { backgroundColor: colors.kujdesBg },
  shenimTekst: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19, fontFamily: font.w500 },
  gabimKuti: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: { height: 54, borderRadius: 27, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },
  primaryTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  joAktiv: { opacity: 0.6 },
});
