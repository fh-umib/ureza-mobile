import type { NotificationResponse } from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import { useTekstet, type Tekstet } from "@/i18n";

import { useDhenat } from "./dhenat";
import { KANALI, Notifications, gjendjaELejes, kerkoLejen, regjistro } from "./pajisja";
import { useProfili } from "./profili";
import { useSesioni } from "./sesioni";
import { dataNgaTekst, type Vizita } from "./vizitat";

// Push notifications (supabase/njoftimet.sql). The server decides and sends each push when a visit
// changes; the app only asks for permission, saves this phone's Expo push token, opens the visit
// on a tap, and schedules the client's reminder one day before a visit (a local notification).
//
// Push needs a real build on Android (Expo Go on Android has had no push since SDK 53); local
// reminders and the permission work everywhere. Every step fails quietly: a notification is never
// worth an error on screen.

const KUJTESA_ORA = 18; // the reminder comes at 18:00 the day before
const KUJTESA_MAKS = 20; // iOS keeps at most 64 scheduled notifications per app

const usePergjigjaEFundit: () => NotificationResponse | null | undefined =
  Notifications?.useLastNotificationResponse ?? (() => null);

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
    const { vizitaId: id, hap } = pergjigja.notification.request.content.data ?? {};
    if (typeof id !== "string") return;
    // a chat message opens the chat (supabase/biseda.sql), everything else the visit
    router.push({ pathname: hap === "biseda" ? "/biseda/[id]" : "/vizita/[id]", params: { id } });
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
