// Carte d'une question révélée, partagée par l'Historique (écran 12) et le Bilan du mois
// (écran 12 bis, section « Les questions du mois ») : même contenu dans les deux maquettes
// (Historique.dc.html, BilanMois.dc.html) — date, question, bonne réponse, qui a trouvé,
// commentaires. Toucher la carte ouvre la révélation de la question (détail, réactions,
// discussion, correction).
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { formatAnswerDisplay } from "@/lib/format-answer";

export type HistoryQuestion = {
  quizQuestionId: string;
  revealedAt: string;
  questionText: string;
  answerInputKind: string;
  correctAnswer: string | number;
  finderNames: string[];
  finderCount: number;
  totalCount: number;
  commentCount: number;
  freshCommentCount: number;
};

function dateLabel(iso: string): string {
  const d = new Date(iso);
  const label = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function foundLabel(q: HistoryQuestion): string {
  if (q.finderCount === 0) return "Personne n'a trouvé";
  if (q.finderCount === 1) return "Seul à trouver !";
  if (q.finderCount <= 3) return "ont trouvé";
  return `${q.finderCount} sur ${q.totalCount} ont trouvé`;
}

export function HistoryQuestionCard({ question, familyId }: { question: HistoryQuestion; familyId: string }) {
  const showRonds = question.finderCount > 0 && question.finderCount <= 3;
  const piege = question.finderCount === 0;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/reveal", params: { questionId: question.quizQuestionId, family: familyId } })}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <Text style={styles.date}>{dateLabel(question.revealedAt)}</Text>
        {piege && (
          <View style={styles.piegeBadge}>
            <Text style={styles.piegeBadgeText}>La question piège !</Text>
          </View>
        )}
      </View>
      <Text style={styles.question}>{question.questionText}</Text>
      <View style={styles.answerRow}>
        <Text style={styles.answer}>{formatAnswerDisplay(question.answerInputKind, question.correctAnswer)}</Text>
      </View>
      <View style={styles.bottomRow}>
        {showRonds && (
          <View style={{ flexDirection: "row" }}>
            {question.finderNames.map((name, i) => (
              <PersonAvatar key={name + i} personId={name} firstName={name} size={30} isCentral={false} style={i > 0 ? { marginLeft: -8 } : undefined} />
            ))}
          </View>
        )}
        <Text style={styles.foundText}>{foundLabel(question)}</Text>
        {question.commentCount > 0 && (
          <View style={styles.commentsBadge}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.4}>
              <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.commentsBadgeText}>{question.commentCount}</Text>
          </View>
        )}
        {question.freshCommentCount > 0 && (
          <View style={styles.freshBadge}>
            <Text style={styles.freshBadgeText}>
              {question.freshCommentCount} nouve{question.freshCommentCount === 1 ? "au" : "aux"}
            </Text>
          </View>
        )}
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.6}>
          <Path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow("rgba(138,58,18,0.2)", 5) },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  date: { fontSize: 12, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.4, textTransform: "uppercase", color: S.action },
  piegeBadge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, backgroundColor: S.waiting },
  piegeBadgeText: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.sun },
  question: { fontFamily: FONTS.titleMedium, fontSize: 18, lineHeight: 21, color: S.ink },
  answerRow: { flexDirection: "row" },
  answer: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: S.sun, fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  foundText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  commentsBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  commentsBadgeText: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.action },
  freshBadge: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 10, backgroundColor: S.badgeRed },
  freshBadgeText: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.white },
});
