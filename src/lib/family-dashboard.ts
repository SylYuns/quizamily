// État résumé d'une famille pour une carte (Accueil - choix de famille, écran 3) : une version
// allégée de la logique de src/app/home.tsx (computeQuizState), sans les profils de la tuile
// « Consulter les connaissances » qui n'ont pas leur place dans une carte de choix.
import { supabase } from "@/lib/supabase";

const LOW_RESERVE_THRESHOLD = 5;

export type FamilyCardRow = {
  kind: "action" | "wait" | "alert";
  title: string;
  sub: string;
  route: { pathname: string };
};

export type FamilyCardInfo = {
  rows: FamilyCardRow[];
  hasAction: boolean;
};

export async function computeFamilyCard(familyId: string, personId: string): Promise<FamilyCardInfo> {
  const rows: FamilyCardRow[] = [];

  const [{ data: factsData }, { data: sessionsData }, { data: correctionsCount }] = await Promise.all([
    supabase.from("facts").select("id").eq("family_id", familyId).eq("status", "active"),
    supabase
      .from("quiz_sessions")
      .select("id, status, closes_at")
      .eq("family_id", familyId)
      .order("created_at", { ascending: false }),
    supabase.rpc("get_my_pending_corrections_count", { p_family_id: familyId }),
  ]);

  const facts = factsData ?? [];
  const sessions = sessionsData ?? [];
  const correctionsBadge = (correctionsCount as number | null) ?? 0;

  if (correctionsBadge > 0) {
    rows.push({
      kind: "action",
      title: "Une correction proposée sur un de tes souvenirs",
      sub: `${correctionsBadge} proposition${correctionsBadge === 1 ? "" : "s"}`,
      route: { pathname: "/my-facts" },
    });
  }

  if (sessions.length === 0) {
    return { rows, hasAction: rows.length > 0 };
  }

  const factIds = facts.map((f) => f.id);
  const everPosed = new Set<string>();
  if (factIds.length > 0) {
    const { data: posedRows } = await supabase.from("quiz_questions").select("fact_id").in("fact_id", factIds);
    for (const row of posedRows ?? []) everPosed.add(row.fact_id);
  }
  const neverPosedCount = facts.filter((f) => !everPosed.has(f.id)).length;
  if (neverPosedCount < LOW_RESERVE_THRESHOLD) {
    rows.push({
      kind: "alert",
      title: `Plus que ${neverPosedCount} question${neverPosedCount === 1 ? "" : "s"} en réserve`,
      sub: "Et si tu passais voir Mamie ?",
      route: { pathname: "/add-fact" },
    });
  }

  const mostRecent = sessions[0];

  if (mostRecent.status === "open") {
    const { data: qq } = await supabase
      .from("quiz_questions")
      .select("id, facts (author_person_id)")
      .eq("session_id", mostRecent.id)
      .limit(1)
      .maybeSingle();

    if (!qq) return { rows, hasAction: rows.some((r) => r.kind === "action") };

    const authorPersonId = (qq.facts as unknown as { author_person_id: string } | null)?.author_person_id ?? null;
    const dateLabel = new Date(mostRecent.closes_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

    if (authorPersonId === personId) {
      const { data: pendingData } = await supabase.rpc("get_pending_validations", { p_quiz_question_id: qq.id });
      const pendingGroups = (pendingData?.pending as { count: number }[] | undefined) ?? [];
      const pendingCount = pendingGroups.reduce((sum, g) => sum + g.count, 0);
      if (pendingCount > 0) {
        rows.unshift({
          kind: "action",
          title: `${pendingCount} réponse${pendingCount === 1 ? "" : "s"} à valider`,
          sub: "",
          route: { pathname: "/validate" },
        });
      } else {
        rows.unshift({
          kind: "wait",
          title: "Ta question est en jeu",
          sub: `Révélation le ${dateLabel}`,
          route: { pathname: "/respond" },
        });
      }
      return { rows, hasAction: rows.some((r) => r.kind === "action") };
    }

    const { data: myRecipientRow } = await supabase
      .from("question_recipients")
      .select("result")
      .eq("quiz_question_id", qq.id)
      .eq("person_id", personId)
      .maybeSingle();

    if (myRecipientRow) {
      if (myRecipientRow.result === "unanswered") {
        rows.unshift({
          kind: "action",
          title: "Une question t'attend",
          sub: `Avant le ${dateLabel}`,
          route: { pathname: "/respond" },
        });
      } else {
        rows.unshift({
          kind: "wait",
          title: "Réponse envoyée",
          sub: `Révélation le ${dateLabel}`,
          route: { pathname: "/respond" },
        });
      }
    }
    return { rows, hasAction: rows.some((r) => r.kind === "action") };
  }

  // Session la plus récente clôturée.
  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  const lastSeen = await AsyncStorage.getItem(`quizamily:lastSeenReveal:${familyId}`).catch(() => null);
  if (lastSeen !== mostRecent.id) {
    rows.unshift({
      kind: "action",
      title: "La révélation est là",
      sub: "Qui a trouvé ? Découvre la réponse",
      route: { pathname: "/reveal" },
    });
  }

  return { rows, hasAction: rows.some((r) => r.kind === "action") };
}
