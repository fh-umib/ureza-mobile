// Shton çelësin e Google Maps për Android mbi app.json, kur ekziston.
// Çelësi nuk shkruhet kurrë këtu: vjen nga variabla GOOGLE_MAPS_API_KEY
// (te expo.dev → Environment variables për build-et, ose te .env lokalisht).
// Pa çelës, harta e Google në APK e mbyll aplikacionin ("API key not found"),
// prandaj extra.hartaGoogle i thotë aplikacionit ta tregojë hartën e vizatuar
// (src/lib/harta.ts). Expo Go dhe iPhone nuk kanë nevojë për çelës.

const celesi = process.env.GOOGLE_MAPS_API_KEY || "";

module.exports = ({ config }) => ({
  ...config,
  extra: { ...config.extra, hartaGoogle: celesi.length > 0 },
  plugins: [...(config.plugins ?? []), ["react-native-maps", { androidGoogleMapsApiKey: celesi }]],
});
