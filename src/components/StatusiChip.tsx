import { useTekstet } from "@/i18n";
import { STATUSET, type Statusi } from "@/lib/vizitat";

import { ChipiIGjendjes, type ToniIGjendjes } from "./ui/ChipiIGjendjes";

// The status of a visit, drawn with the state chip (icon + word, never colour alone). The words
// and icons come from STATUSET; the tone says what the status means for the reader.
const TONI: Record<Statusi, ToniIGjendjes> = {
  kerkuar: "pret",
  pranuar: "info",
  vizita: "info",
  raporti_gati: "gati",
  miratuar: "gati",
  kundershtuar: "problem",
};

export function StatusiChip({ statusi }: { statusi: Statusi }) {
  const t = useTekstet();
  const s = STATUSET[statusi] ?? STATUSET.kerkuar;
  const teksti = t.statuset[statusi] ?? s.emri;
  return <ChipiIGjendjes toni={TONI[statusi] ?? "pret"} teksti={teksti} ikona={s.icon} madhesia="e_madhe" />;
}
