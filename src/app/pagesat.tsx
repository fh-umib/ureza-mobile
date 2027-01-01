import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FletaModale } from "@/components/FletaModale";
import { StatusiChip } from "@/components/StatusiChip";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { Butoni } from "@/components/ui/Butoni";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { numriIKontrates } from "@/lib/kontrata";
import { PAGESA_NE_PROTOTIP } from "@/lib/kushtet";
import {
  HAPAT_E_PAGESES,
  LLOJET_E_PAGESES,
  MENYRAT,
  euroNeTekst,
  pagesatEVizites,
  permbledhjaEPagesave,
  shumaESugjeruar,
  usePagesatEAdminit,
  type LlojiIPageses,
  type Menyra,
  type Pagesa,
  type PagesatEVizites,
  type VizitaPerPagese,
} from "@/lib/pagesat";
import { LLOJET_E_VIZITES, dataEPlote, dataNeTekst, dataShkurt, titulliIVizites } from "@/lib/vizitat";
import { kthehu } from "@/lib/kthehu";

// "Pagesat" (Admin only, opened from Paneli): the money that moved outside the app, written down
// (supabase/pagesat.sql). On top, what Urëza holds and what is still to do; then one card per
// visit with the step left as a coloured badge (colour + icon + word), the records, and the
// buttons to write the missing ones. A record is never changed: a wrong one is cancelled with a
// reason and stays in the history.

type Filtri = "per_tu_bere" | "te_gjitha";

const ngjyrat = {
  kujdes: { bg: colors.kujdesBg, tekst: colors.kujdes, ikona: "clock" as IconName },
  petrol: { bg: colors.ikonaBg, tekst: colors.petrol, ikona: "star" as IconName },
  gabim: { bg: colors.errorBg, tekst: colors.error, ikona: "warning" as IconName },
  ok: { bg: colors.okBg, tekst: colors.ok, ikona: "check" as IconName },
} as const;

// each kind of record keeps one colour everywhere on the screen
const NGJYRAT_E_LLOJIT: Record<LlojiIPageses, { bg: string; fg: string }> = {
  klienti_pagoi: { bg: colors.okBg, fg: colors.ok },
  miku_u_pagua: { bg: colors.ikonaBg, fg: colors.petrol },
  rimbursim: { bg: colors.errorBg, fg: colors.error },
};

export default function Pagesat() {
  const p = usePagesatEAdminit();
  const [filtri, setFiltri] = useState<Filtri>("per_tu_bere");
  const [forma, setForma] = useState<{ vizita: VizitaPerPagese; lloji: LlojiIPageses; g: PagesatEVizites } | null>(null);
  const [anulo, setAnulo] = useState<Pagesa | null>(null);

  const permbledhja = permbledhjaEPagesave(p.vizitat, p.pagesat);
  const meGjendje = p.vizitat.map((v) => ({ v, g: pagesatEVizites(v, p.pagesat) }));
  const neListe = filtri === "te_gjitha" ? meGjendje : meGjendje.filter((x) => x.g.hapat.length > 0);
  const paVizite = p.pagesat.filter((x) => x.vizitaId === null);

  return (
    <EkraniMeHero
      kicker="ADMIN · PAGESAT"
      title="Pagesat"
      subtitle="Paratë që lëvizin jashtë aplikacionit, të shënuara."
      kthehu={{ etiketa: "Mbrapa", onPress: kthehu }}
    >
      {p.burimi === "duke_ngarkuar" ? <SkeletiIKartes /> : null}

      {p.burimi === "pa_lidhje" ? (
        <GjendjaBosh
          toni="gabim"
          ikona="warning"
          titulli="Pagesat nuk u ngarkuan"
          teksti="Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri."
          veprimi={{ etiketa: "Provo përsëri", onPress: () => void p.rifresko() }}
        />
      ) : null}

      {p.burimi === "mungon" ? (
        <View style={styles.shenim}>
          <UrezaIcon name="warning" size={20} color={colors.petrol} />
          <Text style={styles.shenimText}>{p.gabim}</Text>
        </View>
      ) : null}

      {p.burimi === "supabase" ? (
        <>
          <KartaEPermbledhjes p={permbledhja} />

          <View style={styles.skedat} accessibilityRole="tablist">
            {(
              [
                ["per_tu_bere", "Për t'u bërë", meGjendje.filter((x) => x.g.hapat.length > 0).length],
                ["te_gjitha", "Të gjitha", meGjendje.length],
              ] as const
            ).map(([vlera, emri, n]) => {
              const aktiv = filtri === vlera;
              return (
                <Pressable
                  key={vlera}
                  style={[styles.skeda, aktiv && styles.skedaAktive]}
                  onPress={() => setFiltri(vlera)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktiv }}
                  accessibilityLabel={`${emri}: ${n}`}
                >
                  <Text style={[styles.skedaTeksti, aktiv && styles.skedaTekstiAktiv]}>{emri}</Text>
                  <View style={[styles.skedaNumri, aktiv && styles.skedaNumriAktiv]}>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.skedaNumriTeksti, aktiv && styles.skedaNumriTekstiAktiv]}>{n}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
              ikona={filtri === "per_tu_bere" ? "check" : "list"}
              titulli={filtri === "per_tu_bere" ? "Asgjë për t'u bërë" : "Ende asnjë vizitë me Mik"}
              teksti={
                filtri === "per_tu_bere"
                  ? "Çdo vizitë është e paguar dhe çdo Miku e ka marrë pjesën e vet."
                  : "Pagesat shfaqen këtu pasi një Miku ta pranojë një vizitë."
              }
            />
          ) : null}

          {neListe.map(({ v, g }) => (
            <KartaEVizites
              key={v.vizitaId}
              v={v}
              g={g}
              onShto={(lloji) => setForma({ vizita: v, lloji, g })}
              onAnulo={setAnulo}
            />
          ))}

          {paVizite.length > 0 ? (
            <View style={styles.karta}>
              <Text style={styles.titulli}>Pagesa të vizitave të fshira</Text>
              <Text style={styles.nen}>Llogaria u fshi, por shënimi i parave mbetet me numrin e kontratës.</Text>
              {paVizite.map((x) => (
                <RreshtIPageses key={x.id} pagesa={x} onAnulo={setAnulo} />
              ))}
            </View>
          ) : null}
        </>
      ) : null}

      <FormaEPageses forma={forma} mbyll={() => setForma(null)} shenoj={p.shenoj} />
      <FormaEAnulimit pagesa={anulo} mbyll={() => setAnulo(null)} anulo={p.anulo} />
    </EkraniMeHero>
  );
}

// What Urëza holds now as the big number, the three flows that make it, and what is left to do.
function KartaEPermbledhjes({ p }: { p: ReturnType<typeof permbledhjaEPagesave> }) {
  const rrjedhat: { ikona: IconName; etiketa: string; vlera: number; bg: string; fg: string }[] = [
    { ikona: "download", etiketa: "Hyrje nga klientët", vlera: p.hyrje, ...NGJYRAT_E_LLOJIT.klienti_pagoi },
    { ikona: "star", etiketa: "Mikut u dhamë", vlera: p.dalje, ...NGJYRAT_E_LLOJIT.miku_u_pagua },
    { ikona: "back", etiketa: "Rimbursime", vlera: p.rimbursime, ...NGJYRAT_E_LLOJIT.rimbursim },
  ];
  const detyrat: { ikona: IconName; teksti: string; bg: string; fg: string }[] = [
    ...(p.paPaguar > 0
      ? [{ ikona: "clock" as const, teksti: `${p.paPaguar} ${p.paPaguar === 1 ? "klient pa paguar" : "klientë pa paguar"}`, bg: colors.kujdesBg, fg: colors.kujdes }]
      : []),
    ...(p.detyrimeMikut > 0
      ? [{ ikona: "star" as const, teksti: `I detyrohemi Mikut ${euroNeTekst(p.detyrimeMikut)}`, bg: colors.ikonaBg, fg: colors.petrol }]
      : []),
    ...(p.rimbursimeNePritje > 0
      ? [{ ikona: "warning" as const, teksti: `${p.rimbursimeNePritje} ${p.rimbursimeNePritje === 1 ? "rimbursim në pritje" : "rimbursime në pritje"}`, bg: colors.errorBg, fg: colors.error }]
      : []),
  ];
  return (
    <View style={styles.permbledhja}>
      <View accessible accessibilityLabel={`Te Urëza: ${euroNeTekst(p.neArke)}. ${p.vizitaTePaguara} ${p.vizitaTePaguara === 1 ? "vizitë e paguar" : "vizita të paguara"}.`}>
        <Text style={styles.permbledhjaKicker}>TE URËZA TANI</Text>
        <Text style={styles.permbledhjaShuma}>{euroNeTekst(p.neArke)}</Text>
        <Text style={styles.permbledhjaNen}>
          {p.vizitaTePaguara} {p.vizitaTePaguara === 1 ? "vizitë e paguar" : "vizita të paguara"}
        </Text>
      </View>
      <View style={styles.rrjedhat}>
        {rrjedhat.map((r) => (
          <View key={r.etiketa} style={styles.rrjedha} accessible accessibilityLabel={`${r.etiketa}: ${euroNeTekst(r.vlera)}`}>
            <View style={[styles.rrjedhaIkona, { backgroundColor: r.bg }]}>
              <UrezaIcon name={r.ikona} size={16} color={r.fg} strokeWidth={2.4} />
            </View>
            <Text style={styles.rrjedhaVlera}>{euroNeTekst(r.vlera)}</Text>
            <Text style={styles.rrjedhaEtiketa} numberOfLines={2}>
              {r.etiketa}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.detyrat}>
        {detyrat.length === 0 ? (
          <View style={[styles.distinktiv, { backgroundColor: colors.okBg }]}>
            <UrezaIcon name="check" size={13} color={colors.ok} strokeWidth={2.6} />
            <Text style={[styles.distinktivTeksti, { color: colors.ok }]}>Çdo gjë në rregull</Text>
          </View>
        ) : (
          detyrat.map((d) => (
            <View key={d.teksti} style={[styles.distinktiv, { backgroundColor: d.bg }]}>
              <UrezaIcon name={d.ikona} size={13} color={d.fg} strokeWidth={2.6} />
              <Text style={[styles.distinktivTeksti, { color: d.fg }]}>{d.teksti}</Text>
            </View>
          ))
        )}
      </View>
      <Text style={styles.permbledhjaShenim}>{PAGESA_NE_PROTOTIP}</Text>
    </View>
  );
}

function KartaEVizites({
  v,
  g,
  onShto,
  onAnulo,
}: {
  v: VizitaPerPagese;
  g: PagesatEVizites;
  onShto: (lloji: LlojiIPageses) => void;
  onAnulo: (p: Pagesa) => void;
}) {
  const ref = numriIKontrates({ kontrataNr: v.kontrataNr, krijuarAt: v.krijuarAt, vizitaId: v.vizitaId });
  const hapat = g.hapat.length ? g.hapat : (["ne_rregull"] as const);
  const mungojne = (["klienti_pagoi", "miku_u_pagua", "rimbursim"] as const).filter(
    (l) => !(l === "klienti_pagoi" ? g.klienti : l === "miku_u_pagua" ? g.miku : g.rimbursimi),
  );
  // a button is filled only when it is the step that is due; the others stay quiet
  const eRadhes = (l: LlojiIPageses) =>
    g.hapat.some(
      (h) =>
        (h === "pret_klientin" && l === "klienti_pagoi") ||
        (h === "paguaj_mikun" && l === "miku_u_pagua") ||
        (h === "rimburso" && l === "rimbursim"),
    );
  const ikona = LLOJET_E_VIZITES.find((l) => l.vlera === v.lloji)?.icon ?? "home";
  const regjistrime = [g.klienti, g.miku, g.rimbursimi].filter((x): x is Pagesa => x !== null);
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <View style={styles.kryeIkona}>
          <UrezaIcon name={ikona} size={20} color={colors.petrol} strokeWidth={2.2} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.titulli}>Ref.: {ref}</Text>
          <Text style={styles.nen}>
            {titulliIVizites(v.lloji)} · {dataShkurt(v.dataVizites)}
          </Text>
        </View>
        <StatusiChip statusi={v.statusi} />
      </View>

      {/* who pays whom: the client to Urëza, Urëza to the Miku */}
      <View style={styles.palet} accessible accessibilityLabel={`Klienti: ${v.klientiEmri ?? "pa emër"}. Miku: ${v.mikuEmri ?? "pa emër"}.`}>
        <View style={styles.pala}>
          <UrezaIcon name="user" size={14} color={colors.textSecondary} strokeWidth={2.4} />
          <Text style={styles.palaTeksti} numberOfLines={1}>
            {v.klientiEmri ?? "Klienti"}
          </Text>
        </View>
        <UrezaIcon name="arrow" size={16} color={colors.textSecondary} strokeWidth={2.4} />
        <View style={styles.pala}>
          <UrezaIcon name="compass" size={14} color={colors.textSecondary} strokeWidth={2.4} />
          <Text style={styles.palaTeksti} numberOfLines={1}>
            {v.mikuEmri ?? "Miku"}
          </Text>
        </View>
      </View>

      <View style={styles.hapat}>
        {hapat.map((h) => {
          const n = ngjyrat[HAPAT_E_PAGESES[h].ngjyra];
          return (
            <View key={h} style={[styles.distinktiv, { backgroundColor: n.bg }]}>
              <UrezaIcon name={n.ikona} size={13} color={n.tekst} strokeWidth={2.6} />
              <Text style={[styles.distinktivTeksti, { color: n.tekst }]}>{HAPAT_E_PAGESES[h].emri}</Text>
            </View>
          );
        })}
      </View>

      {regjistrime.length > 0 ? (
        <View style={styles.regjistrimet}>
          {regjistrime.map((x) => (
            <RreshtIPageses key={x.id} pagesa={x} onAnulo={onAnulo} />
          ))}
        </View>
      ) : null}

      {mungojne.length > 0 ? (
        <View style={styles.butonat}>
          {mungojne.map((l) => (
            <Butoni
              key={l}
              etiketa={`Shëno: ${LLOJET_E_PAGESES[l].emri.toLowerCase()}`}
              varianti={eRadhes(l) ? "kryesor" : "dytesor"}
              madhesia="e_vogel"
              ikonaMajtas={LLOJET_E_PAGESES[l].ikona}
              onPress={() => onShto(l)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function RreshtIPageses({ pagesa, onAnulo }: { pagesa: Pagesa; onAnulo: (p: Pagesa) => void }) {
  const menyra = MENYRAT.find((m) => m.vlera === pagesa.menyra)?.emri ?? pagesa.menyra;
  const n = NGJYRAT_E_LLOJIT[pagesa.lloji];
  return (
    <View style={styles.pagesa}>
      <View style={[styles.pagesaIkona, { backgroundColor: n.bg }]}>
        <UrezaIcon name={LLOJET_E_PAGESES[pagesa.lloji].ikona} size={16} color={n.fg} strokeWidth={2.5} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.pagesaTitulli}>{LLOJET_E_PAGESES[pagesa.lloji].emri}</Text>
        <Text style={styles.nen} numberOfLines={2}>
          {menyra} · {dataShkurt(pagesa.paguarMe)}
          {pagesa.shenimi ? ` · ${pagesa.shenimi}` : ""}
        </Text>
      </View>
      <Text style={[styles.pagesaShuma, { color: n.fg }]}>{euroNeTekst(pagesa.shuma)}</Text>
      <Pressable
        style={({ pressed }) => [styles.anulo, pressed && styles.shtypur]}
        onPress={() => onAnulo(pagesa)}
        accessibilityRole="button"
        accessibilityLabel={`Anulo: ${LLOJET_E_PAGESES[pagesa.lloji].emri} ${euroNeTekst(pagesa.shuma)}`}
      >
        <UrezaIcon name="close" size={16} color={colors.error} strokeWidth={2.6} />
      </Pressable>
    </View>
  );
}

function FormaEPageses({
  forma,
  mbyll,
  shenoj,
}: {
  forma: { vizita: VizitaPerPagese; lloji: LlojiIPageses; g: PagesatEVizites } | null;
  mbyll: () => void;
  shenoj: ReturnType<typeof usePagesatEAdminit>["shenoj"];
}) {
  const toast = useToast();
  const tani = new Date();
  const sot = dataNeTekst(tani);
  const dje = dataNeTekst(new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() - 1));
  const [dita, setDita] = useState<"sot" | "dje" | "tjeter">("sot");
  const [shuma, setShuma] = useState("");
  const [menyra, setMenyra] = useState<Menyra>("cash");
  const [data, setData] = useState(sot);
  const [shenimi, setShenimi] = useState("");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [hapurPer, setHapurPer] = useState<string | null>(null);

  // a new form each time it opens: the suggested amount, today, cash
  const celesi = forma ? `${forma.vizita.vizitaId}:${forma.lloji}` : null;
  if (celesi !== hapurPer) {
    setHapurPer(celesi);
    if (forma) {
      setShuma(String(shumaESugjeruar(forma.lloji, forma.g, forma.vizita.cmimi, forma.vizita.urgjente)).replace(".", ","));
      setMenyra("cash");
      setData(sot);
      setDita("sot");
      setShenimi("");
      setGabim(null);
    }
  }

  async function ruaj() {
    if (!forma) return;
    const n = Number(shuma.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      setGabim("Shkruaj shumën në euro, p.sh. 15 ose 12,50.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      setGabim("Shkruaj datën si VVVV-MM-DD, p.sh. 2026-12-04.");
      return;
    }
    setDuke(true);
    const g = await shenoj({
      vizitaId: forma.vizita.vizitaId,
      lloji: forma.lloji,
      shuma: Math.round(n * 100) / 100,
      menyra,
      paguarMe: data,
      shenimi: shenimi.trim() || null,
    });
    setDuke(false);
    if (g) {
      setGabim(g);
      return;
    }
    toast.sukses("Pagesa u shënua.");
    mbyll();
  }

  return (
    <FletaModale hapur={forma !== null} mbyll={() => !duke && mbyll()} titulli={forma ? LLOJET_E_PAGESES[forma.lloji].emri : "Pagesa"}>
      {forma ? (
        <View style={styles.fletaKrye}>
          <View style={[styles.pagesaIkona, { backgroundColor: NGJYRAT_E_LLOJIT[forma.lloji].bg }]}>
            <UrezaIcon name={LLOJET_E_PAGESES[forma.lloji].ikona} size={16} color={NGJYRAT_E_LLOJIT[forma.lloji].fg} strokeWidth={2.5} />
          </View>
          <Text style={[styles.nen, styles.flex]}>
            Ref.: {numriIKontrates({ kontrataNr: forma.vizita.kontrataNr, krijuarAt: forma.vizita.krijuarAt, vizitaId: forma.vizita.vizitaId })} ·{" "}
            {titulliIVizites(forma.vizita.lloji)}
          </Text>
        </View>
      ) : null}

      <Text style={styles.label}>Shuma</Text>
      <View style={styles.shumaKuti}>
        <TextInput
          style={styles.shumaInput}
          value={shuma}
          onChangeText={setShuma}
          keyboardType="decimal-pad"
          maxLength={7}
          accessibilityLabel="Shuma në euro"
        />
        <Text style={styles.shumaEuro}>€</Text>
      </View>
      {forma ? (
        <Text style={styles.nen}>Sugjeruar: {euroNeTekst(shumaESugjeruar(forma.lloji, forma.g, forma.vizita.cmimi, forma.vizita.urgjente))}</Text>
      ) : null}

      <Text style={styles.label}>Si u pagua</Text>
      <View style={styles.skedat} accessibilityRole="radiogroup">
        {MENYRAT.map((m) => {
          const aktiv = menyra === m.vlera;
          return (
            <Pressable
              key={m.vlera}
              style={[styles.skeda, aktiv && styles.skedaAktive]}
              onPress={() => setMenyra(m.vlera)}
              accessibilityRole="radio"
              accessibilityState={{ checked: aktiv }}
            >
              <Text style={[styles.skedaTeksti, aktiv && styles.skedaTekstiAktiv]}>{m.emri}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Kur</Text>
      <View style={styles.skedat} accessibilityRole="radiogroup">
        {(
          [
            ["sot", "Sot"],
            ["dje", "Dje"],
            ["tjeter", "Tjetër ditë"],
          ] as const
        ).map(([vlera, emri]) => {
          const aktiv = dita === vlera;
          return (
            <Pressable
              key={vlera}
              style={[styles.skeda, aktiv && styles.skedaAktive]}
              onPress={() => {
                setDita(vlera);
                if (vlera === "sot") setData(sot);
                if (vlera === "dje") setData(dje);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: aktiv }}
            >
              <Text style={[styles.skedaTeksti, aktiv && styles.skedaTekstiAktiv]}>{emri}</Text>
            </Pressable>
          );
        })}
      </View>
      {dita === "tjeter" ? (
        <TextInput
          style={styles.input}
          value={data}
          onChangeText={setData}
          autoCapitalize="none"
          placeholder="VVVV-MM-DD, p.sh. 2026-12-01"
          placeholderTextColor="#8FA3AC"
          accessibilityLabel="Data e pagesës, VVVV-MM-DD"
        />
      ) : (
        <Text style={styles.nen}>{/^\d{4}-\d{2}-\d{2}$/.test(data) ? dataEPlote(data) : data}</Text>
      )}

      <Text style={styles.label}>Shënim (opsional)</Text>
      <TextInput
        style={styles.input}
        value={shenimi}
        onChangeText={setShenimi}
        maxLength={200}
        placeholder="p.sh. transfer bankar, nr. i transaksionit"
        placeholderTextColor="#8FA3AC"
        accessibilityLabel="Shënim"
      />

      {gabim ? <Gabimi teksti={gabim} /> : null}
      <Butoni etiketa="Shëno pagesën" ikonaMajtas="check" onPress={() => void ruaj()} duke={duke} />
    </FletaModale>
  );
}

function FormaEAnulimit({
  pagesa,
  mbyll,
  anulo,
}: {
  pagesa: Pagesa | null;
  mbyll: () => void;
  anulo: ReturnType<typeof usePagesatEAdminit>["anulo"];
}) {
  const toast = useToast();
  const [arsyeja, setArsyeja] = useState("");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [hapurPer, setHapurPer] = useState<number | null>(null);
  if ((pagesa?.id ?? null) !== hapurPer) {
    setHapurPer(pagesa?.id ?? null);
    setArsyeja("");
    setGabim(null);
  }

  async function ruaj() {
    if (!pagesa) return;
    setDuke(true);
    const g = await anulo(pagesa.id, arsyeja.trim());
    setDuke(false);
    if (g) {
      setGabim(g);
      return;
    }
    toast.info("Pagesa u anulua. Mbetet në histori me arsyen.");
    mbyll();
  }

  return (
    <FletaModale hapur={pagesa !== null} mbyll={() => !duke && mbyll()} titulli="Anulo pagesën">
      {pagesa ? (
        <View style={styles.pagesa}>
          <View style={[styles.pagesaIkona, { backgroundColor: NGJYRAT_E_LLOJIT[pagesa.lloji].bg }]}>
            <UrezaIcon name={LLOJET_E_PAGESES[pagesa.lloji].ikona} size={16} color={NGJYRAT_E_LLOJIT[pagesa.lloji].fg} strokeWidth={2.5} />
          </View>
          <Text style={[styles.pagesaTitulli, styles.flex]}>{LLOJET_E_PAGESES[pagesa.lloji].emri}</Text>
          <Text style={[styles.pagesaShuma, { color: NGJYRAT_E_LLOJIT[pagesa.lloji].fg }]}>{euroNeTekst(pagesa.shuma)}</Text>
        </View>
      ) : null}
      <View style={styles.paralajmerim}>
        <UrezaIcon name="shield" size={18} color={colors.kujdes} strokeWidth={2.3} />
        <Text style={styles.paralajmerimTeksti}>
          Shënimi nuk fshihet: mbetet në histori si i anuluar, me arsyen. Pastaj mund ta shënosh sërish saktë.
        </Text>
      </View>
      <View style={styles.krye}>
        <Text style={[styles.label, styles.flex]}>Arsyeja</Text>
        <Text style={[styles.nen, arsyeja.trim().length >= 10 && { color: colors.ok }]}>
          {Math.min(arsyeja.trim().length, 10)}/10 shkronja
        </Text>
      </View>
      <TextInput
        style={[styles.input, styles.inputGjate]}
        value={arsyeja}
        onChangeText={setArsyeja}
        maxLength={200}
        multiline
        placeholder="p.sh. shuma u shënua gabim"
        placeholderTextColor="#8FA3AC"
        accessibilityLabel="Arsyeja e anulimit, të paktën 10 shkronja"
      />
      {gabim ? <Gabimi teksti={gabim} /> : null}
      <Butoni etiketa="Anulo pagesën" ikonaMajtas="close" varianti="rrezik" onPress={() => void ruaj()} duke={duke} joAktiv={arsyeja.trim().length < 10} />
    </FletaModale>
  );
}

function Gabimi({ teksti }: { teksti: string }) {
  return (
    <View style={styles.gabimKuti} accessibilityRole="alert">
      <UrezaIcon name="warning" size={18} color={colors.error} strokeWidth={2.4} />
      <Text style={styles.gabim}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 12, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85 },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  permbledhja: { backgroundColor: colors.hero, borderRadius: rrezja.karta, padding: 16, gap: 14, ...hija.karta },
  permbledhjaKicker: { color: colors.letra, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  permbledhjaShuma: { color: colors.white, fontSize: 34, lineHeight: 42, letterSpacing: -0.5, fontFamily: font.w800 },
  permbledhjaNen: { color: colors.onHeroText, fontSize: 14, fontFamily: font.w600 },
  permbledhjaShenim: { color: colors.onHeroText, fontSize: 12, lineHeight: 17, fontFamily: font.w500 },
  rrjedhat: { flexDirection: "row", gap: 8 },
  rrjedha: { flex: 1, gap: 3, padding: 10, borderRadius: 14, backgroundColor: colors.white },
  rrjedhaIkona: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  rrjedhaVlera: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  rrjedhaEtiketa: { color: colors.textSecondary, fontSize: 12, lineHeight: 15, fontFamily: font.w700 },
  detyrat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  distinktiv: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 28, paddingHorizontal: 10, borderRadius: 14, maxWidth: "100%" },
  distinktivTeksti: { fontSize: 12, fontFamily: font.w800, flexShrink: 1 },
  skedat: { flexDirection: "row", gap: 4, padding: 4, borderRadius: rrezja.butoni, backgroundColor: "#E3EAF0" },
  skeda: { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 6 },
  skedaAktive: { backgroundColor: colors.white, ...hija.karta },
  skedaTeksti: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  skedaTekstiAktiv: { color: colors.petrol, fontFamily: font.w800 },
  skedaNumri: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(23,85,104,0.10)" },
  skedaNumriAktiv: { backgroundColor: colors.petrol },
  skedaNumriTeksti: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800 },
  skedaNumriTekstiAktiv: { color: colors.white },
  palet: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.background },
  pala: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 6 },
  palaTeksti: { flexShrink: 1, color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  hapat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  regjistrimet: { borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 10 },
  pagesa: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingVertical: 6 },
  pagesaIkona: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  pagesaTitulli: { color: colors.ink, fontSize: 14, fontFamily: font.w800 },
  pagesaShuma: { fontSize: 16, fontFamily: font.w800 },
  anulo: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  butonat: { gap: 8 },
  fletaKrye: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  shumaKuti: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 60,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
  },
  shumaInput: { flex: 1, color: colors.ink, fontSize: 26, fontFamily: font.w800, paddingVertical: 8 },
  shumaEuro: { color: colors.teal, fontSize: 26, fontFamily: font.w800 },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 16,
    fontFamily: font.w500,
    backgroundColor: colors.white,
  },
  inputGjate: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" },
  paralajmerim: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.kujdesBg },
  paralajmerimTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, lineHeight: 19, fontFamily: font.w600 },
  gabimKuti: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabim: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
});
