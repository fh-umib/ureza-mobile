import { useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { gabimi, useTekstet } from "@/i18n";
import type { Prona } from "@/lib/pronat";
import { gabimiITelefonit, kufizoTelefonin, pastroTelefonin } from "@/lib/telefoni";
import {
  KUFIJTE_E_SHPENZIMIT,
  UDHEZIMET_BOSH,
  kaUdhezime,
  duketSiKod,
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
  const tx = useTekstet().udhezimetFleta;
  return (
    <FletaModale hapur={prona !== null} mbyll={mbyll} titulli={tx.titulli}>
      {prona ? <Forma key={prona.id} prona={prona} mbyll={mbyll} /> : null}
    </FletaModale>
  );
}

function Forma({ prona, mbyll }: { prona: Prona; mbyll: () => void }) {
  const tekstet = useTekstet();
  const gjendja = useUdhezimet(prona.id);
  if (gjendja.burimi === "duke_ngarkuar") return <ActivityIndicator color={colors.petrol} />;
  if (gjendja.burimi !== "ok") {
    return (
      <View style={styles.gabimKuti} accessibilityRole="alert">
        <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
        <Text style={styles.gabim}>{gabimi(tekstet, gjendja.mesazh)}</Text>
      </View>
    );
  }
  return <Fushat prona={prona} fillimi={gjendja.udhezimet ?? UDHEZIMET_BOSH} mbyll={mbyll} />;
}

function Fushat({ prona, fillimi, mbyll }: { prona: Prona; fillimi: UdhezimetEPrones; mbyll: () => void }) {
  const toast = useToast();
  const tekstet = useTekstet();
  const tx = tekstet.udhezimetFleta;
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
      setGabim(gabimi(tekstet, g));
      return;
    }
    toast.sukses(tx.uRuajten);
    mbyll();
  }

  return (
    <>
      <View style={styles.hyrja}>
        <UrezaIcon name="shield" size={16} color={colors.petrol} strokeWidth={2.4} />
        <Text style={[styles.tekst, styles.flex]}>
          {tx.hyrja(prona.emri)}
        </Text>
      </View>

      <Seksioni ikona="key" titulli={tx.celesiTitulli} />
      <TextInput
        style={styles.input}
        value={u.celesi}
        onChangeText={(t) => ndrysho({ celesi: t })}
        placeholder={tx.celesiShembull}
        placeholderTextColor="#8FA3AC"
        maxLength={120}
        accessibilityLabel={tx.celesiEtiketa}
      />

      <Seksioni ikona="phone" titulli={tx.kontaktiTitulli} />
      <View style={styles.rresht}>
        <TextInput
          style={[styles.input, styles.flex]}
          value={u.kontaktiEmri}
          onChangeText={(t) => ndrysho({ kontaktiEmri: t })}
          placeholder={tx.emri}
          placeholderTextColor="#8FA3AC"
          maxLength={60}
          accessibilityLabel={tx.kontaktiEmri}
        />
        <TextInput
          style={[styles.input, styles.flex]}
          value={u.kontaktiTelefoni}
          onChangeText={(t) => ndrysho({ kontaktiTelefoni: kufizoTelefonin(t) })}
          onBlur={() => {
            if (!gabimiITelefonit(u.kontaktiTelefoni)) ndrysho({ kontaktiTelefoni: pastroTelefonin(u.kontaktiTelefoni) });
          }}
          placeholder="+383 …"
          placeholderTextColor="#8FA3AC"
          keyboardType="phone-pad"
          accessibilityLabel={tx.kontaktiTelefoni}
        />
      </View>

      <Seksioni ikona="bolt" titulli={tx.mjeshtriTitulli} />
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
              accessibilityLabel={k === 0 ? tx.pyetSePari : tx.deriNe(k)}
            >
              {k === 0 ? (
                <UrezaIcon name="phone" size={13} color={zgjedhur ? colors.petrol : colors.textSecondary} strokeWidth={2.4} />
              ) : null}
              <Text style={[styles.kufiriTeksti, zgjedhur && styles.kufiriTekstiZgjedhur]}>{k === 0 ? tx.pyet : `${k} €`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.nen}>{tx.shpenzimi(u.shpenzimiMax)} {tx.mikuNukPaguan}</Text>

      <Seksioni ikona="list" titulli={tx.shenimeTitulli} />
      <TextInput
        style={[styles.input, styles.inputMadh]}
        value={u.shenime}
        onChangeText={(t) => ndrysho({ shenime: t })}
        placeholder={tx.shenimeShembull}
        placeholderTextColor="#8FA3AC"
        multiline
        maxLength={300}
        textAlignVertical="top"
        accessibilityLabel={tx.shenimeTitulli}
      />

      {/* always in view; amber with a warning icon when something looks like a code */}
      <View style={[styles.shenim, kod && styles.shenimKujdes]} accessibilityLiveRegion="polite">
        <UrezaIcon name={kod ? "warning" : "shield"} size={18} color={kod ? colors.kujdes : colors.petrol} strokeWidth={2.4} />
        <Text style={[styles.shenimTekst, kod && { color: colors.kujdes, fontFamily: font.w700 }]}>
          {kod
            ? tx.kodKujdes
            : tx.kodRregulli}
        </Text>
      </View>

      {gabim ? (
        <View style={styles.gabimKuti} accessibilityRole="alert">
          <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
          <Text style={styles.gabim}>{gabim}</Text>
        </View>
      ) : null}

      <Butoni etiketa={tx.ruaj} ikonaMajtas="check" onPress={() => void ruaj()} duke={duke} />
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
  const tx = useTekstet().udhezimetFleta;
  const gjendja = useUdhezimet(pronaId);
  if (gjendja.burimi !== "ok") return null;
  const u = gjendja.udhezimet;
  if (!kaUdhezime(u) || !u) {
    if (!pronari) return null;
    return (
      <Pressable style={styles.karta} onPress={() => router.navigate("/pronat")} accessibilityRole="button">
        <View style={styles.krye}>
          <UrezaIcon name="key" size={20} color={colors.petrol} />
          <Text style={[styles.kartaTitulli, styles.flex]}>{tx.titulli}</Text>
          <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
        </View>
        <Text style={styles.nen}>{tx.bosh}</Text>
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
          {tx.titulli}
        </Text>
      </View>
      {u.celesi ? <Pika ikona="key" etiketa={tx.celesi} tekst={u.celesi} /> : null}
      {u.kontaktiEmri ? (
        <Pressable
          style={({ pressed }) => [styles.thirr, pressed && styles.joAktiv]}
          onPress={() => void Linking.openURL(`tel:${u.kontaktiTelefoni.replace(/ /g, "")}`)}
          accessibilityRole="link"
          accessibilityLabel={tx.thirrEtiketa(u.kontaktiEmri, u.kontaktiTelefoni)}
        >
          <View style={styles.thirrIkona}>
            <UrezaIcon name="phone" size={18} color={colors.petrol} strokeWidth={2.4} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.thirrEtiketa}>{tx.urgjence}</Text>
            <Text style={styles.thirrEmri} numberOfLines={1}>
              {u.kontaktiEmri} · {u.kontaktiTelefoni}
            </Text>
          </View>
          <Text style={styles.thirrVeprimi}>{tx.thirr}</Text>
        </Pressable>
      ) : null}
      <Pika ikona="bolt" etiketa={tx.mjeshtri} tekst={tx.shpenzimi(u.shpenzimiMax)} />
      {u.shenime ? <Pika ikona="list" etiketa={tx.shenime} tekst={u.shenime} /> : null}
      {pronari ? (
        <Text style={styles.nen}>{tx.ndryshon}</Text>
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
  kartaTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  pika: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  pikaIkona: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  pikaEtiketa: { color: colors.textSecondary, fontSize: 12, letterSpacing: 0.4, fontFamily: font.w800 },
  pikaTeksti: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w500 },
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
  thirrEtiketa: { color: colors.petrol, fontSize: 12, letterSpacing: 0.6, fontFamily: font.w800 },
  thirrEmri: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
  thirrVeprimi: { color: colors.petrol, fontSize: 16, fontFamily: font.w800, paddingHorizontal: 6 },
  hyrja: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  tekst: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  seksioni: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  seksioniIkona: { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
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
  shenimTekst: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  gabimKuti: { flexDirection: "row", gap: 8, alignItems: "center", padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  joAktiv: { opacity: 0.6 },
});
