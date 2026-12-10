import Svg, { Circle, Path, Rect } from "react-native-svg";

// The Urëza mark (concept C from the professor's brand kit, 9 Dec 2026): an arch with the two dots
// of the ë, paper #F5F1E8 and amber #E0A84A on petrol #175568, the same drawing as the app icon
// (assets/images/icon.png), measured on its 1024 grid. `size` stays the same as before, so the
// screens that use it do not move.
export function UrezaLogo({ size = 60 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Logoja e Urëzës">
      <Rect x="8" y="8" width="1008" height="1008" rx="250" fill="#175568" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="16" />
      {/* the arch: outer radius 284, inner 156, legs down to 830 */}
      <Path d="M292 830V632A220 220 0 0 1 732 632V830" fill="none" stroke="#F5F1E8" strokeWidth="128" />
      <Circle cx="427" cy="252" r="60" fill="#F5F1E8" />
      <Circle cx="597" cy="252" r="60" fill="#E0A84A" />
    </Svg>
  );
}
