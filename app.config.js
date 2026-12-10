// Shton çelësin e Google Maps për Android mbi app.json.
// Çelësi nuk shkruhet kurrë këtu: vjen nga variabla GOOGLE_MAPS_API_KEY
// (te expo.dev → Environment variables për build-et, ose te .env lokalisht).
// Pa çelës, harta në APK e mbyll aplikacionin ("API key not found"),
// prandaj një build Android në EAS ndalet që në fillim nëse çelësi mungon.
// Expo Go nuk ka nevojë për të.

const celesi = process.env.GOOGLE_MAPS_API_KEY;

if (process.env.EAS_BUILD_PLATFORM === "android" && !celesi) {
  throw new Error(
    "Mungon GOOGLE_MAPS_API_KEY: shtoje te expo.dev → Environment variables (preview dhe production).",
  );
}

module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ["react-native-maps", { androidGoogleMapsApiKey: celesi ?? "" }],
  ],
});
