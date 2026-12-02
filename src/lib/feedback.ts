// Retours des testeurs (« Donner mon avis ») et question unique après la 2e révélation (étape
// 6 quattuordecies, lot 0 bis, docs/backoffice.md). Wrappers fins autour des fonctions serveur
// security definer : aucune des tables sous-jacentes n'est lisible ni écrivable directement.
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

export type FeedbackType = "bug" | "idee" | "jaime" | "jaimepas" | "autre";
export type SurveyAnswer = "adore" | "bof" | "pas_trop";

function currentDevice(): string | null {
  if (Platform.OS === "web") {
    return typeof navigator !== "undefined" ? navigator.userAgent : null;
  }
  return Device.modelName ?? null;
}

export async function submitFeedback(params: {
  type: FeedbackType;
  message: string;
  screen: string;
  familyId: string | null;
}) {
  const { error } = await supabase.rpc("submit_feedback", {
    p_type: params.type,
    p_message: params.message,
    p_screen: params.screen,
    p_family_id: params.familyId,
    p_app_version: Constants.expoConfig?.version ?? null,
    p_platform: Platform.OS,
    p_device: currentDevice(),
  });
  return { error };
}

export async function getSurveyPrompt(): Promise<boolean> {
  const { data, error } = await supabase.rpc("get_my_survey_prompt");
  if (error) return false;
  return !!data;
}

export async function submitSurveyAnswer(answer: SurveyAnswer | null, comment: string | null) {
  const { error } = await supabase.rpc("submit_feedback_survey", { p_answer: answer, p_comment: comment });
  return { error };
}

export async function noteRevealSeen() {
  await supabase.rpc("note_reveal_seen");
}
