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
import { UrezaIcon, type IconName } from "./UrezaIcon";
import { Butoni } from "./ui/Butoni";
import { useToast } from "./ui/Toast";

// The owner's standing instructions for one property (src/lib/udhezimet.ts): the key, an
// emergency contact, how much a tradesperson may cost, and notes. Opened from "Udhëzimet" on a
// card in Pronat. Four short sections with an icon each; the box that warns against codes always
// stays in view, and turns amber with a warning as soon as something looks like a code.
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
      <View style={styles.hyrja}>
        <UrezaIcon name="shield" size={16} color={colors.petrol} strokeWidth={2.4} />
        <Text style={[styles.tekst, styles.flex]}>
          Shkruaji një herë për {prona.emri}. I sheh vetëm Miku që e pranon vizitën, dhe vetëm derisa vizita të mbyllet.
        </Text>
      </View>

      <Seksioni ikona="key" titulli="Kush e ka çelësin, ose si hyn Miku" />
      <TextInput
        style={styles.input}
        value={u.celesi}
        onChangeText={(t) => ndrysho({ celesi: t })}
        placeholder="p.sh. Çelësin e ka fqinji në shtëpinë ngjitur"
        placeholderTextColor="#8FA3AC"
        maxLength={120}
        accessibilityLabel="Kush e ka çelësin"
      />

      <Seksioni ikona="phone" titulli="Kontakti për urgjencë në Kosovë" />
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

      <Seksioni ikona="bolt" titulli="Nëse duhet një mjeshtër në urgjencë" />
      <View style={styles.kufijte} accessibilityRole="radiogroup">
        {KUFIJTE_E_SHPENZIMIT.map((k) => {
          const zgjedhur = u.shpenzimiMax === k;
          return (
            <Pressable
              key={k}
              onPress={() => ndrysho({ shpenzimiMax: k })}
              style={[styles.kufiri, zgjedhur && styles.kufiriZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={k === 0 ? "Më pyet së pari" : `Deri në ${k} euro`}
            >
              {k === 0 ? (
                <UrezaIcon name="phone" size={13} color={zgjedhur ? colors.petrol : colors.textSecondary} strokeWidth={2.4} />
              ) : null}
              <Text style={[styles.kufiriTeksti, zgjedhur && styles.kufiriTekstiZgjedhur]}>{k === 0 ? "Më pyet" : `${k} €`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.nen}>{tekstiIShpenzimit(u.shpenzimiMax)}. Miku nuk paguan dhe nuk riparon vetë.</Text>

      <Seksioni ikona="list" titulli="Shënime të tjera" />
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

      {/* always in view; amber with a warning icon when something looks like a code */}
      <View style={[styles.shenim, kod && styles.shenimKujdes]} accessibilityLiveRegion="polite">
        <UrezaIcon name={kod ? "warning" : "shield"} size={18} color={kod ? colors.kujdes : colors.petrol} strokeWidth={2.4} />
        <Text style={[styles.shenimTekst, kod && { color: colors.kujdes, fontFamily: font.w700 }]}>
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

      <Butoni etiketa="Ruaj udhëzimet" ikonaMajtas="check" onPress={() => void ruaj()} duke={duke} />
    </>
  );
}

function Seksioni({ ikona, titulli }: { ikona: IconName; titulli: string }) {
  return (
    <View style={styles.seksioni}>
      <View style={styles.seksioniIkona}>
        <UrezaIcon name={ikona} size={14} color={colors.petrol} strokeWidth={2.4} />
      </View>
      <Text style={styles.label}>{titulli}</Text>
    </View>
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
        <View style={styles.kryeIkona}>
          <UrezaIcon name="key" size={18} color={colors.petrol} strokeWidth={2.3} />
        </View>
        <Text style={[styles.kartaTitulli, styles.flex]} accessibilityRole="header">
          Udhëzimet e pronës
        </Text>
      </View>
      {u.celesi ? <Pika ikona="key" etiketa="Çelësi" tekst={u.celesi} /> : null}
      {u.kontaktiEmri ? (
        <Pressable
          style={({ pressed }) => [styles.thirr, pressed && styles.joAktiv]}
          onPress={() => void Linking.openURL(`tel:${u.kontaktiTelefoni.replace(/ /g, "")}`)}
          accessibilityRole="link"
          accessibilityLabel={`Thirr ${u.kontaktiEmri}, kontakti për urgjencë, ${u.kontaktiTelefoni}`}
        >
          <View style={styles.thirrIkona}>
            <UrezaIcon name="phone" size={18} color={colors.petrol} strokeWidth={2.4} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.thirrEtiketa}>URGJENCË</Text>
            <Text style={styles.thirrEmri} numberOfLines={1}>
              {u.kontaktiEmri} · {u.kontaktiTelefoni}
            </Text>
          </View>
          <Text style={styles.thirrVeprimi}>Thirr</Text>
        </Pressable>
      ) : null}
      <Pika ikona="bolt" etiketa="Mjeshtri" tekst={`${tekstiIShpenzimit(u.shpenzimiMax)}.`} />
      {u.shenime ? <Pika ikona="list" etiketa="Shënime" tekst={u.shenime} /> : null}
      {pronari ? (
        <Text style={styles.nen}>I ndryshon te Pronat. Miku i sheh vetëm derisa vizita të mbyllet.</Text>
      ) : null}
    </View>
  );
}

function Pika({ ikona, etiketa, tekst }: { ikona: IconName; etiketa: string; tekst: string }) {
  return (
    <View style={styles.pika} accessible accessibilityLabel={`${etiketa}: ${tekst}`}>
      <View style={styles.pikaIkona}>
        <UrezaIcon name={ikona} size={15} color={colors.petrol} strokeWidth={2.3} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.pikaEtiketa}>{etiketa}</Text>
        <Text style={styles.pikaTeksti}>{tekst}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 12, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  kartaTitulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  pika: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  pikaIkona: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  pikaEtiketa: { color: colors.textSecondary, fontSize: 11, letterSpacing: 0.4, fontFamily: font.w800 },
  pikaTeksti: { color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w500 },
  thirr: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    padding: 10,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: colors.ikonaBg,
  },
  thirrIkona: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  thirrEtiketa: { color: colors.petrol, fontSize: 11, letterSpacing: 0.6, fontFamily: font.w800 },
  thirrEmri: { color: colors.ink, fontSize: 15, fontFamily: font.w700 },
  thirrVeprimi: { color: colors.petrol, fontSize: 15, fontFamily: font.w800, paddingHorizontal: 6 },
  hyrja: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  tekst: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  seksioni: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  seksioniIkona: { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 20, fontFamily: font.w800 },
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
  kufijte: { flexDirection: "row", gap: 4, padding: 4, borderRadius: rrezja.butoni, backgroundColor: "#E3EAF0" },
  kufiri: { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  kufiriZgjedhur: { backgroundColor: colors.white, ...hija.karta },
  kufiriTeksti: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  kufiriTekstiZgjedhur: { color: colors.petrol, fontFamily: font.w800 },
  shenim: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.ikonaBg },
  shenimKujdes: { backgroundColor: colors.kujdesBg, borderWidth: 1.5, borderColor: colors.amber },
  shenimTekst: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19, fontFamily: font.w500 },
  gabimKuti: { flexDirection: "row", gap: 8, alignItems: "center", padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  joAktiv: { opacity: 0.6 },
});
