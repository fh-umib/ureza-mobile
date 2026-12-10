// Colors of the Urëza brand (the professor's brand kit, 9 Dec 2026): petrol for the brand, ink
// for text, paper for the report and the welcome, one light (drita) only for the logo's dot and a
// small accent, and night for dark surfaces. No mint and no Expo blue. Text on drita or amber is
// always ink, never a light colour (1.9:1 would not read).
export const colors = {
  ink: "#173C48",
  textSecondary: "#4A626E",
  petrol: "#175568",
  hero: "#173F4E",
  teal: "#17695A",
  // the paper of a document: the report, the welcome, and accents on dark surfaces
  letra: "#F5F1E8",
  // the light of the logo: its dot and one small accent (always with ink text on it)
  drita: "#E0A84A",
  // dark surfaces (the header, the Play Store graphics)
  nata: "#10303B",
  // the small warm accent (urgent, "today"): the brand's light, with ink text on it
  amber: "#E0A84A",
  line: "#D3DEE4",
  inputBorder: "#7C949F",
  background: "#F5F8FA",
  white: "#FFFFFF",
  onHeroText: "#D6E6EA",
  error: "#9B2C2C",
  errorBg: "#FBEFEE",
  errorLine: "#EBC8C5",
  // the light tint behind small icons on cards (a pale petrol, no longer mint)
  ikonaBg: "#E6EEF1",
  // the pale petrol behind something chosen or highlighted (a selected option, the AI summary)
  zgjedhurBg: "#F2F8FA",
  // states shown with colour + icon + words (freshness, map position): good, needs care, unknown
  okBg: "#E4F6EB",
  ok: "#1E6B3E",
  kujdesBg: "#FFF2DE",
  kujdes: "#8A5210",
  neutralBg: "#EEF1F3",
  neutral: "#5F6F77",
  // days that already have a visit in the calendar
  vizita: "#C9302C",
};

// Typeface: Figtree (Google Fonts), one family for the whole app. React Native picks a font by
// its family name, so each weight is its own family; use these instead of `fontWeight`.
export const font = {
  w400: "Figtree_400Regular",
  w500: "Figtree_500Medium",
  w600: "Figtree_600SemiBold",
  w700: "Figtree_700Bold",
  w800: "Figtree_800ExtraBold",
  // quoted words (a reason, a note), in italics
  w500i: "Figtree_500Medium_Italic",
  // Source Serif 4 (the professor's brand kit): titles and the report, so a report reads like a
  // document you could keep; Figtree stays for the interface
  serif400: "SourceSerif4_400Regular",
  serif400i: "SourceSerif4_400Regular_Italic",
  serif600: "SourceSerif4_600SemiBold",
  serif700: "SourceSerif4_700Bold",
} as const;

// The six type sizes of the brand: nothing else.
export const madhesia = { xs: 12, s: 14, m: 16, l: 20, xl: 26, xxl: 34 } as const;

// Shared shape tokens, so every card, button and chip uses the same radius and shadow.
export const rrezja = { karta: 22, kartaVogel: 18, butoni: 16, chip: 14, ikona: 12 } as const;

export const hija = {
  // cards on the light background: a soft, low shadow
  karta: {
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  // things that float above the screen (toasts)
  larte: {
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;
