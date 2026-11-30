// Historique (écran 12, docs/ecrans.md) : simplement la liste de toutes les questions passées,
// regroupées par mois, de la plus récente à la plus ancienne. Le podium et les titres sont dans
// le Bilan du mois (src/app/monthly-report.tsx). Maquette : Historique.dc.html (mode normal et
// mode="rattrapage", étape 6 nonies, « Arriver en cours de route »).
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { FamilyHeaderBar } from "@/components/family-header";
import { HistoryQuestionCard, type HistoryQuestion } from "@/components/history-question-card";
import { FONTS, RADIUS, S, solidShadow, sunsetBackground } from "@/constants/soleil";
import { listMyFamilies, resolveMyFamily, setPersistedFamilyId, type MyFamilyMembership } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";
import { useInviteLink } from "@/lib/use-invite-link";

function monthLabel(monthStartIso: string): string {
  const d = new Date(monthStartIso);
  const label = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function HistoriqueScreen() {
  const params = useLocalSearchParams<{ family?: string; filtre?: string }>();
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
  const [filterOn, setFilterOn] = useState(params.filtre === "1");
  const [catchup, setCatchup] = useState<{ catchupMode: string | null; total: number; done: number } | null>(null);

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

  async function fetchHistoryData(familyId: string) {
    const [{ data }, { data: summary }] = await Promise.all([
      supabase.rpc("get_history_questions", { p_family_id: familyId }),
      supabase.rpc("get_catchup_summary", { p_family_id: familyId }),
    ]);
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
          freshCommentCount: r.fresh_comment_count,
          isAboutMe: r.is_about_me,
          catchupStatus: r.catchup_status,
          catchupResult: r.catchup_result,
          catchupAnswerGiven: r.catchup_answer_given,
        }) as unknown as HistoryQuestion,
    );
    const byMonth = new Map<string, HistoryQuestion[]>();
    for (const q of rows) {
      const key = monthLabel(q.revealedAt);
      if (!byMonth.has(key)) byMonth.set(key, []);
      byMonth.get(key)!.push(q);
    }
    return {
      groups: Array.from(byMonth.entries()).map(([month, items]) => ({ month, items })),
      catchup: summary as { catchupMode: string | null; total: number; done: number } | null,
    };
  }

  useEffect(() => {
    if (!family) return;
    const familyId = family.familyId;
    let cancelled = false;

    async function load() {
      setLoadingQuestions(true);
      const result = await fetchHistoryData(familyId);
      if (cancelled) return;
      setGroups(result.groups);
      setCatchup(result.catchup);
      setLoadingQuestions(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [family?.familyId]);

  function switchFamily(newFamilyId: string) {
    if (userId) setPersistedFamilyId(userId, newFamilyId);
    setFamilyIndex(families.findIndex((f) => f.familyId === newFamilyId));
  }

  async function revealEverything() {
    if (!family) return;
    await supabase.rpc("set_catchup_mode", { p_family_id: family.familyId, p_mode: "tout_voir" });
    const result = await fetchHistoryData(family.familyId);
    setGroups(result.groups);
    setCatchup(result.catchup);
  }

  if (noSession) return <Redirect href="/" />;
  if (families.length === 0 && ready) return <Redirect href="/family-setup" />;

  const freshQuestionsCount = groups.reduce((sum, g) => sum + g.items.filter((q) => q.freshCommentCount > 0).length, 0);
  const freshCommentsTotal = groups.reduce(
    (sum, g) => sum + g.items.reduce((s, q) => s + q.freshCommentCount, 0),
    0,
  );
  const canFilter = freshQuestionsCount > 0;
  const displayedGroups = filterOn && canFilter
    ? groups.map((g) => ({ month: g.month, items: g.items.filter((q) => q.freshCommentCount > 0) })).filter((g) => g.items.length > 0)
    : groups;

  const myInitial = family?.firstName?.charAt(0).toUpperCase();
  const inCatchup = catchup?.catchupMode === "rattrapage" && (catchup.total ?? 0) > 0;
  const catchupRemaining = catchup ? Math.max(0, catchup.total - catchup.done) : 0;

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
              {inCatchup && (
                <View style={styles.catchupCard}>
                  <View style={styles.catchupHeaderRow}>
                    <Text style={styles.catchupKicker}>Ton rattrapage</Text>
                    <Pressable onPress={revealEverything}>
                      <Text style={styles.catchupRevealLink}>Tout dévoiler</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.catchupTitle}>
                    {catchup!.done} trouvée{catchup!.done === 1 ? "" : "s"} sur {catchup!.total} · encore {catchupRemaining} question
                    {catchupRemaining === 1 ? "" : "s"}
                  </Text>
                  <View style={styles.catchupTrack}>
                    <View style={[styles.catchupFill, { width: `${catchup!.total > 0 ? Math.round((catchup!.done / catchup!.total) * 100) : 0}%` }]} />
                  </View>
                </View>
              )}

              {canFilter && (
                <View style={styles.filterRow}>
                  <Pressable onPress={() => setFilterOn((v) => !v)} style={[styles.chip, filterOn && styles.chipOn]}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={filterOn ? S.white : S.ink} strokeWidth={2.4}>
                      <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                    <Text style={[styles.chipText, filterOn && styles.chipTextOn]}>Nouveaux commentaires</Text>
                    <View style={styles.chipCount}>
                      <Text style={styles.chipCountText}>{freshQuestionsCount}</Text>
                    </View>
                    {filterOn && (
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={S.white} strokeWidth={2.8}>
                        <Path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                      </Svg>
                    )}
                  </Pressable>
                  {filterOn && (
                    <Text style={styles.filterSummary}>
                      {freshCommentsTotal} nouveau{freshCommentsTotal === 1 ? "" : "x"} commentaire
                      {freshCommentsTotal === 1 ? "" : "s"} sur {freshQuestionsCount} réponse{freshQuestionsCount === 1 ? "" : "s"}
                    </Text>
                  )}
                </View>
              )}

              {displayedGroups.map((g) => (
                <View key={g.month} style={{ gap: 10, marginTop: 6 }}>
                  <Text style={styles.monthTitle}>{g.month}</Text>
                  {g.items.map((q) => (
                    <HistoryQuestionCard key={q.quizQuestionId} question={q} familyId={family.familyId} myInitial={myInitial} />
                  ))}
                </View>
              ))}

              {filterOn && (
                <Pressable onPress={() => setFilterOn(false)} style={styles.seeAllButton}>
                  <Text style={styles.seeAllText}>Voir toutes les questions</Text>
                </Pressable>
              )}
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

  catchupCard: { gap: 8, padding: 14, paddingVertical: 16, borderRadius: RADIUS.card, backgroundColor: S.waiting, ...solidShadow(S.waitingShadow, 5) },
  catchupHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catchupKicker: { fontSize: 12, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.waitingSoft },
  catchupRevealLink: { fontSize: 13, fontFamily: FONTS.bodyHeavy, color: S.sun, textDecorationLine: "underline" },
  catchupTitle: { fontFamily: FONTS.titleMedium, fontSize: 21, lineHeight: 24, color: S.white },
  catchupTrack: { height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  catchupFill: { height: "100%", borderRadius: 5, backgroundColor: S.sun },

  filterRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 2, borderColor: S.white, backgroundColor: "rgba(255,244,232,0.6)" },
  chipOn: { borderColor: S.action, backgroundColor: S.action },
  chipText: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.ink },
  chipTextOn: { color: S.white },
  chipCount: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: S.badgeRed, alignItems: "center", justifyContent: "center" },
  chipCountText: { fontSize: 12, color: S.white, fontFamily: FONTS.bodyHeavy },
  filterSummary: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  seeAllButton: { marginTop: 6, minHeight: 48, borderRadius: RADIUS.pill, borderWidth: 2, borderColor: S.white, backgroundColor: "rgba(255,244,232,0.5)", alignItems: "center", justifyContent: "center" },
  seeAllText: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
});
