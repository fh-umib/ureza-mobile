import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FletaModale } from "@/components/FletaModale";
import { StatusiChip } from "@/components/StatusiChip";
import { UrezaIcon } from "@/components/UrezaIcon";
import { Butoni } from "@/components/ui/Butoni";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font } from "@/constants/ureza";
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
import { dataEPlote, dataNeTekst, titulliIVizites } from "@/lib/vizitat";

// "Pagesat" (Admin only, opened from Paneli): the money that moved outside the app, written down
// (supabase/pagesat.sql). A plain first look; the design is Tringa's issue.

type Filtri = "per_tu_bere" | "te_gjitha";

const ngjyrat = {
  kujdes: { bg: colors.kujdesBg, tekst: colors.kujdes },
  petrol: { bg: colors.ikonaBg, tekst: colors.petrol },
  gabim: { bg: colors.errorBg, tekst: colors.error },
  ok: { bg: colors.okBg, tekst: colors.ok },
} as const;

export default function Pagesat() {
  const router = useRouter();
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
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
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
          <View style={styles.karta}>
            <Text style={styles.titulli}>Përmbledhja</Text>
            <Rresht etiketa="Klientët pagu" vlera={euroNeTekst(permbledhja.hyrje)} />
            <Rresht etiketa="Mikut u dhamë" vlera={euroNeTekst(permbledhja.dalje)} />
            <Rresht etiketa="Rimbursime" vlera={euroNeTekst(permbledhja.rimbursime)} />
            <Rresht etiketa="Te Urëza" vlera={euroNeTekst(permbledhja.neArke)} theksuar />
            <Rresht etiketa="Vizita të paguara" vlera={String(permbledhja.vizitaTePaguara)} />
            <Rresht etiketa="I detyrohemi Mikut" vlera={euroNeTekst(permbledhja.detyrimeMikut)} />
            <Rresht etiketa="Rimbursime në pritje" vlera={String(permbledhja.rimbursimeNePritje)} />
            <Rresht etiketa="Klientë pa paguar" vlera={String(permbledhja.paPaguar)} />
            <Text style={styles.nen}>{PAGESA_NE_PROTOTIP}</Text>
          </View>

          <View style={styles.filtrat}>
            {(
              [
                ["per_tu_bere", `Për t'u bërë (${meGjendje.filter((x) => x.g.hapat.length > 0).length})`],
                ["te_gjitha", `Të gjitha (${meGjendje.length})`],
              ] as const
            ).map(([vlera, emri]) => (
              <Pressable
                key={vlera}
                style={[styles.filtri, filtri === vlera && styles.filtriAktiv]}
                onPress={() => setFiltri(vlera)}
                accessibilityRole="button"
                accessibilityState={{ selected: filtri === vlera }}
              >
                <Text style={[styles.filtriText, filtri === vlera && styles.filtriTextAktiv]}>{emri}</Text>
              </Pressable>
            ))}
          </View>

          {neListe.length === 0 ? (
            <GjendjaBosh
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

function Rresht({ etiketa, vlera, theksuar = false }: { etiketa: string; vlera: string; theksuar?: boolean }) {
  return (
    <View style={styles.rresht}>
      <Text style={styles.etiketa}>{etiketa}</Text>
      <Text style={[styles.vlera, theksuar && styles.vleraTheksuar]}>{vlera}</Text>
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
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <Text style={styles.titulli}>Ref.: {ref}</Text>
        <StatusiChip statusi={v.statusi} />
      </View>
      <Text style={styles.nen}>
        {titulliIVizites(v.lloji)} · {dataEPlote(v.dataVizites)}
      </Text>
      <Text style={styles.nen}>
        Klienti: {v.klientiEmri ?? "—"} · Miku: {v.mikuEmri ?? "—"}
      </Text>

      <View style={styles.hapat}>
        {hapat.map((h) => (
          <View key={h} style={[styles.hapi, { backgroundColor: ngjyrat[HAPAT_E_PAGESES[h].ngjyra].bg }]}>
            <Text style={[styles.hapiText, { color: ngjyrat[HAPAT_E_PAGESES[h].ngjyra].tekst }]}>{HAPAT_E_PAGESES[h].emri}</Text>
          </View>
        ))}
      </View>

      {[g.klienti, g.miku, g.rimbursimi].map((x) => (x ? <RreshtIPageses key={x.id} pagesa={x} onAnulo={onAnulo} /> : null))}

      <View style={styles.butonat}>
        {mungojne.map((l) => (
          <Butoni
            key={l}
            etiketa={`Shëno: ${LLOJET_E_PAGESES[l].emri.toLowerCase()}`}
            varianti={g.hapat.some((h) => (h === "pret_klientin" && l === "klienti_pagoi") || (h === "paguaj_mikun" && l === "miku_u_pagua") || (h === "rimburso" && l === "rimbursim")) ? "kryesor" : "dytesor"}
            madhesia="e_vogel"
            ikonaMajtas={LLOJET_E_PAGESES[l].ikona}
            onPress={() => onShto(l)}
          />
        ))}
      </View>
    </View>
  );
}

function RreshtIPageses({ pagesa, onAnulo }: { pagesa: Pagesa; onAnulo: (p: Pagesa) => void }) {
  const menyra = MENYRAT.find((m) => m.vlera === pagesa.menyra)?.emri ?? pagesa.menyra;
  return (
    <View style={styles.pagesa}>
      <UrezaIcon name={LLOJET_E_PAGESES[pagesa.lloji].ikona} size={18} color={colors.petrol} />
      <View style={styles.flex}>
        <Text style={styles.pagesaTitulli}>
          {LLOJET_E_PAGESES[pagesa.lloji].emri}: {euroNeTekst(pagesa.shuma)}
        </Text>
        <Text style={styles.nen}>
          {menyra} · {dataEPlote(pagesa.paguarMe)}
          {pagesa.shenimi ? ` · ${pagesa.shenimi}` : ""}
        </Text>
      </View>
      <Pressable style={styles.anulo} onPress={() => onAnulo(pagesa)} accessibilityRole="button" accessibilityLabel="Anulo këtë pagesë">
        <Text style={styles.anuloText}>Anulo</Text>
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
  const sot = dataNeTekst(new Date());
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
      setShuma(String(shumaESugjeruar(forma.lloji, forma.g)).replace(".", ","));
      setMenyra("cash");
      setData(sot);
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
      <Text style={styles.label}>Shuma (€)</Text>
      <TextInput style={styles.input} value={shuma} onChangeText={setShuma} keyboardType="decimal-pad" accessibilityLabel="Shuma në euro" />

      <Text style={styles.label}>Si u pagua</Text>
      <View style={styles.filtrat}>
        {MENYRAT.map((m) => (
          <Pressable
            key={m.vlera}
            style={[styles.filtri, menyra === m.vlera && styles.filtriAktiv]}
            onPress={() => setMenyra(m.vlera)}
            accessibilityRole="button"
            accessibilityState={{ selected: menyra === m.vlera }}
          >
            <Text style={[styles.filtriText, menyra === m.vlera && styles.filtriTextAktiv]}>{m.emri}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Data e pagesës (VVVV-MM-DD)</Text>
      <TextInput style={styles.input} value={data} onChangeText={setData} autoCapitalize="none" accessibilityLabel="Data e pagesës" />

      <Text style={styles.label}>Shënim (opsional)</Text>
      <TextInput
        style={styles.input}
        value={shenimi}
        onChangeText={setShenimi}
        maxLength={200}
        placeholder="p.sh. transfer bankar, nr. i transaksionit"
        accessibilityLabel="Shënim"
      />

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Butoni etiketa="Shëno pagesën" onPress={() => void ruaj()} duke={duke} />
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
      <Text style={styles.nen}>
        Shënimi nuk fshihet: mbetet në histori si i anuluar, me arsyen. Pastaj mund ta shënosh sërish saktë.
      </Text>
      <Text style={styles.label}>Arsyeja</Text>
      <TextInput
        style={[styles.input, styles.inputGjate]}
        value={arsyeja}
        onChangeText={setArsyeja}
        maxLength={200}
        multiline
        placeholder="p.sh. shuma u shënua gabim"
        accessibilityLabel="Arsyeja e anulimit"
      />
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Butoni etiketa="Anulo pagesën" varianti="rrezik" onPress={() => void ruaj()} duke={duke} joAktiv={arsyeja.trim().length < 10} />
    </FletaModale>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.line },
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  rresht: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  etiketa: { color: colors.textSecondary, fontSize: 15, fontFamily: font.w600 },
  vlera: { color: colors.ink, fontSize: 15, fontFamily: font.w800 },
  vleraTheksuar: { color: colors.petrol },
  shenim: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.ikonaBg },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 15, lineHeight: 22, fontFamily: font.w600 },
  filtrat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filtri: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, justifyContent: "center", backgroundColor: colors.white },
  filtriAktiv: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  filtriText: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  filtriTextAktiv: { color: colors.white },
  hapat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  hapi: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: "center" },
  hapiText: { fontSize: 13, fontFamily: font.w800 },
  pagesa: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.background },
  pagesaTitulli: { color: colors.ink, fontSize: 15, fontFamily: font.w700 },
  flex: { flex: 1, minWidth: 0 },
  anulo: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  anuloText: { color: colors.error, fontSize: 14, fontFamily: font.w700 },
  butonat: { gap: 8 },
  label: { color: colors.ink, fontSize: 15, fontFamily: font.w700 },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 16,
    fontFamily: font.w500,
    backgroundColor: colors.white,
  },
  inputGjate: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
});
