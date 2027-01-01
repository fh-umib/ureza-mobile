import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { MesazheTeReja } from "@/components/Biseda";
import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEShtepise } from "@/components/FotoEPrones";
import { StatusiChip } from "@/components/StatusiChip";
import { PikaEGjalle } from "@/components/VizitaBesimi";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { NGJYRA_E_YJEVE, Yjet } from "@/components/Yjet";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { dataMeOre, dataShkurt, ditaRelative, useTekstet } from "@/i18n";
import { useVerifikimiIm } from "@/lib/admini";
import { useProfiliIPunes } from "@/lib/kontrata";
import { PJESA_E_MIKUT, PJESA_E_MIKUT_E_PARE, PJESA_E_MIKUT_URGJENT, pjesaEMikut } from "@/lib/kushtet";
import { useDhenat } from "@/lib/dhenat";
import { useProfili } from "@/lib/profili";
import type { Prona } from "@/lib/pronat";
import {
  pamjaEPageses,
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
import { LLOJET_E_VIZITES, dataNeTekst, type Vizita } from "@/lib/vizitat";

// A new Miku (no work profile yet) is taken to the first steps once per app session; after that
// the "Gati për punë" card leads there, so the Miku is never sent back again and again.
let fillimiUShfaq = false;

const SKEDAT: FazaEPunes[] = ["te_reja", "aktive", "te_kryera"];

const BOSH: Record<FazaEPunes, { ikona: IconName; anash: [IconName, IconName] }> = {
  te_reja: { ikona: "list", anash: ["pin", "bell"] },
  aktive: { ikona: "clock", anash: ["camera", "pin"] },
  te_kryera: { ikona: "check", anash: ["star", "doc"] },
};

// The empty-list drawing: the list's icon in a big circle, two small ones beside it.
function IlustrimiBosh({ ikona, anash }: { ikona: IconName; anash: [IconName, IconName] }) {
  return (
    <View style={styles.ilustrim} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.ilustrimHalo} />
      <View style={styles.ilustrimQendra}>
        <UrezaIcon name={ikona} size={34} color={colors.petrol} strokeWidth={2} />
      </View>
      <View style={[styles.ilustrimAnash, styles.ilustrimMajtas]}>
        <UrezaIcon name={anash[0]} size={16} color={colors.teal} strokeWidth={2.2} />
      </View>
      <View style={[styles.ilustrimAnash, styles.ilustrimDjathtas]}>
        <UrezaIcon name={anash[1]} size={16} color={colors.kujdes} strokeWidth={2.2} />
      </View>
    </View>
  );
}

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
  const t = useTekstet();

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
      kicker={t.miku.kicker}
      title={t.miku.titulli}
      subtitle={t.miku.nentitulli(statistikat.teReja)}
    >
      <MesazheTeReja />

      {burimiVizitat === "duke_ngarkuar" ? <SkeletiIListes rreshta={3} /> : null}

      {burimiVizitat === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          titulli={t.miku.paLidhjeTitulli}
          teksti={t.miku.paLidhjeTeksti}
          veprimi={{ etiketa: t.paLidhje.provo, onPress: () => void rifresko() }}
        />
      ) : null}

      {demo ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>{t.miku.demo}</Text>
        </View>
      ) : null}

      {radhes ? <VizitaERadhes vizita={radhes} prona={pronat.find((p) => p.id === radhes.pronaId)} /> : null}

      <GatiPerPune
        profiliPlote={profiliPlote}
        punaPlote={!!puna.profili?.lloji}
        punaNjohur={puna.gati}
        verifikuarAt={verifikimi.njohur ? verifikimi.verifikuarAt : null}
        verifikimiNjohur={verifikimi.njohur}
      />

      {ngarkuar ? (
        <PunaIme
          statistikat={statistikat}
          vizitat={temat}
          uid={uid}
          vleresimet={vleresimet.lista}
          burimiVleresimeve={vleresimet.burimi}
        />
      ) : null}

      {ngarkuar ? (
        <>
          <JavaIme vizitat={temat} uid={uid} />

          <View style={styles.skedat} accessibilityRole="tablist">
            {SKEDAT.map((vlera) => {
              const s = { vlera, emri: t.miku.skedat[vlera] };
              const aktiv = skeda === s.vlera;
              const n = numri[s.vlera];
              return (
                <Pressable
                  key={s.vlera}
                  style={[styles.skeda, aktiv && styles.skedaAktive]}
                  onPress={() => setZgjedhur(s.vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                  accessibilityLabel={`${s.emri}: ${n}`}
                >
                  <Text style={[styles.skedaText, aktiv && styles.skedaTextAktive]} numberOfLines={1} adjustsFontSizeToFit>
                    {s.emri}
                  </Text>
                  <View
                    style={[
                      styles.skedaNumri,
                      aktiv && styles.skedaNumriAktiv,
                      !aktiv && s.vlera === "te_reja" && n > 0 && styles.skedaNumriRi,
                    ]}
                  >
                    <Text
                      style={[
                        styles.skedaNumriTeksti,
                        aktiv && styles.skedaNumriTekstiAktiv,
                        !aktiv && s.vlera === "te_reja" && n > 0 && styles.skedaNumriTekstiRi,
                      ]}
                    >
                      {n}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
              ilustrim={<IlustrimiBosh ikona={BOSH[skeda].ikona} anash={BOSH[skeda].anash} />}
              titulli={t.miku.bosh[skeda].titulli}
              teksti={t.miku.bosh[skeda].teksti}
              veprimi={
                skeda !== "te_reja" && statistikat.teReja > 0
                  ? { etiketa: t.miku.shikoTeReja(statistikat.teReja), onPress: () => setZgjedhur("te_reja") }
                  : undefined
              }
            />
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

// "Puna ime": what the Miku has earned (12 € per approved visit) as the number of the screen,
// this month as a badge, the last six months as small bars, and four signs (icon + number + word)
// for what waits, what is done, how many reports were approved and the clients' stars.
// The totals come from statistikatEPunes() in src/lib/puna.ts, unchanged.


// Earned euros per month for the last six months, oldest first. A visit counts in the month the
// pay became certain: the client's approval, or the admin's decision (as in statistikatEPunes).
function fitimetSipasMuajve(vizitat: Vizita[], uid: string | null, sot: Date = new Date()) {
  const muajt = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sot.getFullYear(), sot.getMonth() - 5 + i, 1);
    return { viti: d.getFullYear(), muaji: d.getMonth(), euro: 0 };
  });
  for (const v of vizitat) {
    if (!uid || v.mikuId !== uid || pagesaEVizites(v) !== "fituar") continue;
    const kur = v.statusi === "miratuar" ? v.vendosurAt : v.shqyrtuarAt;
    if (!kur) continue;
    const d = new Date(kur);
    const m = muajt.find((x) => x.viti === d.getFullYear() && x.muaji === d.getMonth());
    if (m) m.euro += pjesaEMikut(v);
  }
  return muajt;
}

type Treguesi = { ikona: IconName; vlera: string; fjala: string; nen?: string; fg: string; bg: string; yll?: boolean };

function PunaIme({
  statistikat: s,
  vizitat,
  uid,
  vleresimet,
  burimiVleresimeve,
}: {
  statistikat: StatistikatEPunes;
  vizitat: Vizita[];
  uid: string | null;
  vleresimet: Vleresimi[];
  burimiVleresimeve: BurimiIVleresimeve;
}) {
  const router = useRouter();
  const t = useTekstet();
  const MUAJT_PLOTE = t.data.muajt;
  const MUAJT = MUAJT_PLOTE.map((m) => m.slice(0, 3));
  const shkalla = shkallaEMiratimit(s);
  const mes = mesatarja(vleresimet);
  const muajt = fitimetSipasMuajve(vizitat, uid);
  const maks = Math.max(...muajt.map((m) => m.euro));

  const treguesit: Treguesi[] = [
    { ikona: "clock", vlera: `${s.nePritje} €`, fjala: t.miku.nePritje, nen: t.miku.pretVendimin, fg: colors.kujdes, bg: colors.kujdesBg },
    {
      ikona: "check",
      vlera: String(s.teKryera),
      fjala: t.miku.teKryera,
      nen: t.miku.vizita(s.teKryera),
      fg: colors.petrol,
      bg: colors.ikonaBg,
    },
    { ikona: "shield", vlera: shkalla ?? "–", fjala: t.miku.miratuar, nen: t.miku.paKundershtim, fg: colors.ok, bg: colors.okBg },
    {
      ikona: "star",
      vlera: mes ?? "–",
      fjala: t.miku.vleresimi,
      nen:
        burimiVleresimeve === "mungon"
          ? t.miku.pasSql
          : burimiVleresimeve !== "supabase"
            ? undefined
            : vleresimet.length === 0
              ? t.miku.endeAsnje
              : t.miku.ngaKliente(vleresimet.length),
      fg: NGJYRA_E_YJEVE,
      bg: colors.kujdesBg,
      yll: true,
    },
  ];

  return (
    <View style={styles.puna}>
      <View style={styles.punaKrye}>
        <Text style={styles.punaKicker}>{t.miku.punaIme}</Text>
        <View
          style={styles.punaMuaji}
          accessible
          accessibilityLabel={t.miku.keteMuajEtiketa(s.fituarKeteMuaj)}
        >
          <UrezaIcon name="sparkle" size={13} color={colors.ok} strokeWidth={2.4} />
          <Text style={styles.punaMuajiTeksti}>
            {t.miku.keteMuaj(s.fituarKeteMuaj > 0 ? `+${s.fituarKeteMuaj} €` : "0 €")}
          </Text>
        </View>
      </View>

      <View accessible accessibilityLabel={t.miku.gjithsejEtiketa(s.fituar)}>
        <Text style={styles.punaShuma}>
          {s.fituar}
          <Text style={styles.punaEuro}> €</Text>
        </Text>
        <Text style={styles.punaNen}>{t.miku.gjithsej(PJESA_E_MIKUT, PJESA_E_MIKUT_URGJENT, PJESA_E_MIKUT_E_PARE)}</Text>
      </View>

      {maks > 0 ? (
        <View
          style={styles.grafiku}
          accessible
          accessibilityLabel={t.miku.fitimet(muajt.map((m) => t.miku.euroNeMuaj(MUAJT_PLOTE[m.muaji], m.euro)).join(", "))}
        >
          {muajt.map((m, i) => {
            const iFundit = i === muajt.length - 1;
            return (
              <View key={`${m.viti}-${m.muaji}`} style={styles.grafikuKolona}>
                <Text style={[styles.grafikuVlera, iFundit && styles.grafikuVleraAktive]}>
                  {m.euro > 0 ? m.euro : ""}
                </Text>
                <View style={styles.grafikuGjurma}>
                  <View
                    style={[
                      styles.grafikuShtylla,
                      { height: `${Math.max(m.euro > 0 ? 12 : 0, (m.euro / maks) * 100)}%` },
                      iFundit && styles.grafikuShtyllaAktive,
                    ]}
                  />
                </View>
                <Text style={[styles.grafikuMuaji, iFundit && styles.grafikuMuajiAktiv]}>{MUAJT[m.muaji]}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={styles.punaRrjeta}>
        {treguesit.map((tr) => (
          <View
            key={tr.fjala}
            style={styles.treguesi}
            accessible
            accessibilityLabel={`${tr.fjala}: ${tr.vlera}${tr.nen ? `, ${tr.nen}` : ""}`}
          >
            <View style={[styles.treguesiIkona, { backgroundColor: tr.bg }]}>
              <UrezaIcon
                name={tr.ikona}
                size={18}
                color={tr.fg}
                strokeWidth={2.4}
                fill={tr.yll && mes ? tr.fg : undefined}
              />
            </View>
            <View style={styles.flex}>
              <Text style={styles.treguesiVlera} numberOfLines={1}>
                {tr.vlera}
              </Text>
              <Text style={styles.treguesiFjala} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
                {tr.fjala}
              </Text>
              {tr.nen ? (
                <Text style={styles.treguesiNen} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
                  {tr.nen}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      {s.sipasVendimit > 0 ? (
        <View style={styles.punaShenimRresht}>
          <UrezaIcon name="doc" size={15} color={colors.petrol} />
          <Text style={styles.punaShenim}>{t.miku.sipasVendimit(s.sipasVendimit)}</Text>
        </View>
      ) : null}
      <Text style={styles.punaShenim}>{t.miku.jashteAplikacionit}</Text>
      <Pressable
        style={({ pressed }) => [styles.punaLidhje, pressed && styles.shtypur]}
        onPress={() => router.push("/puna")}
        accessibilityRole="link"
        accessibilityLabel={t.miku.shikoTeGjithaEtiketa}
      >
        <Text style={styles.punaLidhjeTeksti}>{t.miku.shikoTeGjitha}</Text>
        <UrezaIcon name="arrow" size={18} color={colors.petrol} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

// The next visit to go to, with the one button that matters now. It is the first card on the
// screen when the Miku has a task. Two looks that never mix up: "Vizita e radhës" (dark petrol,
// a day chip) and "Je në terren" (teal, a live dot, an amber button to the evidence), since on
// site the Miku glances at the phone with one hand, often in the sun.
// "Më çoj atje": directions to the property in the phone's maps app (Apple Maps on iPhone, Google
// Maps elsewhere). With the property's exact GPS it navigates to the point; without it, it opens
// the town, so the Miku still gets close.
function lidhjaEUdhes(prona?: Prona): string | null {
  if (!prona) return null;
  const k = prona.koordinatat;
  // the town for the maps app stays "Kosovë" in every language: the maps understand it
  const cak = k ? `${k.lat},${k.lng}` : encodeURIComponent(`${prona.vendi}, Kosovë`);
  if (Platform.OS === "ios") return `https://maps.apple.com/?daddr=${cak}&dirflg=d`;
  return `https://www.google.com/maps/dir/?api=1&destination=${cak}`;
}

function VizitaERadhes({ vizita, prona }: { vizita: Vizita; prona?: Prona }) {
  const router = useRouter();
  const t = useTekstet();
  const emriProna = prona?.emri ?? t.ballina.prona;
  const lloji = t.llojet[vizita.lloji];
  const udha = lidhjaEUdhes(prona);
  const neTerren = vizita.statusi === "vizita";
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === vizita.lloji)?.icon ?? "home";
  const dita = ditaRelative(t, vizita.data);
  const sot = dita === t.miku.dita.sot;
  const hap = () =>
    neTerren
      ? router.push({ pathname: "/deshmia/[id]", params: { id: vizita.id } })
      : router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } });

  return (
    <View style={[styles.radhes, neTerren && styles.radhesTerren]}>
      <View style={styles.radhesKrye}>
        {neTerren ? <PikaEGjalle /> : <UrezaIcon name="clock" size={15} color={colors.letra} strokeWidth={2.4} />}
        <Text style={[styles.radhesKicker, neTerren && styles.radhesKickerTerren]}>
          {neTerren ? t.miku.neTerren : t.miku.eRadhes}
        </Text>
        <View style={styles.flex} />
        {neTerren ? null : (
          <View style={[styles.radhesDita, sot && styles.radhesDitaSot]}>
            <Text maxFontSizeMultiplier={1.1} style={[styles.radhesDitaTeksti, sot && styles.radhesDitaTekstiSot]}>{dita}</Text>
          </View>
        )}
      </View>

      {/* the house, so the Miku recognises it on site */}
      <FotoEShtepise prona={prona} lartesia={140} />

      <View style={styles.radhesTrupi}>
        <View style={styles.radhesIkona}>
          <UrezaIcon name={ikona} size={28} color={colors.white} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.radhesTitulli}>{lloji}</Text>
          <Text style={styles.radhesNen} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {emriProna} · {dataShkurt(t, vizita.data)}
          </Text>
        </View>
      </View>

      {neTerren ? (
        <Text style={styles.radhesUdhe}>{t.miku.kaNisur}</Text>
      ) : null}

      <Pressable
        style={({ pressed }) => [styles.radhesButon, neTerren && styles.radhesButonTerren, pressed && styles.shtypur]}
        onPress={hap}
        accessibilityRole="button"
        accessibilityLabel={
          neTerren ? t.miku.vazhdoEtiketa(lloji, emriProna) : t.miku.hapeEtiketa(lloji, emriProna, dita)
        }
      >
        <UrezaIcon name={neTerren ? "camera" : "doc"} size={20} color={neTerren ? colors.ink : colors.petrol} strokeWidth={2.4} />
        <Text style={[styles.radhesButonText, neTerren && styles.radhesButonTextTerren]}>
          {neTerren ? t.miku.vazhdo : t.miku.hapeDetyren}
        </Text>
        <UrezaIcon name="arrow" size={20} color={neTerren ? colors.ink : colors.petrol} strokeWidth={2.4} />
      </Pressable>

      {udha ? (
        <Pressable
          style={({ pressed }) => [styles.udhaButon, pressed && styles.shtypur]}
          onPress={() => void Linking.openURL(udha)}
          accessibilityRole="link"
          accessibilityLabel={t.miku.meCojEtiketa(emriProna, prona?.koordinatat ? null : (prona?.vendi ?? null))}
        >
          <UrezaIcon name="compass" size={20} color={colors.white} strokeWidth={2.3} />
          <Text style={styles.udhaTeksti}>{t.miku.meCojAtje}</Text>
          <Text style={styles.udhaNen} numberOfLines={1}>
            {prona?.koordinatat ? t.miku.gpsIPrones : prona?.vendi}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}


// "Java ime": the next seven days from today, with a petrol dot for each of the Miku's own tasks
// and an amber dot for new requests on that day. A day with a visit opens it (the Miku's own first).
function JavaIme({ vizitat, uid }: { vizitat: Vizita[]; uid: string | null }) {
  const router = useRouter();
  const t = useTekstet();
  // one letter per day (Sunday first, as Date.getDay()): short enough to never crowd the strip
  const DITET_NJE_SHKRONJE = t.data.ditetNjeShkronje;
  const sot = new Date();
  const ditet = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + i);
    const tekst = dataNeTekst(d);
    const teMia = vizitat.filter((v) => v.data === tekst && uid !== null && v.mikuId === uid && fazaEVizites(v) === "aktive");
    const teReja = vizitat.filter((v) => v.data === tekst && fazaEVizites(v) === "te_reja");
    return { d, tekst, teMia, teReja, sot: i === 0 };
  });
  const gjithsej = ditet.reduce((n, d) => n + d.teMia.length, 0);

  return (
    <View style={styles.java}>
      <View style={styles.javaKrye}>
        <Text style={styles.javaTitulli} accessibilityRole="header">
          {t.miku.javaIme}
        </Text>
        <Text style={styles.javaNen}>{t.miku.detyraJave(gjithsej)}</Text>
      </View>
      <View style={styles.javaDitet}>
        {ditet.map((dita) => {
          const kaVizita = dita.teMia.length + dita.teReja.length > 0;
          const eMia = dita.teMia.length > 0;
          const pjeset = [
            dita.teMia.length ? t.miku.detyraTeMia(dita.teMia.length) : null,
            dita.teReja.length ? t.miku.kerkesaTeReja(dita.teReja.length) : null,
          ].filter(Boolean);
          const etiketa = `${dita.sot ? t.miku.sotPresje : ""}${t.data.ditet[dita.d.getDay()]} ${dita.d.getDate()}: ${pjeset.length ? pjeset.join(", ") : t.miku.asgje}`;
          return (
            <Pressable
              key={dita.tekst}
              style={({ pressed }) => [
                styles.javaDita,
                dita.sot && styles.javaDitaSot,
                eMia && styles.javaDitaMeDetyre,
                pressed && kaVizita && styles.shtypur,
              ]}
              disabled={!kaVizita}
              onPress={() => {
                const v = dita.teMia[0] ?? dita.teReja[0];
                if (v) router.push({ pathname: "/vizita/[id]", params: { id: v.id } });
              }}
              accessibilityRole={kaVizita ? "button" : "text"}
              accessibilityLabel={etiketa}
            >
              <Text style={[styles.javaEmri, eMia && styles.javaTekstiMeDetyre]}>{DITET_NJE_SHKRONJE[dita.d.getDay()]}</Text>
              <Text style={[styles.javaNumri, eMia && styles.javaTekstiMeDetyre]}>{dita.d.getDate()}</Text>
              <View style={styles.javaPikat}>
                {dita.teMia.slice(0, 2).map((v) => (
                  <View key={v.id} style={[styles.javaPika, { backgroundColor: eMia ? colors.white : colors.petrol }]} />
                ))}
                {dita.teReja.slice(0, 2).map((v) => (
                  <View key={v.id} style={[styles.javaPika, { backgroundColor: colors.amber }]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.javaLegjenda}>
        <View style={styles.javaLegjendaPjese}>
          <View style={[styles.javaPika, { backgroundColor: colors.petrol }]} />
          <Text style={styles.javaNen}>{t.miku.detyratETua}</Text>
        </View>
        <View style={styles.javaLegjendaPjese}>
          <View style={[styles.javaPika, { backgroundColor: colors.amber }]} />
          <Text style={styles.javaNen}>{t.miku.legjendaTeReja}</Text>
        </View>
      </View>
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
  const t = useTekstet();
  const verifikuar = verifikuarAt !== null;

  if (profiliPlote && punaPlote && verifikuar) {
    return (
      <View
        style={styles.gatiShenja}
        accessible
        accessibilityLabel={t.miku.verifikuarEtiketa(dataMeOre(t, verifikuarAt))}
      >
        <UrezaIcon name="shield" size={16} color={colors.ok} strokeWidth={2.4} />
        <Text style={styles.gatiShenjaTeksti}>{t.miku.verifikuarShenja}</Text>
      </View>
    );
  }

  const rreshtat: { ikona: IconName; titulli: string; gjendja: "po" | "jo" | "pret"; teksti: string; shko: () => void }[] = [
    {
      ikona: "user",
      titulli: t.miku.profili,
      gjendja: profiliPlote ? "po" : "jo",
      teksti: profiliPlote ? t.miku.profiliPo : t.miku.profiliJo,
      shko: () => router.push("/miku-fillimi"),
    },
    {
      ikona: "doc",
      titulli: t.miku.llojiPunes,
      gjendja: punaPlote ? "po" : "jo",
      teksti: punaPlote ? t.miku.llojiPo : punaNjohur ? t.miku.llojiJo : t.miku.ngarkohet,
      shko: () => router.push(punaPlote ? "/profili" : "/miku-fillimi"),
    },
    {
      ikona: "shield",
      titulli: t.miku.verifikimi,
      gjendja: verifikuar ? "po" : "pret",
      teksti: verifikuar ? t.miku.verifikimiPo : verifikimiNjohur ? t.miku.verifikimiPret : t.miku.kontrollohet,
      shko: () => router.push("/miku-fillimi"),
    },
  ];
  const sa = rreshtat.filter((r) => r.gjendja === "po").length;

  return (
    <View style={styles.gati}>
      <View style={styles.gatiKrye}>
        <View style={styles.flex}>
          <Text style={styles.gatiTitulli} accessibilityRole="header">
            {t.miku.gatiPerPune}
          </Text>
          <Text style={styles.gatiNen}>{sa === 2 && !verifikuar ? t.miku.mbetetVerifikimi : t.miku.treHapa}</Text>
        </View>
        <Text style={styles.gatiNumri}>
          {sa}
          <Text style={styles.gatiNumriNga}>/3</Text>
        </Text>
      </View>
      <View
        style={styles.gatiShiriti}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t.miku.gatiPerPune}
        accessibilityValue={{ min: 0, max: 3, now: sa, text: t.miku.hapaGati(sa) }}
      >
        {rreshtat.map((r) => (
          <View
            key={r.titulli}
            style={[
              styles.gatiPjesa,
              r.gjendja === "po" && styles.gatiPjesaGati,
              r.gjendja === "pret" && styles.gatiPjesaPret,
            ]}
          />
        ))}
      </View>
      {rreshtat.map((r, i) => {
        const pamja =
          r.gjendja === "po"
            ? { ikona: "check" as const, fg: colors.ok, bg: colors.okBg, fjala: t.miku.gati }
            : r.gjendja === "pret"
              ? { ikona: "clock" as const, fg: colors.kujdes, bg: colors.kujdesBg, fjala: t.miku.nePritje }
              : { ikona: "warning" as const, fg: colors.kujdes, bg: colors.kujdesBg, fjala: t.miku.mungon };
        return (
          <Pressable
            key={r.titulli}
            onPress={r.shko}
            style={({ pressed }) => [styles.gatiRresht, i > 0 && styles.gatiNdarje, pressed && styles.shtypur]}
            accessibilityRole="button"
            accessibilityLabel={`${r.titulli}: ${pamja.fjala}. ${r.teksti}`}
          >
            <View style={[styles.gatiIkona, r.gjendja === "po" && styles.gatiIkonaGati]}>
              <UrezaIcon name={r.ikona} size={20} color={r.gjendja === "po" ? colors.ok : colors.petrol} strokeWidth={2.2} />
              <View style={[styles.gatiHapi, { backgroundColor: pamja.fg }]}>
                <Text maxFontSizeMultiplier={1} style={styles.gatiHapiTeksti}>{i + 1}</Text>
              </View>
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

// One visit in a list: the type's icon, the day ("Sot", "Nesër" while it is still to do), the
// state chip, the pay chip (colour + icon + words, from PAGESAT) and the client's stars.
const NGJYRAT_E_PAGESES = {
  ok: { fg: colors.ok, bg: colors.okBg },
  kujdes: { fg: colors.kujdes, bg: colors.kujdesBg },
  petrol: { fg: colors.petrol, bg: colors.ikonaBg },
  gabim: { fg: colors.error, bg: colors.errorBg },
};

function Rreshti({ vizita, emriProna, vleresimi }: { vizita: Vizita; emriProna?: string; vleresimi?: Vleresimi }) {
  const router = useRouter();
  const t = useTekstet();
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === vizita.lloji)?.icon ?? "home";
  const pagesa = pagesaEVizites(vizita);
  const pamjaLib = pagesa ? pamjaEPageses(pagesa, vizita) : null;
  const pamja =
    pamjaLib && pagesa
      ? {
          ...pamjaLib,
          emri:
            pagesa === "fituar" || pagesa === "ne_pritje"
              ? t.miku.pagesat[pagesa](pjesaEMikut(vizita))
              : t.miku.pagesat[pagesa],
        }
      : null;
  const eKryer = fazaEVizites(vizita) === "te_kryera";
  const dita = eKryer ? null : ditaRelative(t, vizita.data);
  const afer = dita === t.miku.dita.sot || dita === t.miku.dita.neser;
  const lloji = t.llojet[vizita.lloji];
  const emri = emriProna ?? t.ballina.prona;
  // an open urgent visit: amber edge and the bolt badge, the same look as on the client's form
  const urgjente = !!vizita.urgjente && !eKryer;
  return (
    <Pressable
      style={({ pressed }) => [styles.rreshti, urgjente && styles.rreshtiUrgjent, pressed && styles.shtypur]}
      onPress={() => router.push({ pathname: "/vizita/[id]", params: { id: vizita.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${urgjente ? t.miku.urgjenteEtiketa(pjesaEMikut(vizita)) : ""}${lloji}, ${emri}, ${dataShkurt(t, vizita.data)}${dita ? `, ${dita}` : ""}${pamja ? `, ${pamja.emri}` : ""}${vleresimi ? `, ${t.miku.yje(vleresimi.yjet)}` : ""}`}
    >
      <View style={styles.rreshtiKrye}>
        <View style={[styles.ikona, eKryer && styles.ikonaKryer]}>
          <UrezaIcon name={ikona} size={24} color={eKryer ? colors.ok : colors.petrol} />
        </View>
        <View style={styles.tekst}>
          <Text style={styles.titulli} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {lloji}
          </Text>
          <Text style={styles.nen} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {emri} · {dataShkurt(t, vizita.data)}
          </Text>
        </View>
        {dita ? (
          <View style={[styles.ditaChip, afer && styles.ditaChipAfer]}>
            <Text maxFontSizeMultiplier={1.1} style={[styles.ditaChipTeksti, afer && styles.ditaChipTekstiAfer]}>{dita}</Text>
          </View>
        ) : null}
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>

      {vizita.udhezime ? (
        <Text style={styles.udhezime} numberOfLines={2}>
          {vizita.udhezime}
        </Text>
      ) : null}

      <View style={styles.chipat}>
        <StatusiChip statusi={vizita.statusi} />
        {urgjente ? (
          <View style={[styles.pagesaChip, styles.urgjenteChip]}>
            <UrezaIcon name="bolt" size={13} color={colors.ink} strokeWidth={2.6} />
            <Text style={[styles.pagesaChipText, { color: colors.ink }]}>
              {t.miku.urgjente} · {pjesaEMikut(vizita)} €
            </Text>
          </View>
        ) : null}
        {pamja && pagesa ? (
          <View style={[styles.pagesaChip, { backgroundColor: NGJYRAT_E_PAGESES[pamja.ngjyra].bg }]}>
            <UrezaIcon name={pamja.ikona} size={13} color={NGJYRAT_E_PAGESES[pamja.ngjyra].fg} strokeWidth={2.6} />
            <Text style={[styles.pagesaChipText, { color: NGJYRAT_E_PAGESES[pamja.ngjyra].fg }]}>{pamja.emri}</Text>
          </View>
        ) : null}
      </View>

      {vleresimi ? (
        <View style={styles.vleresimi}>
          <View style={styles.vleresimiKrye}>
            <Yjet vlera={vleresimi.yjet} madhesia={15} />
            <Text style={styles.vleresimiNen}>{t.miku.ngaKlienti}</Text>
          </View>
          {vleresimi.komenti ? (
            <Text style={styles.komenti} numberOfLines={3}>
              “{vleresimi.komenti}”
            </Text>
          ) : null}
        </View>
      ) : null}
      {vizita.shqyrtuarAt && vizita.statusi === "kundershtuar" ? (
        <Text style={styles.nen}>{t.miku.adminiVendosi(dataMeOre(t, vizita.shqyrtuarAt))}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85 },
  gati: { backgroundColor: colors.white, borderRadius: rrezja.karta, paddingHorizontal: 14, paddingVertical: 12, ...hija.karta },
  gatiKrye: { flexDirection: "row", alignItems: "center", gap: 12 },
  gatiTitulli: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  gatiNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  gatiNumri: { color: colors.petrol, fontSize: 26, lineHeight: 32, fontFamily: font.w800 },
  gatiNumriNga: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
  gatiShiriti: { flexDirection: "row", gap: 6, paddingTop: 10, paddingBottom: 6 },
  gatiPjesa: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.neutralBg },
  gatiPjesaGati: { backgroundColor: colors.ok },
  gatiPjesaPret: { backgroundColor: colors.amber },
  gatiRresht: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  gatiNdarje: { borderTopWidth: 1, borderTopColor: colors.background },
  gatiIkona: {
    width: 40,
    height: 40,
    borderRadius: rrezja.ikona,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  gatiIkonaGati: { backgroundColor: colors.okBg },
  gatiHapi: {
    position: "absolute",
    right: -5,
    top: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  gatiHapiTeksti: { color: colors.white, fontSize: 12, lineHeight: 16, fontFamily: font.w800 },
  gatiRreshtTitulli: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  gatiRreshtTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  gatiChip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 13 },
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
  gatiShenjaTeksti: { color: colors.ok, fontSize: 14, fontFamily: font.w800 },
  java: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 10, ...hija.karta },
  javaKrye: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
  javaTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  javaNen: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w600 },
  javaDitet: { flexDirection: "row", gap: 5 },
  javaDita: {
    flex: 1,
    minHeight: 72,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: colors.background,
  },
  javaDitaSot: { borderWidth: 2, borderColor: colors.petrol },
  javaDitaMeDetyre: { backgroundColor: colors.petrol },
  javaEmri: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w800 },
  javaNumri: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  javaTekstiMeDetyre: { color: colors.white },
  javaPikat: { flexDirection: "row", gap: 3, height: 7 },
  javaPika: { width: 7, height: 7, borderRadius: 4 },
  javaLegjenda: { flexDirection: "row", gap: 14 },
  javaLegjendaPjese: { flexDirection: "row", alignItems: "center", gap: 6 },
  skedat: { flexDirection: "row", gap: 4, padding: 4, borderRadius: rrezja.butoni, backgroundColor: "#E3EAF0" },
  skeda: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  skedaAktive: { backgroundColor: colors.white, ...hija.karta },
  skedaText: { flexShrink: 1, color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  skedaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  skedaNumri: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(23,85,104,0.10)",
  },
  skedaNumriAktiv: { backgroundColor: colors.petrol },
  skedaNumriRi: { backgroundColor: colors.amber },
  skedaNumriTeksti: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800 },
  skedaNumriTekstiAktiv: { color: colors.white },
  skedaNumriTekstiRi: { color: colors.ink },
  ilustrim: { width: 112, height: 88, alignItems: "center", justifyContent: "center" },
  ilustrimHalo: { position: "absolute", width: 88, height: 88, borderRadius: 44, backgroundColor: colors.ikonaBg },
  ilustrimQendra: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...hija.karta,
  },
  ilustrimAnash: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...hija.karta,
  },
  ilustrimMajtas: { left: 2, top: 8 },
  ilustrimDjathtas: { right: 2, bottom: 6 },
  puna: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 18, gap: 14, ...hija.karta },
  punaKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  punaKicker: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  punaMuaji: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: rrezja.chip,
    backgroundColor: colors.okBg,
  },
  punaMuajiTeksti: { color: colors.ok, fontSize: 14, fontFamily: font.w800 },
  punaShuma: { color: colors.ink, fontSize: 34, lineHeight: 52, letterSpacing: -1, fontFamily: font.w800 },
  punaEuro: { color: colors.teal, fontSize: 34, fontFamily: font.w800 },
  punaNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w600 },
  grafiku: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 104, paddingTop: 4 },
  grafikuKolona: { flex: 1, alignItems: "center", gap: 4, height: "100%" },
  grafikuVlera: { color: colors.textSecondary, fontSize: 12, lineHeight: 14, fontFamily: font.w700 },
  grafikuVleraAktive: { color: colors.petrol, fontFamily: font.w800 },
  grafikuGjurma: { flex: 1, width: "100%", maxWidth: 30, justifyContent: "flex-end", borderRadius: 8, backgroundColor: colors.background },
  grafikuShtylla: { width: "100%", borderRadius: 8, backgroundColor: "#B8CCD4" },
  grafikuShtyllaAktive: { backgroundColor: colors.teal },
  grafikuMuaji: { color: colors.textSecondary, fontSize: 12, lineHeight: 14, fontFamily: font.w600 },
  grafikuMuajiAktiv: { color: colors.petrol, fontFamily: font.w800 },
  punaRrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  treguesi: {
    flexBasis: "46%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 72,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: colors.background,
  },
  treguesiIkona: { width: 38, height: 38, borderRadius: rrezja.ikona, alignItems: "center", justifyContent: "center" },
  treguesiVlera: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  treguesiFjala: { color: colors.ink, fontSize: 14, lineHeight: 17, fontFamily: font.w700 },
  treguesiNen: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w500 },
  punaLidhje: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: rrezja.butoni,
    backgroundColor: colors.ikonaBg,
  },
  punaLidhjeTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  punaShenimRresht: { flexDirection: "row", alignItems: "center", gap: 6 },
  punaShenim: { flexShrink: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  radhes: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 18, gap: 14, ...hija.karta },
  radhesTerren: { backgroundColor: colors.teal },
  radhesKrye: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 30 },
  radhesKicker: { color: colors.letra, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  radhesKickerTerren: { color: colors.amber },
  radhesDita: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  radhesDitaSot: { backgroundColor: colors.amber },
  radhesDitaTeksti: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
  radhesDitaTekstiSot: { color: colors.ink },
  radhesTrupi: { flexDirection: "row", alignItems: "center", gap: 14 },
  radhesIkona: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  radhesTitulli: { color: colors.white, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  radhesNen: { color: colors.onHeroText, fontSize: 16, lineHeight: 21, fontFamily: font.w600 },
  radhesUdhe: { color: colors.white, fontSize: 16, lineHeight: 21, fontFamily: font.w600 },
  radhesButon: {
    minHeight: 56,
    borderRadius: rrezja.butoni,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  radhesButonTerren: { backgroundColor: colors.amber },
  udhaButon: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: rrezja.butoni,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  udhaTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  udhaNen: { flexShrink: 1, color: colors.onHeroText, fontSize: 14, fontFamily: font.w600 },
  radhesButonText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  radhesButonTextTerren: { color: colors.ink },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  urgjenteChip: { backgroundColor: colors.amber },
  rreshtiUrgjent: { borderLeftWidth: 4, borderLeftColor: colors.amber },
  pagesaChip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 13 },
  pagesaChipText: { fontSize: 12, fontFamily: font.w800 },
  vleresimi: { gap: 4, padding: 10, borderRadius: 12, backgroundColor: colors.kujdesBg },
  vleresimiKrye: { flexDirection: "row", alignItems: "center", gap: 8 },
  vleresimiNen: { color: colors.kujdes, fontSize: 12, fontFamily: font.w700 },
  komenti: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500i },
  shenim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  rreshti: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 14, gap: 10, ...hija.karta },
  rreshtiKrye: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  ikonaKryer: { backgroundColor: colors.okBg },
  tekst: { flex: 1, minWidth: 0, gap: 2 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  udhezime: { color: colors.ink, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  ditaChip: { minHeight: 26, paddingVertical: 2, paddingHorizontal: 9, borderRadius: 13, justifyContent: "center", backgroundColor: colors.neutralBg },
  ditaChipAfer: { backgroundColor: colors.kujdesBg },
  ditaChipTeksti: { color: colors.neutral, fontSize: 12, fontFamily: font.w800 },
  ditaChipTekstiAfer: { color: colors.kujdes },
});
