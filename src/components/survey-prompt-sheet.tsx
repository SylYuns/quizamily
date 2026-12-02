// Question unique après la 2e révélation du compte (étape 6 quattuordecies, lot 0 bis,
// docs/backoffice.md ; maquette Avis.dc.html, état « question »). « Pas maintenant » compte
// comme une réponse (ignorée) : la question ne revient jamais après ça.
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { logEvent } from "@/lib/app-events";
import { submitSurveyAnswer, type SurveyAnswer } from "@/lib/feedback";

const FACES: { value: SurveyAnswer; emoji: string; label: string }[] = [
  { value: "adore", emoji: "😀", label: "J'adore" },
  { value: "bof", emoji: "😐", label: "Bof" },
  { value: "pas_trop", emoji: "🙁", label: "Pas trop" },
];

export function SurveyPromptSheet(props: { visible: boolean; onDone: () => void }) {
  const [answer, setAnswer] = useState<SurveyAnswer | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    await submitSurveyAnswer(answer, comment.trim().length > 0 ? comment.trim() : null);
    logEvent("question_unique", { props: { type: answer } });
    setSending(false);
    props.onDone();
  }

  async function skip() {
    await submitSurveyAnswer(null, null);
    logEvent("question_unique", { props: { type: "pas_maintenant" } });
    props.onDone();
  }

  return (
    <BottomSheet visible={props.visible} onClose={skip}>
      <Text style={styles.title}>Comment trouves-tu Quizamily jusqu&apos;ici ?</Text>
      <View style={styles.facesRow}>
        {FACES.map((f) => (
          <Pressable
            key={f.value}
            onPress={() => setAnswer(f.value)}
            style={[styles.face, answer === f.value && styles.faceSelected]}
          >
            <Text style={styles.faceEmoji}>{f.emoji}</Text>
            <Text style={styles.faceLabel}>{f.label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Un mot à ajouter ? (facultatif)"
        placeholderTextColor={S.inkSoft}
        multiline
        style={styles.textarea}
      />
      <Pressable onPress={send} disabled={!answer || sending} style={[styles.primaryButton, !answer && styles.primaryButtonDisabled]}>
        <Text style={styles.primaryButtonText}>{sending ? "Envoi…" : "Envoyer"}</Text>
      </Pressable>
      <Pressable onPress={skip} style={styles.skipButton}>
        <Text style={styles.skipButtonText}>Pas maintenant</Text>
      </Pressable>
      <Text style={styles.footnote}>
        On ne te le demandera qu&apos;une fois. Tu peux toujours « Donner mon avis » depuis le menu.
      </Text>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONTS.title, fontSize: 22, lineHeight: 26, color: S.ink, textAlign: "center" },
  facesRow: { flexDirection: "row", justifyContent: "center", gap: 14, paddingVertical: 6 },
  face: {
    alignItems: "center",
    gap: 6,
    width: 92,
    paddingVertical: 12,
    borderRadius: RADIUS.card - 8,
    borderWidth: 2,
    borderColor: "#EAD7C0",
  },
  faceSelected: { borderColor: S.action, backgroundColor: S.white, ...solidShadow("rgba(138,58,18,0.18)", 3) },
  faceEmoji: { fontSize: 36, lineHeight: 40 },
  faceLabel: { fontFamily: FONTS.bodyHeavy, fontSize: 13, color: S.ink },
  textarea: {
    minHeight: 70,
    padding: 12,
    borderWidth: 2,
    borderColor: "#EAD7C0",
    borderRadius: 16,
    backgroundColor: S.white,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: S.ink,
    textAlignVertical: "top",
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 5),
  },
  primaryButtonDisabled: { opacity: 0.5 },
  primaryButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.white },
  skipButton: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  skipButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.action },
  footnote: { fontSize: 12, fontFamily: FONTS.bodyHeavy, textAlign: "center", color: S.inkSoft },
});
