import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { KartaEBisedes } from "@/components/Biseda";
import { DeshmiteVizites } from "@/components/DeshmiteVizites";
import { Ecuria } from "@/components/Ecuria";
import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEShtepise } from "@/components/FotoEPrones";
import { ListaEKerkesesAI } from "@/components/NdihmaAI";
import { PagesaEVizites } from "@/components/PagesaEVizites";
import { KartaEUdhezimeve } from "@/components/UdhezimetFleta";
import { PermbledhjaERaportit, VendimiIRaportit } from "@/components/RaportiVizites";
import { RaportiNeGjuhen } from "@/components/RaportiNeGjuhen";
import { ShqyrtimiIRastit } from "@/components/ShqyrtimiIRastit";
import { VleresoMikun } from "@/components/VleresoMikun";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { DeshmiteShkurt, KartaEMikut, StatusiIGjalle } from "@/components/VizitaBesimi";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { Butoni } from "@/components/ui/Butoni";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIFaqes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { Kutia } from "@/components/Kutia";
import { useMikuIVerifikuar } from "@/lib/admini";
import { kaBisede } from "@/lib/biseda";
import { useNiveliIMikut } from "@/lib/niveli";
import { DEKLARATA_E_MIKUT, useKontrata, useProfiliIPunes } from "@/lib/kontrata";
import { pjesaEMikut } from "@/lib/kushtet";
import { dataEPlote, dataShkurt, ditaRelative, emriIPageses, gabimi, useTekstet } from "@/i18n";
import { useDhenat } from "@/lib/dhenat";
import { kerkoLejen } from "@/lib/pajisja";
import { useProfili } from "@/lib/profili";
import { pagesaEVizites } from "@/lib/puna";
import { LLOJET_E_VIZITES, type Vizita } from "@/lib/vizitat";
import type { Prona } from "@/lib/pronat";
import { kthehu } from "@/lib/kthehu";

// Details of one visit (design: Detajet): summary, evidence and history in three tabs.
type Tab = "permbledhje" | "deshmi" | "historiku";

const TABET: Tab[] = ["permbledhje", "deshmi", "historiku"];

export default function DetajetEVizites() {
  const router = useRouter();
  const toast = useToast();
  const tx = useTekstet();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vizitat, pronat, burimiVizitat, anuloVizite, filloVizite } = useDhenat();
  const { profili } = useProfili();
  const eMiku = profili?.roli === "miku";
  // an admin only ever sees disputed visits here (supabase/admini.sql)
  const eAdmin = profili?.roli === "admin";
  const [tab, setTab] = useState<Tab>("permbledhje");
  const [konfirmo, setKonfirmo] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [sapoPranuar, setSapoPranuar] = useState(false);

  const vizita = vizitat.find((v) => v.id === id);
  const prona = vizita ? pronat.find((p) => p.id === vizita.pronaId) : undefined;
  // the client sees whether their Miku is verified (supabase/besimi.sql)
  const mikuVerifikuar = useMikuIVerifikuar(!eMiku && !eAdmin ? (vizita?.mikuId ?? null) : null);
  const niveliIMikut = useNiveliIMikut(!eMiku ? (vizita?.mikuId ?? null) : null);
  const mbrapa = { etiketa: tx.vizita.mbrapa, onPress: kthehu };

  if (!vizita) {
    return (
      <EkraniMeHero kicker={tx.vizita.kicker} title={tx.vizita.titulli} kthehu={mbrapa}>
        {burimiVizitat === "duke_ngarkuar" ? (
          <SkeletiIFaqes rreshta={2} />
        ) : (
          <GjendjaBosh
            toni="gabim"
            ikona="warning"
            titulli={tx.vizita.paGjetur}
            teksti={tx.vizita.paGjeturTeksti}
            veprimi={{ etiketa: tx.vizita.kthehu, onPress: mbrapa.onPress }}
          />
        )}
      </EkraniMeHero>
    );
  }

  // A Miku opening a request nobody has accepted yet sees the "accept" page (design: Miku pranon detyrën).
  if (eMiku && vizita.statusi === "kerkuar") {
    return <PranoDetyren vizita={vizita} prona={prona} onPranuar={() => setSapoPranuar(true)} />;
  }

  const shqyrtuar = vizita.statusi === "kundershtuar" && vizita.shqyrtuarAt !== null;
  const tekstiIStatusit = eAdmin
    ? shqyrtuar
      ? tx.vizita.adminiShqyrtoi
      : tx.vizita.adminiVendos
    : shqyrtuar
      ? eMiku
        ? tx.vizita.shqyrtuarMiku
        : tx.vizita.shqyrtuarKlienti
      : eMiku
        ? tx.vizita.statusiMiku[vizita.statusi]
        : vizita.statusi === "pranuar" && vizita.mikuEmri
          ? tx.vizita.pranuarNga(vizita.mikuEmri)
          : tx.vizita.statusi[vizita.statusi];

  const pagesa = pagesaEVizites(vizita);

  async function anulo() {
    if (!vizita || duke) return;
    setDuke(true);
    setGabim(null);
    const mesazh = await anuloVizite(vizita.id);
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(tx, mesazh));
      setKonfirmo(false);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast.sukses(tx.vizita.uAnulua);
    kthehu();
  }

  // The Miku, on site: starts the visit, then collects the evidence on its own screen.
  async function fillo() {
    if (!vizita || duke) return;
    setDuke(true);
    setGabim(null);
    const mesazh = await filloVizite(vizita.id);
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(tx, mesazh));
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: "/deshmia/[id]", params: { id: vizita.id } });
  }

  const dergoi = vizita.statusi === "raporti_gati" || vizita.statusi === "miratuar" || vizita.statusi === "kundershtuar";
  // the client reads the report and decides (design: Raporti)
  const raportiGati = !eMiku && vizita.statusi === "raporti_gati";

  return (
    <EkraniMeHero
      kicker={raportiGati && tab === "permbledhje" ? tx.vizita.raportiKicker : tx.vizita.kickerTab(tx.vizita.tabet[tab])}
      title={tx.llojet[vizita.lloji]}
      subtitle={`${prona?.emri ?? tx.vizita.prona} · ${dataShkurt(tx, vizita.data)}`}
      kthehu={mbrapa}
    >
      {/* the house on top of the visit, so the Miku can recognise it on site */}
      <FotoEShtepise prona={prona} lartesia={170} />

      <View style={styles.tabet} accessibilityRole="tablist">
        {TABET.map((vlera) => {
          const t = { vlera, emri: tx.vizita.tabet[vlera] };
          const aktiv = t.vlera === tab;
          return (
            <Pressable
              key={t.vlera}
              onPress={() => {
                if (t.vlera !== tab) void Haptics.selectionAsync();
                setTab(t.vlera);
              }}
              style={[styles.tab, aktiv && styles.tabAktiv]}
              accessibilityRole="tab"
              accessibilityState={{ selected: aktiv }}
            >
              <Text style={[styles.tabText, aktiv && styles.tabTextAktiv]}>{t.emri}</Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "permbledhje" ? (
        <>
          {sapoPranuar && vizita.statusi === "pranuar" ? (
            <View style={styles.sukses}>
              <UrezaIcon name="check" size={20} color={colors.ok} strokeWidth={2.6} />
              <Text style={styles.suksesText}>{tx.vizita.kePranuar}</Text>
            </View>
          ) : null}

          {/* trust, in order: who comes, what is happening now, then the proof */}
          {!eMiku ? <KartaEMikut emri={vizita.mikuEmri} verifikuar={mikuVerifikuar} niveli={niveliIMikut} /> : null}
          <StatusiIGjalle statusi={vizita.statusi} teksti={tekstiIStatusit} />

          {/* the chat between the client and the Miku, from the Miku's yes (supabase/biseda.sql) */}
          {kaBisede(vizita, eAdmin) ? <KartaEBisedes vizita={vizita} /> : null}

          {/* the Miku's report in the reader's language, once the evidence is sent */}
          {dergoi ? <RaportiNeGjuhen vizita={vizita} /> : null}

          {raportiGati ? <PermbledhjaERaportit vizita={vizita} onShikoDeshmite={() => setTab("deshmi")} /> : null}

          <View style={styles.karta}>
            <Text style={styles.titulli}>{eMiku ? tx.vizita.caKerkonKlienti : eAdmin ? tx.vizita.caKerkoiKlienti : tx.vizita.caKerkove}</Text>
            <Text style={styles.udhezime}>{vizita.udhezime}</Text>
            <Rresht etiketa={tx.vizita.lloji} vlera={tx.llojet[vizita.lloji]} />
            <Rresht etiketa={tx.vizita.data} vlera={dataEPlote(tx, vizita.data)} />
            <Rresht
              etiketa={tx.vizita.cmimi}
              vlera={`${vizita.cmimi} €`}
              shenja={
                vizita.urgjente
                  ? { ikona: "bolt", teksti: tx.vizita.urgjente, bg: colors.amber, fg: colors.ink }
                  : vizita.paketaLloji
                    ? { ikona: "clock", teksti: tx.vizita.paketeMujore, bg: colors.ikonaBg, fg: colors.petrol }
                    : undefined
              }
            />
            {eMiku ? (
              <Rresht
                etiketa={tx.vizita.fiton}
                vlera={`${pjesaEMikut(vizita)} €`}
                shenja={
                  // a closed dispute: the admin's outcome decides the pay, not an approval
                  pagesa === "sipas_vendimit" || pagesa === "pa_pagese"
                    ? { ikona: "doc", teksti: emriIPageses(tx, pagesa, 0), bg: colors.ikonaBg, fg: colors.petrol }
                    : { ikona: "star", teksti: tx.vizita.pasMiratimit, bg: colors.okBg, fg: colors.ok }
                }
              />
            ) : null}
            <Rresht etiketa={tx.vizita.prona} vlera={prona?.emri ?? tx.vizita.prona} fundit />
          </View>

          {/* the property's standing instructions: the Miku reads them while the visit is open */}
          {!eAdmin && ["kerkuar", "pranuar", "vizita"].includes(vizita.statusi) ? (
            <KartaEUdhezimeve pronaId={vizita.pronaId} pronari={!eMiku} />
          ) : null}

          {eMiku && ["kerkuar", "pranuar", "vizita"].includes(vizita.statusi) ? <ListaEKerkesesAI vizitaId={vizita.id} kerkesa={vizita.udhezime} /> : null}

          <KartaEKontrates vizitaId={vizita.id} />

          <PagesaEVizites vizitaId={vizita.id} cmimi={vizita.cmimi} />

          {eMiku && vizita.statusi === "pranuar" ? (
            <View style={styles.anulim}>
              {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
              <Pressable
                style={[styles.primary, duke && styles.disabled]}
                onPress={fillo}
                disabled={duke}
                accessibilityRole="button"
              >
                {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>{tx.vizita.fillo}</Text>}
              </Pressable>
              <Text style={styles.ndihme}>{tx.vizita.filloNdihme}</Text>
            </View>
          ) : null}

          {eMiku && vizita.statusi === "vizita" ? (
            <Pressable
              style={styles.primary}
              onPress={() => router.push({ pathname: "/deshmia/[id]", params: { id: vizita.id } })}
              accessibilityRole="button"
            >
              <Text style={styles.primaryText}>{tx.vizita.vazhdo}</Text>
            </Pressable>
          ) : null}


          {/* while the report waits for a decision, "Shiko dëshmitë" is on the report card above */}
          {!raportiGati ? <DeshmiteShkurt gati={dergoi} onHap={() => setTab("deshmi")} /> : null}

          {!eMiku ? <VendimiIRaportit vizita={vizita} admin={eAdmin} /> : null}

          {/* once approved, the client rates the Miku (supabase/vleresimi.sql) */}
          {!eMiku && !eAdmin ? <VleresoMikun vizita={vizita} /> : null}

          {/* the admin decides here; once decided, every side sees the outcome */}
          <ShqyrtimiIRastit vizita={vizita} admin={eAdmin} />

          {vizita.statusi === "kerkuar" && !eMiku ? (
            <View style={styles.anulim}>
              {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
              {!konfirmo ? (
                <Pressable style={styles.anuloButon} onPress={() => setKonfirmo(true)} accessibilityRole="button">
                  <Text style={styles.anuloText}>{tx.vizita.anuloKerkesen}</Text>
                </Pressable>
              ) : (
                <View style={styles.konfirmim}>
                  <View style={styles.konfirmimTekst}>
                    <UrezaIcon name="warning" size={20} color={colors.vizita} />
                    <Text style={styles.konfirmimLabel}>{tx.vizita.anuloPyetje}</Text>
                  </View>
                  <Pressable
                    style={[styles.anuloButon, styles.anuloPlote, duke && styles.disabled]}
                    onPress={anulo}
                    disabled={duke}
                    accessibilityRole="button"
                  >
                    {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.anuloPloteText}>{tx.vizita.poAnuloje}</Text>}
                  </Pressable>
                  <Pressable style={styles.jo} onPress={() => setKonfirmo(false)} disabled={duke} accessibilityRole="button">
                    <Text style={styles.joText}>{tx.vizita.joEMbaj}</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : null}
        </>
      ) : null}

      {tab === "deshmi" ? <DeshmiteVizites key={vizita.statusi} vizita={vizita} /> : null}

      {/* the admin reads the history from the outside, like the Miku ("Klienti e kundërshtoi ...") */}
      {tab === "historiku" ? <Ecuria vizita={vizita} miku={eMiku || eAdmin} /> : null}
    </EkraniMeHero>
  );
}

// The Miku's page for a new request: what the client asks, what evidence to send, and the
// buttons to accept or leave it.
const IKONAT_E_DESHMIVE: IconName[] = ["pin", "camera", "mic"];

function PranoDetyren({ vizita, prona, onPranuar }: { vizita: Vizita; prona?: Prona; onPranuar: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const tx = useTekstet();
  const DESHMITE = tx.vizita.deshmite.map((d, i) => ({ ...d, icon: IKONAT_E_DESHMIVE[i] }));
  const { pranoVizite } = useDhenat();
  const puna = useProfiliIPunes();
  const [kontrata, setKontrata] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  // without "Si punon si Miku" the contract has no party; the database refuses the acceptance too
  const paProfil = puna.gati && !puna.profili?.lloji;
  const ikonaELlojit = LLOJET_E_VIZITES.find((l) => l.vlera === vizita.lloji)?.icon ?? "home";
  const dita = ditaRelative(tx, vizita.data);
  const sot = dita === tx.miku.dita.sot;

  async function prano() {
    if (duke) return;
    if (paProfil) {
      setGabim(tx.vizita.gabimProfili);
      return;
    }
    if (!kontrata) {
      setGabim(tx.vizita.gabimKontrata);
      return;
    }
    setDuke(true);
    setGabim(null);
    const mesazh = await pranoVizite(vizita.id);
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(tx, mesazh));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast.sukses(tx.vizita.uPranua);
    void kerkoLejen(tx.njoftimet.kanali);
    onPranuar();
  }

  return (
    <EkraniMeHero
      kicker={tx.vizita.kerkeseERe}
      title={tx.llojet[vizita.lloji]}
      subtitle={`${prona?.emri ?? tx.vizita.prona} · ${dataShkurt(tx, vizita.data)}`}
      kthehu={{ etiketa: tx.vizita.mbrapa, onPress: kthehu }}
    >
      {/* what the Miku earns, when and what kind of visit: the three things that decide a yes */}
      <View style={styles.fitimi}>
        <View style={styles.fitimiKrye}>
          <View style={styles.flex}>
            <Text style={styles.fitimiKicker}>{tx.vizita.fitonKicker}</Text>
            <Text style={styles.fitimiShuma} accessibilityLabel={tx.vizita.euro(pjesaEMikut(vizita))}>
              {pjesaEMikut(vizita)}
              <Text style={styles.fitimiEuro}> €</Text>
            </Text>
          </View>
          <View style={styles.fitimiIkona}>
            <UrezaIcon name={ikonaELlojit} size={30} color={colors.white} />
          </View>
        </View>
        <Text style={styles.fitimiNen}>
          {tx.vizita.pasiMiraton(vizita.cmimi, vizita.paketaId ? "paketa" : vizita.urgjente ? "urgjente" : null)}
        </Text>
        <View style={styles.fitimiChipat}>
          <View style={[styles.fitimiChip, sot && styles.fitimiChipSot]}>
            <UrezaIcon name="clock" size={14} color={sot ? colors.ink : colors.white} strokeWidth={2.4} />
            <Text style={[styles.fitimiChipTeksti, sot && styles.fitimiChipTekstiSot]}>
              {dita} · {dataShkurt(tx, vizita.data)}
            </Text>
          </View>
          <View style={styles.fitimiChip}>
            <UrezaIcon name={ikonaELlojit} size={14} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.fitimiChipTeksti}>{tx.llojet[vizita.lloji]}</Text>
          </View>
          {vizita.urgjente ? (
            <View style={[styles.fitimiChip, styles.fitimiChipSot]}>
              <UrezaIcon name="bolt" size={14} color={colors.ink} strokeWidth={2.4} />
              <Text style={[styles.fitimiChipTeksti, styles.fitimiChipTekstiSot]}>{tx.vizita.urgjente}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>{tx.vizita.caKerkonKlienti}</Text>
        <Text style={styles.udhezime}>{vizita.udhezime}</Text>
        <Rresht etiketa={tx.vizita.data} vlera={dataEPlote(tx, vizita.data)} />
        <Rresht etiketa={tx.vizita.prona} vlera={prona ? `${prona.emri}, ${prona.vendi}` : tx.vizita.prona} fundit />
      </View>

      <View style={styles.karta}>
        <View style={styles.kontrataKrye}>
          <Text style={[styles.titulli, styles.flex]}>{tx.vizita.deshmiteQeDergon}</Text>
          <View style={styles.numriDeshmive}>
            <Text maxFontSizeMultiplier={1.1} style={styles.numriDeshmiveTeksti}>3</Text>
          </View>
        </View>
        {DESHMITE.map((d, i) => (
          <View key={d.titulli} style={[styles.deshmi, i > 0 && styles.ndarjeSiper]}>
            <View style={styles.deshmiIkona}>
              <UrezaIcon name={d.icon} size={22} color={colors.petrol} />
            </View>
            <View style={styles.deshmiTekst}>
              <Text style={styles.deshmiTitulli}>{d.titulli}</Text>
              <Text style={styles.tekst}>{d.nen}</Text>
            </View>
            <View style={styles.deshmiNr}>
              <Text maxFontSizeMultiplier={1.1} style={styles.deshmiNrTeksti}>{i + 1}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.tekst}>{tx.vizita.kurTeJesh}</Text>
        {vizita.lloji === "kujdes" ? <Text style={styles.tekst}>{tx.vizita.tePrinderit}</Text> : null}
      </View>

      <View style={styles.karta}>
        <View style={styles.kontrataKrye}>
          <View style={styles.deshmiIkona}>
            <UrezaIcon name="doc" size={22} color={colors.petrol} />
          </View>
          <Text style={[styles.titulli, styles.flex]}>{tx.vizita.kontrataTrepaleshe}</Text>
        </View>
        <PikaEKontrates tekst={tx.vizita.palet(vizita.cmimi, pjesaEMikut(vizita))} />
        <PikaEKontrates tekst={tx.vizita.demi} />
        <PikaEKontrates tekst={tx.vizita.pavarur} />
        <Pressable
          style={styles.kontrataLidhje}
          onPress={() => router.push({ pathname: "/kontrata/[id]", params: { id: vizita.id } })}
          accessibilityRole="link"
        >
          <Text style={styles.kontrataLidhjeTeksti}>{tx.vizita.hapKontratenPdf}</Text>
          <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
        </Pressable>
        {paProfil ? (
          <Pressable style={styles.paProfil} onPress={() => router.push("/profili")} accessibilityRole="button">
            <UrezaIcon name="warning" size={18} color={colors.kujdes} strokeWidth={2.2} />
            <Text style={styles.paProfilTeksti}>{tx.vizita.paProfil}</Text>
            <UrezaIcon name="chevron" size={18} color={colors.kujdes} strokeWidth={2.4} />
          </Pressable>
        ) : (
          <Kutia
            zgjedhur={kontrata}
            onPress={() => setKontrata((x) => !x)}
            teksti={`${DEKLARATA_E_MIKUT} ${tx.vizita.deklarataShenim}`}
          />
        )}
      </View>

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

      {/* strong yes, quiet no: the Miku should never accept by accident or hunt for the way out */}
      <Butoni
        etiketa={tx.vizita.prano(pjesaEMikut(vizita))}
        ikonaMajtas="check"
        onPress={prano}
        duke={duke}
        style={(!kontrata || paProfil) && styles.disabled}
        accessibilityLabel={tx.vizita.pranoEtiketa(pjesaEMikut(vizita))}
      />
      <Butoni etiketa={tx.vizita.joTani} varianti="i_lehte" onPress={kthehu} joAktiv={duke} />
    </EkraniMeHero>
  );
}

// The contract of the visit: who has accepted it, and the way to read it.
function KartaEKontrates({ vizitaId }: { vizitaId: string }) {
  const router = useRouter();
  const tx = useTekstet();
  const { burimi, dhenat } = useKontrata(vizitaId);
  if (burimi === "duke_ngarkuar") return null;
  const klienti = dhenat?.pelqimiAt ?? null;
  const miku = dhenat?.kontrataPranuarAt ?? null;
  const teDy = klienti !== null && miku !== null;
  return (
    <Pressable
      style={styles.karta}
      onPress={() => router.push({ pathname: "/kontrata/[id]", params: { id: vizitaId } })}
      accessibilityRole="button"
      accessibilityLabel={tx.vizita.hapKontratenEtiketa}
    >
      <View style={styles.kontrataKrye}>
        <View style={styles.deshmiIkona}>
          <UrezaIcon name="doc" size={22} color={colors.petrol} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.titulli}>{tx.vizita.kontrata}</Text>
          <Text style={styles.tekst}>
            {burimi === "mungon"
              ? tx.vizita.kontrataMungon
              : teDy
                ? tx.vizita.kontrataTeDy
                : miku === null
                  ? tx.vizita.kontrataPretMikun
                  : tx.vizita.kontrataPretKlientin}
          </Text>
        </View>
        <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
      </View>
      {burimi === "supabase" ? (
        <View style={styles.kontrataPalet}>
          <ShenjaEPales emri={tx.vizita.klienti} kur={klienti} />
          <ShenjaEPales emri={tx.vizita.miku} kur={miku} />
        </View>
      ) : null}
    </Pressable>
  );
}

function ShenjaEPales({ emri, kur }: { emri: string; kur: string | null }) {
  const tx = useTekstet();
  return (
    <View style={[styles.pala, kur ? styles.palaPo : styles.palaJo]}>
      <UrezaIcon name={kur ? "check" : "clock"} size={14} color={kur ? colors.ok : colors.kujdes} strokeWidth={2.6} />
      <Text style={[styles.palaTeksti, { color: kur ? colors.ok : colors.kujdes }]}>
        {tx.vizita.pala(emri, kur ? dataShkurt(tx, kur.slice(0, 10)) : null)}
      </Text>
    </View>
  );
}

function PikaEKontrates({ tekst }: { tekst: string }) {
  return (
    <View style={styles.kontrataPika}>
      <UrezaIcon name="check" size={16} color={colors.teal} strokeWidth={2.6} />
      <Text style={[styles.tekst, styles.flex]}>{tekst}</Text>
    </View>
  );
}

function Rresht({
  etiketa,
  vlera,
  fundit,
  distinktiv,
  shenja,
}: {
  etiketa: string;
  vlera: string;
  fundit?: boolean;
  distinktiv?: string; // a small green badge under the value (e.g. a verified Miku)
  shenja?: { ikona: IconName; teksti: string; bg: string; fg: string }; // any other badge (urgent, package)
}) {
  return (
    <View style={[styles.rreshti, !fundit && styles.ndarje]}>
      <Text style={styles.etiketa}>{etiketa}</Text>
      <View style={styles.vleraKolona}>
        <Text style={styles.vlera}>{vlera}</Text>
        {distinktiv ? (
          <View style={styles.distinktiv}>
            <UrezaIcon name="shield" size={14} color={colors.ok} strokeWidth={2.4} />
            <Text style={styles.distinktivTeksti}>{distinktiv}</Text>
          </View>
        ) : null}
        {shenja ? (
          <View style={[styles.distinktiv, { backgroundColor: shenja.bg }]}>
            <UrezaIcon name={shenja.ikona} size={13} color={shenja.fg} strokeWidth={2.5} />
            <Text style={[styles.distinktivTeksti, { color: shenja.fg }]}>{shenja.teksti}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  kontrataKrye: { flexDirection: "row", alignItems: "center", gap: 12 },
  kontrataPika: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  kontrataPalet: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pala: { flexDirection: "row", alignItems: "center", gap: 6, height: 28, paddingHorizontal: 10, borderRadius: 14 },
  palaPo: { backgroundColor: colors.okBg },
  palaJo: { backgroundColor: colors.kujdesBg },
  palaTeksti: { fontSize: 14, fontFamily: font.w700 },
  kontrataLidhje: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  kontrataLidhjeTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  paProfil: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.kujdesBg,
  },
  paProfilTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  vleraKolona: { flexShrink: 1, alignItems: "flex-end", gap: 4 },
  distinktiv: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    minHeight: 24,
    borderRadius: 12,
    backgroundColor: colors.okBg,
  },
  distinktivTeksti: { flexShrink: 1, color: colors.ok, fontSize: 12, fontFamily: font.w800 },
  tabet: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: "#E3EAF0" },
  tab: { flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  tabAktiv: {
    backgroundColor: colors.white,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 1,
  },
  tabText: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
  tabTextAktiv: { color: colors.petrol, fontFamily: font.w800 },
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 8 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  tekst: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  udhezime: { color: colors.ink, fontSize: 16, lineHeight: 24, fontFamily: font.w500, marginBottom: 6 },
  rreshti: { minHeight: 52, paddingVertical: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  ndarje: { borderBottomWidth: 1, borderBottomColor: "#EDF1F4" },
  etiketa: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w600 },
  vlera: { color: colors.ink, fontSize: 16, fontFamily: font.w700, textAlign: "right" },
  anulim: { gap: 8 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  anuloButon: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.vizita,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  anuloText: { color: colors.vizita, fontSize: 16, fontFamily: font.w700 },
  konfirmim: { gap: 10, padding: 16, borderRadius: 16, backgroundColor: "#FDECEA" },
  konfirmimTekst: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  konfirmimLabel: { flex: 1, color: "#7A1F1B", fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  anuloPlote: { backgroundColor: colors.vizita },
  anuloPloteText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  jo: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  joText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500, textAlign: "center" },
  primary: { height: 56, borderRadius: 16, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  sukses: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.okBg,
  },
  suksesText: { flex: 1, color: colors.ok, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  deshmi: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 },
  ndarjeSiper: { borderTopWidth: 1, borderTopColor: "#EDF1F4" },
  deshmiNr: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  deshmiNrTeksti: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800 },
  numriDeshmive: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ikonaBg,
  },
  numriDeshmiveTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  fitimi: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 20, gap: 10, ...hija.karta },
  fitimiKrye: { flexDirection: "row", alignItems: "center", gap: 12 },
  fitimiKicker: { color: colors.letra, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  fitimiShuma: { color: colors.white, fontSize: 34, lineHeight: 58, letterSpacing: -1, fontFamily: font.w800 },
  fitimiEuro: { color: colors.letra, fontSize: 34, fontFamily: font.w800 },
  fitimiIkona: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  fitimiNen: { color: colors.onHeroText, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  fitimiChipat: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 2 },
  fitimiChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    paddingVertical: 2,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  fitimiChipSot: { backgroundColor: colors.amber },
  fitimiChipTeksti: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
  fitimiChipTekstiSot: { color: colors.ink },
  deshmiIkona: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  deshmiTekst: { flex: 1, gap: 1 },
  deshmiTitulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
});
