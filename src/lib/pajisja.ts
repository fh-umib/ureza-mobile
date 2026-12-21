import { requireOptionalNativeModule } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Linking, Platform } from "react-native";

import { supabase } from "./supabase";

// The phone's side of the notifications (src/lib/njoftimet.ts): the permission, the push token and
// signing out. In a file of its own because sesioni.tsx needs it, and it must not import it back.

export const KANALI = "vizitat"; // the Android channel, the same name in supabase/njoftimet.sql

// The testers' APK from before this feature gets this code through EAS Update but has no native part
// of expo-notifications, and importing the library there would close the app at start. So it is
// loaded only where the phone has it; everywhere else (that APK, the web) notifications are off.
export const Notifications: typeof import("expo-notifications") | null =
  Platform.OS !== "web" && requireOptionalNativeModule("ExpoPushTokenManager")
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- see above
      (require("expo-notifications") as typeof import("expo-notifications"))
    : null;

// A push that arrives while the app is open still shows as a banner.
if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

let tokeni: string | null = null;

async function kanali(emri: string) {
  if (!Notifications || Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(KANALI, {
    name: emri,
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export type GjendjaELejes = "lejuar" | "pa_pyetur" | "refuzuar" | "pa_mbeshtetje";

export async function gjendjaELejes(): Promise<GjendjaELejes> {
  if (!Notifications || !Device.isDevice) return "pa_mbeshtetje";
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return "lejuar";
    return p.canAskAgain ? "pa_pyetur" : "refuzuar";
  } catch {
    return "pa_mbeshtetje";
  }
}

// Saves this phone for the signed-in user, when notifications are allowed.
export async function regjistro(emriIKanalit: string): Promise<void> {
  if (!Notifications || (await gjendjaELejes()) !== "lejuar") return;
  try {
    await kanali(emriIKanalit);
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    tokeni = data;
    await supabase.rpc("regjistro_pajisjen", { p_token: data, p_platforma: Platform.OS });
  } catch {
    // Expo Go on Android, no network, or supabase/njoftimet.sql not run yet: no push, nothing else changes
  }
}

// Asks once (the phone's own dialog), then saves the phone. Called at a moment that explains
// itself: after the client sends a request, after a Miku accepts a task, after the first chat message,
// or from Profili.
export async function kerkoLejen(emriIKanalit: string): Promise<GjendjaELejes> {
  const gjendja = await gjendjaELejes();
  if (Notifications && gjendja === "pa_pyetur") {
    try {
      await kanali(emriIKanalit);
      await Notifications.requestPermissionsAsync();
    } catch {
      return "pa_mbeshtetje";
    }
  }
  await regjistro(emriIKanalit);
  return gjendjaELejes();
}

// On sign-out: this phone stops getting the account's pushes and its reminders.
export async function hiqPajisjen(): Promise<void> {
  if (!Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (tokeni) await supabase.rpc("hiq_pajisjen", { p_token: tokeni });
  } catch {
    // signing out never waits for this
  }
  tokeni = null;
}

export function hapCilesimetETelefonit() {
  void Linking.openSettings();
}
