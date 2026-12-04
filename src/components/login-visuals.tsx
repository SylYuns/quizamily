// Éléments visuels partagés entre l'écran de connexion statique (login-form.tsx) et son intro
// animée (login-intro.tsx) : une seule source pour que l'intro se termine pixel-identique à
// l'état final (docs/ecrans.md, écran 1 « Connexion »).
import { StyleSheet, Text, View } from "react-native";

import { FONTS, S, solidShadow } from "@/constants/soleil";

export const SAMPLE_ANSWERS = [
  { letter: "O", text: "Au bal du village", bg: "#F7A06A", fg: "#4A1E06" },
  { letter: "L", text: "À l'usine, à Lyon", bg: "#B9A3E3", fg: "#2E1A5C" },
] as const;

export const QUESTION_TEXT = "Où Mamie Marie a-t-elle rencontré Papi Jean ?";
export const GHOST_QUESTION = "Et toi, tu dirais quoi ?";

export function BrandRow() {
  return (
    <View style={loginStyles.brandRow}>
      <View style={loginStyles.questionBadge}>
        <Text style={loginStyles.questionBadgeText}>?</Text>
      </View>
      <Text style={loginStyles.brandText}>
        <Text style={{ color: S.action }}>Quiz</Text>amily
      </Text>
    </View>
  );
}

export const loginStyles = StyleSheet.create({
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 6 },
  questionBadge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 4,
    borderColor: S.cream,
    backgroundColor: S.sun,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-8deg" }],
    ...solidShadow("rgba(138,58,18,0.25)", 4),
  },
  questionBadgeText: { fontFamily: FONTS.title, fontSize: 36, color: "#8A3A12" },
  brandText: { fontFamily: FONTS.title, fontSize: 52, lineHeight: 54, letterSpacing: -0.5, color: S.ink },

  questionCard: {
    padding: 20,
    paddingTop: 22,
    borderRadius: 32,
    backgroundColor: S.action,
    overflow: "hidden",
    gap: 12,
    transform: [{ rotate: "-1.5deg" }],
    ...solidShadow(S.actionShadow),
  },
  decorDisc: { position: "absolute" },
  sunOuter: { top: -46, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: S.sun, opacity: 0.22 },
  sunInner: { top: -12, right: -6, width: 82, height: 82, borderRadius: 41, backgroundColor: S.sun, opacity: 0.35 },
  questionLabel: {
    fontSize: 13,
    fontFamily: FONTS.bodyHeavy,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: S.actionSoft,
  },
  questionText: { fontFamily: FONTS.titleMedium, fontSize: 25, lineHeight: 28, color: S.white },
  answerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  answerRond: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: S.white,
    alignItems: "center",
    justifyContent: "center",
  },
  answerRondText: { fontFamily: FONTS.titleMedium, fontSize: 16 },
  answerBubble: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 16, borderBottomLeftRadius: 4, backgroundColor: S.cream },
  answerBubbleText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.ink },
  answerBubbleGhost: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    borderWidth: 2,
    borderColor: "rgba(255,227,207,0.6)",
    borderStyle: "dashed",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  answerBubbleGhostText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.actionSoft },

  explain: { paddingHorizontal: 6, fontSize: 17, lineHeight: 22, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  formCard: { gap: 12, padding: 20, borderRadius: 32, backgroundColor: S.cream, ...solidShadow() },
  inputLabel: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: "#EAD9BD",
    borderRadius: 16,
    backgroundColor: S.white,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    color: S.ink,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 5),
  },
  primaryButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 17 },
  formFootnote: { textAlign: "center", fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },
});
