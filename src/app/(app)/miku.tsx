import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { StatusiChip } from "@/components/StatusiChip";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { NGJYRA_E_YJEVE, Yjet } from "@/components/Yjet";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useVerifikimiIm } from "@/lib/admini";
import { useProfiliIPunes } from "@/lib/kontrata";
import { PJESA_E_MIKUT } from "@/lib/kushtet";
import { useDhenat } from "@/lib/dhenat";
import { useProfili } from "@/lib/profili";
import {
  PAGESAT,
  ditaRelative,
  fazaEVizites,
  pagesaEVizites,
  renditSipasFazes,
  shkallaEMiratimit,
  statistikatEPunes,
  vizitaERadhes,
  type FazaEPunes,
  type StatistikatEPunes,
} from "@/lib/puna";
import { useSesioni } from "@/lib/sesioni";
import { mesatarja, useVleresimetEMia, type BurimiIVleresimeve, type Vleresimi } from "@/lib/vleresimi";
import { LLOJET_E_VIZITES, dataMeOre, dataShkurt, titulliIVizites, type Vizita } from "@/lib/vizitat";

// A new Miku (no work profile yet) is taken to the first steps once per app session; after that
// the "Gati për punë" card leads there, so the Miku is never sent back again and again.
let fillimiUShfaq = false;

const SKEDAT: { vlera: FazaEPunes; emri: string }[] = [
  { vlera: "te_reja", emri: "Të reja" },
  { vlera: "aktive", emri: "Aktive" },
  { vlera: "te_kryera", emri: "Të kryera" },
];

const BOSH: Record<FazaEPunes, { ikona: IconName; titulli: string; teksti: string }> = {
  te_reja: {
    ikona: "list",
    titulli: "Nuk ka kërkesa të reja",
    teksti: "Kur një klient kërkon një vizitë, shfaqet këtu që ta pranosh.",
  },
  aktive: {
    ikona: "clock",
    titulli: "Asnjë detyrë për t'u kryer",
    teksti: "Kur pranon një kërkesë, ajo vjen këtu deri sa t'i dërgosh dëshmitë.",
  },
  te_kryera: {
    ikona: "check",
    titulli: "Ende asnjë vizitë e kryer",
    teksti: "Pasi t'i dërgosh dëshmitë, vizita vjen këtu me vendimin e klientit dhe pagesën.",
  },
};

// The Miku's home (design: Miku pranon detyrën): what they have earned, the next visit to go to,
// and the visits in three lists: new requests, their tasks still to do, and the done ones.
// Opening a request shows its details and the button to accept.
export default function KerkesatPerMiken() {
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;
  const { burimi: burimiProfilit, profili, cilesimet } = useProfili();
  const { vizitat, pronat, burimiVizitat, rifresko } = useDhenat();
  const demo = burimiVizitat === "demo" || burimiProfilit === "demo";
  const router = useRouter();
  const verifikimi = useVerifikimiIm();
  const puna = useProfiliIPunes();
  const paProfilPune = puna.gati && !puna.profili?.lloji;
  const profiliPlote = (profili?.emri ?? "").trim().length >= 2 && (cilesimet.telefoni ?? "") !== "";
  const vleresimet = useVleresimetEMia(!demo);

  // the new requests every verified Miku sees, and this Miku's own visits
  const temat = vizitat.filter((v) => fazaEVizites(v) === "te_reja" || (uid !== null && v.mikuId === uid));
  const statistikat = statistikatEPunes(temat, uid);
  const radhes = vizitaERadhes(temat, uid);
  const [zgjedhur, setZgjedhur] = useState<FazaEPunes | null>(null);
  // until the Miku picks a list: their tasks when they have any, else the new requests
  const skeda: FazaEPunes = zgjedhur ?? (statistikat.aktive > 0 ? "aktive" : "te_reja");
  const neListe = renditSipasFazes(
    temat.filter((v) => fazaEVizites(v) === skeda),
    skeda,
  );
  const numri: Record<FazaEPunes, number> = {
    te_reja: statistikat.teReja,
    aktive: statistikat.aktive,
    te_kryera: statistikat.teKryera,
  };
  const ngarkuar = burimiVizitat !== "duke_ngarkuar" && burimiVizitat !== "pa_lidhje";
  const emriIPrones = (v: Vizita) => pronat.find((p) => p.id === v.pronaId)?.emri;

  useEffect(() => {
    if (!paProfilPune || fillimiUShfaq) return;
    fillimiUShfaq = true;
    router.push("/miku-fillimi");
  }, [paProfilPune, router]);

  return (
    <EkraniMeHero
      kicker="MIKU"
      title="Kërkesat"
      subtitle={
        statistikat.teReja > 0 ? `${statistikat.teReja} të reja presin një Miku.` : "Vizitat që presin një Miku."
      }
    >
      {burimiVizitat === "duke_ngarkuar" ? <SkeletiIListes rreshta={3} /> : null}

      {burimiVizitat === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          titulli="Kërkesat nuk u ngarkuan"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void rifresko() }}
        />
      ) : null}

      {demo ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>
            Modalitet provë: shfaqen vetëm kërkesat e bëra në këtë telefon. Pas supabase/roli.sql shfaqen kërkesat e
            vërteta të klientëve.
          </Text>
        </View>
      ) : null}

      <GatiPerPune
        profiliPlote={profiliPlote}
        punaPlote={!!puna.profili?.lloji}
        punaNjohur={puna.gati}
        verifikuarAt={verifikimi.njohur ? verifikimi.verifikuarAt : null}
        verifikimiNjohur={verifikimi.njohur}
      />

      {ngarkuar ? (
        <PunaIme statistikat={statistikat} vleresimet={vleresimet.lista} burimiVleresimeve={vleresimet.burimi} />
      ) : null}

      {radhes ? <VizitaERadhes vizita={radhes} emriProna={emriIPrones(radhes)} /> : null}

      {ngarkuar ? (
        <>
          <View style={styles.skedat} accessibilityRole="tablist">
            {SKEDAT.map((s) => {
              const aktiv = skeda === s.vlera;
              return (
                <Pressable
                  key={s.vlera}
                  style={[styles.skeda, aktiv && styles.skedaAktive]}
                  onPress={() => setZgjedhur(s.vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                  accessibilityLabel={`${s.emri}: ${numri[s.vlera]}`}
                >
                  <Text style={[styles.skedaText, aktiv && styles.skedaTextAktive]}>
                    {s.emri} {numri[s.vlera]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh ikona={BOSH[skeda].ikona} titulli={BOSH[skeda].titulli} teksti={BOSH[skeda].teksti} />
          ) : null}
          {neListe.map((v) => (
            <Rreshti
              key={v.id}
              vizita={v}
              emriProna={emriIPrones(v)}
              vleresimi={vleresimet.lista.find((x) => x.vizitaId === v.id)}
            />
          ))}
        </>
      ) : null}
    </EkraniMeHero>
  );
}

// "Puna ime": what the Miku has earned (12 € per approved visit), what still waits for a
// decision, the visits done, how many reports the clients approved, and the clients' stars.
function PunaIme({
  statistikat: s,
  vleresimet,
  burimiVleresimeve,
}: {
  statistikat: StatistikatEPunes;
  vleresimet: Vleresimi[];
  burimiVleresimeve: BurimiIVleresimeve;
}) {
  const shkalla = shkallaEMiratimit(s);
  const mes = mesatarja(vleresimet);
  const qeliza: { etiketa: string; vlera: string; nen?: string }[] = [
    { etiketa: "Në pritje", vlera: `${s.nePritje} €`, nen: "Pret vendimin" },
    { etiketa: "Të kryera", vlera: String(s.teKryera), nen: s.teKryera === 1 ? "vizitë" : "vizita" },
    { etiketa: "Miratuar", vlera: shkalla ?? "–", nen: "pa kundërshtim" },
    {
      etiketa: "Vlerësimi",
      vlera: mes ?? "–",
      nen:
        burimiVleresimeve === "mungon"
          ? "Pas vleresimi.sql"
          : burimiVleresimeve !== "supabase"
            ? undefined
            : vleresimet.length === 0
              ? "Ende asnjë"
              : `nga ${vleresimet.length}`,
    },
  ];
  return (
    <View style={styles.puna} accessibilityRole="summary">
      <Text style={styles.punaKicker}>PUNA IME</Text>
      <View style={styles.punaKrye}>
        <View style={styles.flex}>
          <Text style={styles.punaShuma} accessibilityLabel={`${s.fituar} euro të fituara gjithsej`}>
            {s.fituar} €
          </Text>
          <Text style={styles.punaNen}>të fituara gjithsej</Text>
        </View>
        <View style={styles.punaMuaji}>
          <Text style={styles.punaMuajiVlera}>{s.fituarKeteMuaj} €</Text>
          <Text style={styles.punaMuajiEtiketa}>këtë muaj</Text>
        </View>
      </View>
      <View style={styles.punaRrjeta}>
        {qeliza.map((q) => (
          <View key={q.etiketa} style={styles.punaQeliza} accessible accessibilityLabel={`${q.etiketa}: ${q.vlera} ${q.nen ?? ""}`}>
            <Text style={styles.punaQelizaEtiketa}>{q.etiketa}</Text>
            <View style={styles.punaQelizaRresht}>
              {q.etiketa === "Vlerësimi" && mes ? <UrezaIcon name="star" size={16} color={NGJYRA_E_YJEVE} fill={NGJYRA_E_YJEVE} /> : null}
              <Text style={styles.punaQelizaVlera}>{q.vlera}</Text>
            </View>
            {q.nen ? <Text style={styles.punaQelizaNen}>{q.nen}</Text> : null}
          </View>
        ))}
      </View>
      {s.sipasVendimit > 0 ? (
        <Text style={styles.punaShenim}>
          {s.sipasVendimit} {s.sipasVendimit === 1 ? "vizitë paguhet" : "vizita paguhen"} sipas vendimit të adminit.
        </Text>
      ) : null}
      <Text style={styles.punaShenim}>
        {PJESA_E_MIKUT} € për çdo vizitë të miratuar. Në prototip pagesa bëhet ende jashtë aplikacionit.
      </Text>
    </View>
  );
}

// The next visit to go to, with the one button that matters now.
function VizitaERadhes({ vizita, emriProna }: { vizita: Vizita; emriProna?: string }) {
  const router = useRouter();
  const neTerren = vizita.statusi === "vizita";
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === vizita.lloji)?.icon ?? "home";
  return (
    <View style={styles.radhes}>
      <View style={styles.radhesKrye}>
        <Text style={styles.radhesKicker}>{neTerren ? "JE NË TERREN" : "VIZITA E RADHËS"}</Text>
        <Text style={styles.radhesDita}>
          {ditaRelative(vizita.data)} · {dataShkurt(vizita.data)}
        </Text>
      </View>
      <View style={styles.radhesTrupi}>
        <View style={styles.radhesIkona}>
          <UrezaIcon name={ikona} size={24} color={colors.white} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.radhesTitulli}>{titulliIVizites(vizita.lloji)}</Text>
          <Text style={styles.radhesNen}>{emriProna ?? "Prona"}</Text>
        </View>
      </View>
      <Pressable
        style={({ pressed }) => [styles.radhesButon, pressed && styles.shtypur]}
        onPress={() =>
          neTerren
            ? router.push({ pathname: "/deshmia/[id]", params: { id: vizita.id } })
            : router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })
        }
        accessibilityRole="button"
      >
        <Text style={styles.radhesButonText}>{neTerren ? "Vazhdo me dëshmitë" : "Hape detyrën"}</Text>
        <UrezaIcon name="arrow" size={18} color={colors.petrol} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

// "Gati për punë": the three things a Miku needs before taking visits, as rows with an icon, a
// word and an arrow to where each is done. When all three are done, it shrinks to one badge.
function GatiPerPune({
  profiliPlote,
  punaPlote,
  punaNjohur,
  verifikuarAt,
  verifikimiNjohur,
}: {
  profiliPlote: boolean;
  punaPlote: boolean;
  punaNjohur: boolean;
  verifikuarAt: string | null;
  verifikimiNjohur: boolean;
}) {
  const router = useRouter();
  const verifikuar = verifikuarAt !== null;

  if (profiliPlote && punaPlote && verifikuar) {
    return (
      <View
        style={styles.gatiShenja}
        accessible
        accessibilityLabel={`I verifikuar nga ekipi i Urëzës që më ${dataMeOre(verifikuarAt)}. Gati për punë.`}
      >
        <UrezaIcon name="shield" size={16} color={colors.ok} strokeWidth={2.4} />
        <Text style={styles.gatiShenjaTeksti}>I verifikuar · gati për punë</Text>
      </View>
    );
  }

  const rreshtat: { ikona: IconName; titulli: string; gjendja: "po" | "jo" | "pret"; teksti: string; shko: () => void }[] = [
    {
      ikona: "user",
      titulli: "Profili",
      gjendja: profiliPlote ? "po" : "jo",
      teksti: profiliPlote ? "Emri dhe telefoni" : "Shto emrin dhe telefonin",
      shko: () => router.push("/miku-fillimi"),
    },
    {
      ikona: "doc",
      titulli: "Lloji i punës",
      gjendja: punaPlote ? "po" : "jo",
      teksti: punaPlote ? "Del në çdo kontratë" : punaNjohur ? "Kompani, individ, student ose mjeshtër" : "Po ngarkohet",
      shko: () => router.push(punaPlote ? "/profili" : "/miku-fillimi"),
    },
    {
      ikona: "shield",
      titulli: "Verifikimi",
      gjendja: verifikuar ? "po" : "pret",
      teksti: verifikuar
        ? "Nga ekipi i Urëzës"
        : verifikimiNjohur
          ? "Ekipi të thërret dhe të verifikon"
          : "Po kontrollohet",
      shko: () => router.push("/miku-fillimi"),
    },
  ];
  const sa = rreshtat.filter((r) => r.gjendja === "po").length;

  return (
    <View style={styles.gati}>
      <View style={styles.gatiKrye}>
        <Text style={styles.gatiTitulli} accessibilityRole="header">
          Gati për punë
        </Text>
        <Text style={styles.gatiNumri}>{sa} nga 3</Text>
      </View>
      {rreshtat.map((r, i) => {
        const pamja =
          r.gjendja === "po"
            ? { ikona: "check" as const, fg: colors.ok, bg: colors.okBg, fjala: "Gati" }
            : r.gjendja === "pret"
              ? { ikona: "clock" as const, fg: colors.kujdes, bg: colors.kujdesBg, fjala: "Në pritje" }
              : { ikona: "warning" as const, fg: colors.kujdes, bg: colors.kujdesBg, fjala: "Mungon" };
        return (
          <Pressable
            key={r.titulli}
            onPress={r.shko}
            style={({ pressed }) => [styles.gatiRresht, i > 0 && styles.gatiNdarje, pressed && styles.shtypur]}
            accessibilityRole="button"
            accessibilityLabel={`${r.titulli}: ${pamja.fjala}. ${r.teksti}`}
          >
            <View style={styles.gatiIkona}>
              <UrezaIcon name={r.ikona} size={20} color={colors.petrol} strokeWidth={2.2} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.gatiRreshtTitulli}>{r.titulli}</Text>
              <Text style={styles.gatiRreshtTeksti}>{r.teksti}</Text>
            </View>
            <View style={[styles.gatiChip, { backgroundColor: pamja.bg }]}>
              <UrezaIcon name={pamja.ikona} size={13} color={pamja.fg} strokeWidth={2.6} />
              <Text style={[styles.gatiChipTeksti, { color: pamja.fg }]}>{pamja.fjala}</Text>
            </View>
            <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Rreshti({ vizita, emriProna, vleresimi }: { vizita: Vizita; emriProna?: string; vleresimi?: Vleresimi }) {
  const router = useRouter();
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === vizita.lloji)?.icon ?? "home";
  const pagesa = pagesaEVizites(vizita);
  const pamja = pagesa ? PAGESAT[pagesa] : null;
  const ngjyrat = {
    ok: { fg: colors.ok, bg: colors.okBg },
    kujdes: { fg: colors.kujdes, bg: colors.kujdesBg },
    petrol: { fg: colors.petrol, bg: colors.ikonaBg },
    gabim: { fg: colors.error, bg: colors.errorBg },
  };
  return (
    <Pressable
      style={({ pressed }) => [styles.rreshti, pressed && styles.shtypur]}
      onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${titulliIVizites(vizita.lloji)}, ${emriProna ?? "Prona"}, ${dataShkurt(vizita.data)}${pamja ? `, ${pamja.emri}` : ""}${vleresimi ? `, ${vleresimi.yjet} nga 5 yje` : ""}`}
    >
      <View style={styles.ikona}>
        <UrezaIcon name={ikona} size={24} color={colors.petrol} />
      </View>
      <View style={styles.tekst}>
        <Text style={styles.titulli}>{titulliIVizites(vizita.lloji)}</Text>
        <Text style={styles.nen}>
          {emriProna ?? "Prona"} · {dataShkurt(vizita.data)}
          {fazaEVizites(vizita) !== "te_kryera" ? ` · ${ditaRelative(vizita.data)}` : ""}
        </Text>
        <Text style={styles.udhezime} numberOfLines={2}>
          {vizita.udhezime}
        </Text>
        <View style={styles.chipat}>
          <StatusiChip statusi={vizita.statusi} />
          {pamja && pagesa ? (
            <View style={[styles.pagesaChip, { backgroundColor: ngjyrat[pamja.ngjyra].bg }]}>
              <UrezaIcon name={pamja.ikona} size={13} color={ngjyrat[pamja.ngjyra].fg} strokeWidth={2.6} />
              <Text style={[styles.pagesaChipText, { color: ngjyrat[pamja.ngjyra].fg }]}>{pamja.emri}</Text>
            </View>
          ) : null}
        </View>
        {vleresimi ? (
          <View style={styles.vleresimi}>
            <Yjet vlera={vleresimi.yjet} madhesia={15} />
            {vleresimi.komenti ? (
              <Text style={styles.komenti} numberOfLines={3}>
                “{vleresimi.komenti}”
              </Text>
            ) : null}
          </View>
        ) : null}
        {vizita.shqyrtuarAt && vizita.statusi === "kundershtuar" ? (
          <Text style={styles.nen}>Admini vendosi më {dataMeOre(vizita.shqyrtuarAt)}.</Text>
        ) : null}
      </View>
      <View style={styles.shigjeta}>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85 },
  gati: { backgroundColor: colors.white, borderRadius: rrezja.karta, paddingHorizontal: 14, paddingVertical: 12, ...hija.karta },
  gatiKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 6 },
  gatiTitulli: { color: colors.ink, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  gatiNumri: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w700 },
  gatiRresht: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  gatiNdarje: { borderTopWidth: 1, borderTopColor: colors.background },
  gatiIkona: {
    width: 38,
    height: 38,
    borderRadius: rrezja.ikona,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  gatiRreshtTitulli: { color: colors.ink, fontSize: 15, lineHeight: 20, fontFamily: font.w800 },
  gatiRreshtTeksti: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  gatiChip: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 8, borderRadius: 13 },
  gatiChipTeksti: { fontSize: 12, fontFamily: font.w800 },
  gatiShenja: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.okBg,
  },
  gatiShenjaTeksti: { color: colors.ok, fontSize: 13, fontFamily: font.w800 },
  skedat: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: "#E3EAF0" },
  skeda: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  skedaAktive: { backgroundColor: colors.white },
  skedaText: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w700, textAlign: "center" },
  skedaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  puna: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 12, ...hija.karta },
  punaKicker: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1, fontFamily: font.w800 },
  punaKrye: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  punaShuma: { color: colors.ink, fontSize: 34, lineHeight: 40, fontFamily: font.w800 },
  punaNen: { color: colors.textSecondary, fontSize: 13, fontFamily: font.w600 },
  punaMuaji: { alignItems: "flex-end", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.okBg },
  punaMuajiVlera: { color: colors.ok, fontSize: 18, lineHeight: 22, fontFamily: font.w800 },
  punaMuajiEtiketa: { color: colors.ok, fontSize: 12, fontFamily: font.w700 },
  punaRrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  punaQeliza: { flexBasis: "47%", flexGrow: 1, padding: 10, borderRadius: 12, backgroundColor: colors.background, gap: 2 },
  punaQelizaEtiketa: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  punaQelizaRresht: { flexDirection: "row", alignItems: "center", gap: 4 },
  punaQelizaVlera: { color: colors.ink, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  punaQelizaNen: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w500 },
  punaShenim: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
  radhes: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 16, gap: 12 },
  radhesKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  radhesKicker: { color: colors.mint, fontSize: 12, letterSpacing: 1, fontFamily: font.w800 },
  radhesDita: { color: colors.onHeroText, fontSize: 13, fontFamily: font.w700 },
  radhesTrupi: { flexDirection: "row", alignItems: "center", gap: 12 },
  radhesIkona: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  radhesTitulli: { color: colors.white, fontSize: 18, lineHeight: 24, fontFamily: font.w800 },
  radhesNen: { color: colors.onHeroText, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  radhesButon: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  radhesButonText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pagesaChip: { flexDirection: "row", alignItems: "center", gap: 4, height: 26, paddingHorizontal: 8, borderRadius: 13 },
  pagesaChipText: { fontSize: 12, fontFamily: font.w800 },
  vleresimi: { gap: 4, paddingTop: 2 },
  komenti: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  shenim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  rreshti: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E3EAF0",
    padding: 14,
  },
  ikona: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  tekst: { flex: 1, gap: 4 },
  shigjeta: { alignSelf: "center" },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  udhezime: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
});
