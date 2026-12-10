import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

// Whether the real map (react-native-maps) can be shown.
// - iPhone: Apple Maps, no key needed.
// - Android in Expo Go: Expo Go has its own Google Maps key.
// - Android APK: only with our own Google Maps key (GOOGLE_MAPS_API_KEY at build time, see
//   app.config.js). Without it the map closes the app ("API key not found"), so the drawn map
//   of Kosovo is shown instead and the position is taken with the phone's GPS or typed.
// - Web: never.
const expoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const kaCelesGoogle = Constants.expoConfig?.extra?.hartaGoogle === true;

export const KA_HARTE_REALE =
  Platform.OS === "ios" || (Platform.OS === "android" && (expoGo || kaCelesGoogle));
