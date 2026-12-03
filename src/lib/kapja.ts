import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

// Capturing evidence on the phone: the GPS position and a live photo. (The voice note is
// recorded in the evidence screen, with the expo-audio hooks.) Every function says what went
// wrong in Albanian instead of throwing.

export type Pozicioni = { gjeresia: number; gjatesia: number; saktesia: number };
export type Kapja<T> = { ok: true; vlera: T } | { ok: false; mesazh: string; anuluar?: boolean };

const KOHA_E_LEJUAR_MS = 25000;

export async function merrVendndodhjen(): Promise<Kapja<Pozicioni>> {
  try {
    const leja = await Location.requestForegroundPermissionsAsync();
    if (!leja.granted) {
      return { ok: false, mesazh: "Urëza nuk e ka lejen për vendndodhjen. Lejoje te Cilësimet të telefonit dhe provo përsëri." };
    }
    if (!(await Location.hasServicesEnabledAsync())) {
      return { ok: false, mesazh: "Vendndodhja është e fikur në telefon. Ndize dhe provo përsëri." };
    }
    const pozicioni = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((zgjidhe) => setTimeout(() => zgjidhe(null), KOHA_E_LEJUAR_MS)),
    ]);
    if (!pozicioni) {
      return { ok: false, mesazh: "Vendndodhja po vonon. Dil jashtë ose afrohu te dritarja dhe provo përsëri." };
    }
    // iOS and Android say when the position comes from a spoofing tool
    if (pozicioni.mocked) {
      return { ok: false, mesazh: "Vendndodhja duket e simuluar. Fikja aplikacionin që e ndryshon dhe provo përsëri." };
    }
    return {
      ok: true,
      vlera: {
        gjeresia: pozicioni.coords.latitude,
        gjatesia: pozicioni.coords.longitude,
        saktesia: pozicioni.coords.accuracy ?? 0,
      },
    };
  } catch {
    return { ok: false, mesazh: "Vendndodhja nuk u mor. Provo përsëri." };
  }
}

// A photo taken now with the camera. The gallery is never opened: the evidence must be from the visit.
export async function bejFoto(): Promise<Kapja<{ uri: string; mime: string }>> {
  try {
    const leja = await ImagePicker.requestCameraPermissionsAsync();
    if (!leja.granted) {
      return { ok: false, mesazh: "Urëza nuk e ka lejen për kamerën. Lejoje te Cilësimet të telefonit dhe provo përsëri." };
    }
    const rezultati = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.6,
      allowsEditing: false,
      exif: false,
    });
    if (rezultati.canceled || rezultati.assets.length === 0) return { ok: false, mesazh: "", anuluar: true };
    const asseti = rezultati.assets[0];
    return { ok: true, vlera: { uri: asseti.uri, mime: asseti.mimeType === "image/png" ? "image/png" : "image/jpeg" } };
  } catch {
    return { ok: false, mesazh: "Kamera nuk u hap. Provo përsëri." };
  }
}

// The client's own photo of a property (supabase/fotoja.sql): from the camera or the gallery, since
// a client abroad usually has the photo on the phone already. Not evidence, so the gallery is allowed.
// The picture is made smaller (at most 1280 px on its long side) and saved again as JPEG, which
// leaves out the phone's data inside the file (such as the GPS position where it was taken).
export const FOTO_PRONE_ANA_MAKS = 1280;

export async function zgjidhFotonEPrones(burimi: "kamera" | "galeria"): Promise<Kapja<{ uri: string }>> {
  try {
    if (burimi === "kamera") {
      const leja = await ImagePicker.requestCameraPermissionsAsync();
      if (!leja.granted) {
        return { ok: false, mesazh: "Urëza nuk e ka lejen për kamerën. Lejoje te Cilësimet të telefonit dhe provo përsëri." };
      }
    }
    const opsionet: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: false, exif: false };
    const rezultati =
      burimi === "kamera" ? await ImagePicker.launchCameraAsync(opsionet) : await ImagePicker.launchImageLibraryAsync(opsionet);
    if (rezultati.canceled || rezultati.assets.length === 0) return { ok: false, mesazh: "", anuluar: true };
    const a = rezultati.assets[0];

    const konteksti = ImageManipulator.manipulate(a.uri);
    const anaEGjate = Math.max(a.width, a.height);
    if (anaEGjate > FOTO_PRONE_ANA_MAKS) {
      konteksti.resize(a.width >= a.height ? { width: FOTO_PRONE_ANA_MAKS } : { height: FOTO_PRONE_ANA_MAKS });
    }
    const imazhi = await konteksti.renderAsync();
    const ruajtur = await imazhi.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
    return { ok: true, vlera: { uri: ruajtur.uri } };
  } catch {
    return { ok: false, mesazh: burimi === "kamera" ? "Kamera nuk u hap. Provo përsëri." : "Fotoja nuk u hap. Provo një tjetër." };
  }
}
