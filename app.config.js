// Shton çelësin e Google Maps për Android mbi app.json, kur ekziston.
// Çelësi nuk shkruhet kurrë këtu: vjen nga variabla GOOGLE_MAPS_API_KEY
// (te expo.dev → Environment variables për build-et, ose te .env lokalisht).
// Pa çelës, harta e Google në APK e mbyll aplikacionin ("API key not found"),
// prandaj extra.hartaGoogle i thotë aplikacionit ta tregojë hartën e vizatuar
// (src/lib/harta.ts). Expo Go dhe iPhone nuk kanë nevojë për çelës.

//
// Njoftimet në Android kërkojnë google-services.json nga Firebase. Skedari nuk hyn në GitHub:
// te expo.dev vendoset si variabël skedari GOOGLE_SERVICES_JSON, lokalisht në rrënjën e projektit.
// Pa të, aplikacioni ndërtohet dhe punon, vetëm pa njoftime nga serveri në Android.

const fs = require("fs");
const path = require("path");

const celesi = process.env.GOOGLE_MAPS_API_KEY || "";
const firebaseLokal = path.join(__dirname, "google-services.json");
const firebase = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(firebaseLokal) ? firebaseLokal : null);

module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, ...(firebase ? { googleServicesFile: firebase } : {}) },
  extra: { ...config.extra, hartaGoogle: celesi.length > 0 },
  plugins: [...(config.plugins ?? []), ["react-native-maps", { androidGoogleMapsApiKey: celesi }]],
});
