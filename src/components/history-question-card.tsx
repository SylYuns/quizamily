// Carte d'une question révélée, partagée par l'Historique (écran 12) et le Bilan du mois
// (écran 12 bis, section « Les questions du mois ») : même contenu dans les deux maquettes
// (Historique.dc.html, BilanMois.dc.html) — date, question, bonne réponse, qui a trouvé,
// commentaires. Toucher la carte ouvre la révélation de la question (détail, réactions,
// discussion, correction).
//
// Rattrapage (étape 6 nonies, docs/ecrans.md) : si catchupStatus est "todo", la carte cache la
// réponse et propose « Répondre » (réponse en ligne, comme add-fact.tsx) ou « Passer et voir la
// réponse » ; si "done", une petite étiquette à l'horloge résume le résultat du rattrapage
// (« trouvé ✓ », « tu avais dit … »). « Sur toi » (isAboutMe) s'applique à tout le monde, pas
// seulement en rattrapage.
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { AnswerInput } from "@/components/answer-input";
import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { logEvent } from "@/lib/app-events";
import { formatAnswerDisplay } from "@/lib/format-answer";
import { supabase } from "@/lib/supabase";
import type { Template } from "@/types/question-template";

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
  isAboutMe: boolean;
  catchupStatus: "todo" | "done" | null;
  catchupResult: "correct" | "incorrect" | "shown" | "skipped" | null;
  catchupAnswerGiven: string | number | null;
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

function catchupTag(q: HistoryQuestion): string | null {
  if (q.catchupStatus !== "done") return null;
  if (q.catchupResult === "correct") return "trouvé ✓";
  if (q.catchupResult === "skipped") return "passé";
  if (q.catchupAnswerGiven === null || q.catchupAnswerGiven === undefined) return null;
  const given = formatAnswerDisplay(q.answerInputKind, q.catchupAnswerGiven);
  return q.answerInputKind === "free_text" ? `tu avais dit « ${given} »` : `tu avais dit ${given}`;
}

export function HistoryQuestionCard({
  question,
  familyId,
  myInitial,
}: {
  question: HistoryQuestion;
  familyId: string;
  myInitial?: string;
}) {
  const [answering, setAnswering] = useState(false);
  const [template, setTemplate] = useState<Template | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showRonds = question.finderCount > 0 && question.finderCount <= 3;
  const piege = question.finderCount === 0;
  const isTodo = question.catchupStatus === "todo";
  const tag = catchupTag(question);

  async function openAnswerForm() {
    setAnswering(true);
    if (template) return;
    setLoadingTemplate(true);
    const { data } = await supabase
      .from("quiz_questions")
      .select("fact_id, facts(question_templates(*))")
      .eq("id", question.quizQuestionId)
      .maybeSingle();
    const t = (data as unknown as { facts: { question_templates: Template } | null } | null)?.facts?.question_templates ?? null;
    setTemplate(t);
    setLoadingTemplate(false);
  }

  async function submitCatchupAnswer() {
    if (draft.trim().length === 0) return;
    setSubmitting(true);
    await supabase.rpc("submit_catchup_answer", { p_quiz_question_id: question.quizQuestionId, p_answer_given: draft.trim() });
    logEvent("rattrapage_fait", { familyId, props: { quiz_question_id: question.quizQuestionId } });
    router.push({ pathname: "/reveal", params: { questionId: question.quizQuestionId, family: familyId } });
  }

  async function skipQuestion() {
    setSubmitting(true);
    await supabase.rpc("submit_catchup_answer", { p_quiz_question_id: question.quizQuestionId, p_answer_given: null });
    logEvent("rattrapage_fait", { familyId, props: { quiz_question_id: question.quizQuestionId } });
    router.push({ pathname: "/reveal", params: { questionId: question.quizQuestionId, family: familyId } });
  }

  return (
    <View style={styles.card}>
      <Pressable
        disabled={isTodo}
        onPress={() => router.push({ pathname: "/reveal", params: { questionId: question.quizQuestionId, family: familyId } })}
        style={{ gap: 8 }}
      >
        <View style={styles.topRow}>
          <Text style={styles.date}>{dateLabel(question.revealedAt)}</Text>
          {piege && !isTodo && (
            <View style={styles.piegeBadge}>
              <Text style={styles.piegeBadgeText}>La question piège !</Text>
            </View>
          )}
          {question.isAboutMe && myInitial && (
            <View style={styles.aboutMeBadge}>
              <View style={styles.aboutMeRond}>
                <Text style={styles.aboutMeRondText}>{myInitial}</Text>
              </View>
              <Text style={styles.aboutMeText}>Sur toi</Text>
            </View>
          )}
        </View>
        <Text style={styles.question}>{question.questionText}</Text>

        {!isTodo && (
          <View style={styles.answerRow}>
            <Text style={styles.answer}>{formatAnswerDisplay(question.answerInputKind, question.correctAnswer)}</Text>
            {tag && (
              <View style={styles.catchupTag}>
                <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={S.inkSoft} strokeWidth={2.6}>
                  <Path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                  <Path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
                <Text style={styles.catchupTagText}>{tag}</Text>
              </View>
            )}
          </View>
        )}

        {!isTodo && (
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
        )}
      </Pressable>

      {isTodo && !answering && (
        <View style={styles.todoRow}>
          <Pressable onPress={openAnswerForm} style={styles.respondButton}>
            <Text style={styles.respondButtonText}>Répondre</Text>
          </Pressable>
          <Pressable onPress={skipQuestion} disabled={submitting}>
            <Text style={styles.skipLink}>Passer et voir la réponse</Text>
          </Pressable>
        </View>
      )}

      {isTodo && answering && (
        <View style={{ gap: 10, marginTop: 4 }}>
          {loadingTemplate || !template ? (
            <Text style={styles.foundText}>Chargement…</Text>
          ) : (
            <AnswerInput template={template} familyId={familyId} value={draft} onChange={setDraft} hideFamilyItems />
          )}
          <View style={styles.todoRow}>
            <Pressable
              onPress={submitCatchupAnswer}
              disabled={submitting || draft.trim().length === 0}
              style={[styles.respondButton, (submitting || draft.trim().length === 0) && { opacity: 0.6 }]}
            >
              <Text style={styles.respondButtonText}>{submitting ? "Envoi…" : "Valider"}</Text>
            </Pressable>
            <Pressable onPress={() => setAnswering(false)} disabled={submitting}>
              <Text style={styles.skipLink}>Annuler</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow("rgba(138,58,18,0.2)", 5) },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  date: { fontSize: 12, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.4, textTransform: "uppercase", color: S.action },
  piegeBadge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, backgroundColor: S.waiting },
  piegeBadgeText: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.sun },
  aboutMeBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 3, paddingRight: 9, paddingVertical: 2, borderRadius: 12, borderWidth: 2, borderColor: "#B9A3E3", backgroundColor: S.white },
  aboutMeRond: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#B9A3E3", alignItems: "center", justifyContent: "center" },
  aboutMeRondText: { fontSize: 10, fontFamily: FONTS.titleMedium, color: "#2E1A5C" },
  aboutMeText: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: "#2E1A5C" },
  question: { fontFamily: FONTS.titleMedium, fontSize: 18, lineHeight: 21, color: S.ink },
  answerRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  answer: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: S.sun, fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
  catchupTag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12, borderWidth: 2, borderColor: "#EAD9BD", backgroundColor: S.white },
  catchupTagText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  foundText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  commentsBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  commentsBadgeText: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.action },
  freshBadge: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 10, backgroundColor: S.badgeRed },
  freshBadgeText: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.white },

  todoRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 4 },
  respondButton: { minHeight: 42, paddingHorizontal: 20, borderRadius: 21, backgroundColor: S.action, alignItems: "center", justifyContent: "center", ...solidShadow(S.actionShadow, 3) },
  respondButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 15 },
  skipLink: { fontSize: 13, fontFamily: FONTS.bodyHeavy, color: S.action, textDecorationLine: "underline" },
});
