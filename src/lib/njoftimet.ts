import { requireOptionalNativeModule } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import type { NotificationResponse } from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Linking, Platform } from "react-native";

import { useTekstet, type Tekstet } from "@/i18n";

import { useDhenat } from "./dhenat";
import { useProfili } from "./profili";
import { useSesioni } from "./sesioni";
import { supabase } from "./supabase";
import { dataNgaTekst, type Vizita } from "./vizitat";

// Push notifications (supabase/njoftimet.sql). The server decides and sends each push when a visit
// changes; the app only asks for permission, saves this phone's Expo push token, opens the visit
// on a tap, and schedules the client's reminder one day before a visit (a local notification).
//
// Push needs a real build on Android (Expo Go on Android has had no push since SDK 53); local
// reminders and the permission work everywhere. Every step fails quietly: a notification is never
// worth an error on screen.

const KANALI = "vizitat";
const KUJTESA_ORA = 18; // the reminder comes at 18:00 the day before
const KUJTESA_MAKS = 20; // iOS keeps at most 64 scheduled notifications per app

// The testers' APK from before this feature gets this code through EAS Update but has no native part
// of expo-notifications, and importing the library there would close the app at start. So it is
// loaded only where the phone has it; everywhere else (that APK, the web) notifications are off.
const Notifications: typeof import("expo-notifications") | null =
  Platform.OS !== "web" && requireOptionalNativeModule("ExpoPushTokenManager")
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- see above
      (require("expo-notifications") as typeof import("expo-notifications"))
    : null;

const usePergjigjaEFundit: () => NotificationResponse | null | undefined =
  Notifications?.useLastNotificationResponse ?? (() => null);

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
async function regjistro(emriIKanalit: string): Promise<void> {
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
// itself: after the client sends a request, after a Miku accepts a task, or from Profili.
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

// The client's reminders: one at 18:00 the day before each visit still to come. All are
// rescheduled whenever the visits change (only reminders are scheduled locally).
async function planifikoKujtesat(t: Tekstet, vizitat: Vizita[], emriIPrones: (id: string) => string) {
  if (!Notifications) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const tani = Date.now();
  const teArdhshme = vizitat
    .filter((v) => v.statusi === "kerkuar" || v.statusi === "pranuar")
    .map((v) => {
      const d = dataNgaTekst(v.data);
      return { v, kur: new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, KUJTESA_ORA, 0) };
    })
    .filter((x) => x.kur.getTime() > tani)
    .sort((a, b) => a.kur.getTime() - b.kur.getTime())
    .slice(0, KUJTESA_MAKS);
  for (const { v, kur } of teArdhshme) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t.njoftimet.kujtesaTitulli,
        body: t.njoftimet.kujtesa(t.llojet[v.lloji], emriIPrones(v.pronaId)),
        data: { vizitaId: v.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: kur, channelId: KANALI },
    });
  }
}

// Used once, in the signed-in layout.
export function useNjoftimet() {
  const router = useRouter();
  const t = useTekstet();
  const { perdoruesi } = useSesioni();
  const { profili, cilesimet } = useProfili();
  const { vizitat, pronat } = useDhenat();
  const roli = profili?.roli ?? null;
  const emriIKanalit = t.njoftimet.kanali;

  // the phone is saved for each signed-in client or Miku; a Miku is asked at once, since the
  // pushes about new requests are their work, a client only after the first request
  useEffect(() => {
    if (!perdoruesi || (roli !== "klient" && roli !== "miku")) return;
    if (roli === "miku") void kerkoLejen(emriIKanalit);
    else void regjistro(emriIKanalit);
  }, [perdoruesi, roli, emriIKanalit]);

  // a tap on a notification opens its visit
  const pergjigja = usePergjigjaEFundit();
  useEffect(() => {
    if (!Notifications || !pergjigja || pergjigja.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = pergjigja.notification.request.content.data?.vizitaId;
    if (typeof id !== "string") return;
    router.push({ pathname: "/vizita/[id]", params: { id } });
    Notifications.clearLastNotificationResponse();
  }, [pergjigja, router]);

  // the reminders follow the visits, the switch on Profili and the language
  const celesi = vizitat.map((v) => `${v.id}:${v.data}:${v.statusi}`).join("|");
  const kujtesa = roli === "klient" && cilesimet.njoftoKujtesen;
  useEffect(() => {
    if (!Notifications || !perdoruesi) return;
    void (async () => {
      try {
        if (!kujtesa || (await gjendjaELejes()) !== "lejuar") {
          await Notifications.cancelAllScheduledNotificationsAsync();
          return;
        }
        await planifikoKujtesat(t, vizitat, (id) => pronat.find((p) => p.id === id)?.emri ?? t.vizita.prona);
      } catch {
        // a reminder that cannot be scheduled is skipped
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `celesi` stands for the visits
  }, [celesi, kujtesa, t, perdoruesi]);
}
