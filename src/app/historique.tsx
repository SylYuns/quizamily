// Historique (écran 12, docs/ecrans.md) : simplement la liste de toutes les questions passées,
// regroupées par mois, de la plus récente à la plus ancienne. Le podium et les titres sont dans
// le Bilan du mois (src/app/monthly-report.tsx). Maquette : Historique.dc.html.
//
// Pas codé pour l'instant (report volontaire, voir docs/roadmap.md) : le filtre « Nouveaux
// commentaires » et le mode « rattrapage » — tous deux dépendent de fonctionnalités pas encore
// construites (6 septies : discussion ; 6 nonies : arriver en cours de route).
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";

import { FamilyHeaderBar } from "@/components/family-header";
import { HistoryQuestionCard, type HistoryQuestion } from "@/components/history-question-card";
import { FONTS, S, sunsetBackground } from "@/constants/soleil";
import { listMyFamilies, resolveMyFamily, setPersistedFamilyId, type MyFamilyMembership } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";
import { useInviteLink } from "@/lib/use-invite-link";

function monthLabel(monthStartIso: string): string {
  const d = new Date(monthStartIso);
  const label = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function HistoriqueScreen() {
  const params = useLocalSearchParams<{ family?: string }>();
  const paramFamily = typeof params.family === "string" && params.family.length > 0 ? params.family : null;

  const [ready, setReady] = useState(false);
  const [noSession, setNoSession] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [families, setFamilies] = useState<MyFamilyMembership[]>([]);
  const [familyIndex, setFamilyIndex] = useState(0);
  const family = families[familyIndex];
  const { copied, copy: copyInviteLink } = useInviteLink(family?.familyId ?? null);

  const [groups, setGroups] = useState<{ month: string; items: HistoryQuestion[] }[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) {
        if (!cancelled) setNoSession(true);
        return;
      }
      const myFamilies = await listMyFamilies(uid);
      setUserId(uid);
      setFamilies(myFamilies);
      const current = await resolveMyFamily(uid, myFamilies, paramFamily);
      if (cancelled) return;
      if (current) setFamilyIndex(myFamilies.findIndex((f) => f.familyId === current.familyId));
      setReady(true);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [paramFamily]);

  useEffect(() => {
    if (!family) return;
    let cancelled = false;
    async function loadQuestions() {
      setLoadingQuestions(true);
      const { data } = await supabase.rpc("get_history_questions", { p_family_id: family.familyId });
      if (cancelled) return;
      const rows = ((data ?? []) as Record<string, unknown>[]).map(
        (r) =>
          ({
            quizQuestionId: r.quiz_question_id,
            revealedAt: r.revealed_at,
            questionText: r.question_text,
            answerInputKind: r.answer_input_kind,
            correctAnswer: r.correct_answer,
            finderNames: r.finder_names,
            finderCount: r.finder_count,
            totalCount: r.total_count,
            commentCount: r.comment_count,
          }) as unknown as HistoryQuestion,
      );
      const byMonth = new Map<string, HistoryQuestion[]>();
      for (const q of rows) {
        const key = monthLabel(q.revealedAt);
        if (!byMonth.has(key)) byMonth.set(key, []);
        byMonth.get(key)!.push(q);
      }
      setGroups(Array.from(byMonth.entries()).map(([month, items]) => ({ month, items })));
      setLoadingQuestions(false);
    }
    loadQuestions();
    return () => {
      cancelled = true;
    };
  }, [family?.familyId]);

  function switchFamily(newFamilyId: string) {
    if (userId) setPersistedFamilyId(userId, newFamilyId);
    setFamilyIndex(families.findIndex((f) => f.familyId === newFamilyId));
  }

  if (noSession) return <Redirect href="/" />;
  if (families.length === 0 && ready) return <Redirect href="/family-setup" />;

  return (
    <View style={[styles.screen, sunsetBackground]}>
      {!ready || !family ? (
        <View style={styles.centered}>
          <ActivityIndicator color={S.action} />
        </View>
      ) : (
        <>
          <FamilyHeaderBar
            title="Historique"
            onBack={() => router.replace({ pathname: "/home", params: { family: family.familyId } })}
            families={families}
            currentFamilyId={family.familyId}
            currentUserId={userId}
            onSwitchFamily={switchFamily}
            copied={copied}
            onCopyInvite={copyInviteLink}
            onEmblemChanged={({ symbol, color }) =>
              setFamilies((prev) =>
                prev.map((f) => (f.familyId === family.familyId ? { ...f, emblemSymbol: symbol, emblemColor: color } : f)),
              )
            }
          />
          {loadingQuestions ? (
            <View style={styles.centered}>
              <ActivityIndicator color={S.action} />
            </View>
          ) : groups.length === 0 ? (
            <View style={styles.centered}>
              <Text style={styles.emptyText}>Aucune question révélée pour l&apos;instant.</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.main}>
              {groups.map((g) => (
                <View key={g.month} style={{ gap: 10, marginTop: 6 }}>
                  <Text style={styles.monthTitle}>{g.month}</Text>
                  {g.items.map((q) => (
                    <HistoryQuestionCard key={q.quizQuestionId} question={q} familyId={family.familyId} />
                  ))}
                </View>
              ))}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 32 },
  emptyText: { fontFamily: FONTS.bodySemi, fontSize: 15, color: S.inkOnGround, textAlign: "center" },
  main: { padding: 16, paddingTop: 4, paddingBottom: 28, gap: 12, maxWidth: 480, width: "100%", alignSelf: "center" },
  monthTitle: { paddingHorizontal: 4, fontFamily: FONTS.titleMedium, fontSize: 20, color: S.ink },
});
