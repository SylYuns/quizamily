// Journal d'utilisation (étape 6 quattuordecies, lot 0 bis, docs/backoffice.md) : file en
// mémoire, envoyée par lots (au plus toutes les 30 s, et à la mise en arrière-plan) par la
// fonction serveur log_events(), qui refuse tout événement ou champ hors de la liste validée.
// Jamais de contenu (ni souvenir, ni réponse, ni texte saisi) — uniquement des identifiants et
// des étapes. Avant connexion (parcours « Rejoindre »), un identifiant d'appareil anonyme
// (généré une fois, gardé dans AsyncStorage) remplace l'identifiant de compte.
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

const DEVICE_ID_KEY = "quizamily:deviceId";
const FLUSH_INTERVAL_MS = 30_000;

type QueuedEvent = {
  name: string;
  screen?: string | null;
  familyId?: string | null;
  props?: Record<string, unknown>;
};

let queue: QueuedEvent[] = [];
let deviceId: string | null = null;
let flushTimer: ReturnType<typeof setInterval> | null = null;

async function getDeviceId(): Promise<string> {
  if (deviceId) return deviceId;
  const stored = await AsyncStorage.getItem(DEVICE_ID_KEY).catch(() => null);
  if (stored) {
    deviceId = stored;
    return stored;
  }
  const fresh =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  deviceId = fresh;
  await AsyncStorage.setItem(DEVICE_ID_KEY, fresh).catch(() => {});
  return fresh;
}

export function logEvent(
  name: string,
  options?: { screen?: string | null; familyId?: string | null; props?: Record<string, unknown> },
) {
  queue.push({ name, screen: options?.screen ?? null, familyId: options?.familyId ?? null, props: options?.props });
}

export async function flushEvents() {
  if (queue.length === 0) return;
  const batch = queue;
  queue = [];

  const appVersion = Constants.expoConfig?.version ?? null;
  const platform = Platform.OS;
  const events = batch.map((e) => ({
    name: e.name,
    screen: e.screen ?? null,
    familyId: e.familyId ?? null,
    props: e.props ?? {},
    appVersion,
    platform,
  }));

  const { data: userData } = await supabase.auth.getUser();
  const device_id = userData.user ? null : await getDeviceId();

  const { error } = await supabase.rpc("log_events", { p_events: events, p_device_id: device_id });
  if (error) {
    // Un lot refusé (événement ou champ inattendu) ne doit pas boucler indéfiniment : on
    // l'abandonne plutôt que de le remettre en file.
    console.warn("log_events a refusé le lot :", error.message);
  }
}

export function startEventFlushLoop() {
  if (flushTimer) return;
  flushTimer = setInterval(() => {
    flushEvents();
  }, FLUSH_INTERVAL_MS);
}
