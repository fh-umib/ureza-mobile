import Svg, { Circle, Path, Rect } from "react-native-svg";

// The Urëza mark (concept C from the professor's brand kit, 9 Dec 2026): an arch with the two dots
// of the ë, paper #F5F1E8 and amber #E0A84A on petrol #175568, the same drawing as the app icon
// (the kit's master icon/svg/icon.svg, viewBox 18 18 72 72), on a rounded tile for the screens.
// `size` stays the same as before, so the screens that use it do not move.
export function UrezaLogo({ size = 60 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="18 18 72 72" accessibilityLabel="Logoja e Urëzës">
      <Rect x="18.5" y="18.5" width="71" height="71" rx="17.5" fill="#175568" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1" />
      {/* the arch and the dots, copied from the kit's master icon/svg/icon.svg */}
      <Path d="M38.5 76.45V62.45A15.5 15.5 0 0 1 69.5 62.45V76.45" fill="none" stroke="#F5F1E8" strokeWidth="9" />
      <Circle cx="48" cy="35.75" r="4.2" fill="#F5F1E8" />
      <Circle cx="60" cy="35.75" r="4.2" fill="#E0A84A" />
    </Svg>
  );
}
