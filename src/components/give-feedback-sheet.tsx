// « Donner mon avis » (étape 6 quattuordecies, lot 0 bis, docs/backoffice.md ; maquette
// Avis.dc.html, états « formulaire » et « merci »). Ouvert depuis le menu de la famille et celui
// du choix de famille. Contexte joint automatiquement (écran, famille, version, plateforme,
// appareil) — rien à saisir d'autre que le type et le message.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { BottomSheet } from "@/components/bottom-sheet";
import { logEvent } from "@/lib/app-events";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { submitFeedback, type FeedbackType } from "@/lib/feedback";

const TYPES: { value: FeedbackType; label: string }[] = [
  { value: "bug", label: "🐞 Un bug" },
  { value: "idee", label: "💡 Une idée" },
  { value: "jaime", label: "❤️ J'aime" },
  { value: "jaimepas", label: "👎 Je n'aime pas" },
  { value: "autre", label: "Autre" },
];

export function GiveFeedbackSheet(props: {
  visible: boolean;
  onClose: () => void;
  screen: string;
  familyId: string | null;
}) {
  const [type, setType] = useState<FeedbackType | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (props.visible) logEvent("avis_ouvert", { screen: props.screen, familyId: props.familyId });
  }, [props.visible, props.screen, props.familyId]);

  function reset() {
    setType(null);
    setMessage("");
    setSending(false);
    setSent(false);
    setError("");
  }

  function close() {
    reset();
    props.onClose();
  }

  async function send() {
    if (!type || message.trim().length === 0) return;
    setSending(true);
    setError("");
    const { error: submitError } = await submitFeedback({
      type,
      message: message.trim(),
      screen: props.screen,
      familyId: props.familyId,
    });
    setSending(false);
    if (submitError) {
      setError(submitError.message);
      return;
    }
    logEvent("avis_envoye", { screen: props.screen, familyId: props.familyId, props: { type } });
    setSent(true);
  }

  return (
    <BottomSheet visible={props.visible} onClose={close}>
      {sent ? (
        <View style={styles.thanksBox}>
          <View style={styles.thanksIcon}>
            <Svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={S.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 12l5 5 9-10" />
            </Svg>
          </View>
          <Text style={styles.thanksTitle}>Merci !</Text>
          <Text style={styles.thanksText}>Sylvain lira ton message.</Text>
          <Pressable onPress={close} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Fermer</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={styles.title}>Donner mon avis</Text>
          <Text style={styles.intro}>Un bug, une idée, un coup de cœur ? Tout m&apos;aide à améliorer Quizamily.</Text>
          <View style={styles.chipsRow}>
            {TYPES.map((t) => (
              <Pressable
                key={t.value}
                onPress={() => setType(t.value)}
                style={[styles.chip, type === t.value && styles.chipSelected]}
              >
                <Text style={type === t.value ? styles.chipSelectedText : styles.chipText}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Raconte-moi ce qui s'est passé…"
            placeholderTextColor={S.inkSoft}
            multiline
            style={styles.textarea}
          />
          {error.length > 0 && <Text style={styles.errorText}>{error}</Text>}
          <Text style={styles.note}>
            Pour m&apos;aider à comprendre, l&apos;écran où tu étais, ta famille et ton modèle de téléphone sont joints
            au message.
          </Text>
          <Pressable
            onPress={send}
            disabled={!type || message.trim().length === 0 || sending}
            style={[styles.primaryButton, (!type || message.trim().length === 0) && styles.primaryButtonDisabled]}
          >
            <Text style={styles.primaryButtonText}>{sending ? "Envoi…" : "Envoyer"}</Text>
          </Pressable>
          <Pressable onPress={close} style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </Pressable>
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONTS.title, fontSize: 24, color: S.ink },
  intro: { fontSize: 14, fontFamily: FONTS.bodyHeavy, lineHeight: 20, color: S.inkSoft },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 15,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: "#EAD7C0",
    backgroundColor: S.white,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { borderColor: S.action, backgroundColor: S.action },
  chipText: { fontFamily: FONTS.bodyHeavy, fontSize: 14, color: S.ink },
  chipSelectedText: { fontFamily: FONTS.bodyHeavy, fontSize: 14, color: S.white },
  textarea: {
    minHeight: 110,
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
  note: { fontSize: 12, fontFamily: FONTS.bodyHeavy, lineHeight: 17, color: S.inkSoft },
  errorText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: "#B3261E" },
  primaryButton: {
    minHeight: 52,
    marginTop: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 5),
  },
  primaryButtonDisabled: { opacity: 0.5 },
  primaryButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.white },
  cancelButton: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  cancelButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.action },
  thanksBox: { alignItems: "center", gap: 10, paddingTop: 14, paddingBottom: 6 },
  thanksIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#3F8F5A",
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow("#2A6A40", 5),
  },
  thanksTitle: { marginTop: 4, fontFamily: FONTS.title, fontSize: 26, color: S.ink },
  thanksText: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: "#5E2A12" },
});
