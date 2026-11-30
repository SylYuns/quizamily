// Accueil famille (écran 4, voir docs/ecrans.md et docs/design.md).
//
// Met en avant, dans l'ordre : le bouton "Participer au quiz" (son état dépend de la phase du
// jeu en cours, voir computeQuizState), "Consulter les connaissances" (ouvre l'arbre ; 4 profils
// tirés au hasard ouvrent directement l'arbre sur la personne, récapitulatif ouvert), puis
// "Ajouter un souvenir", "Historique" (écran 12, src/app/historique.tsx) et "Mes faits".
//
// Charte « Coucher de soleil » (src/constants/soleil.ts) : fond en dégradé, cartes colorées ;
// bouton du quiz brun-orangé quand une action est attendue, prune quand on attend.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { FamilyHeaderBar } from "@/components/family-header";
import { Icon } from "@/components/icons";
import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, solidShadow, sunsetBackground } from "@/constants/soleil";
import { pickHomeProfiles, type ProfileCandidate } from "@/lib/home-profiles";
import { listMyFamilies, resolveMyFamily, setPersistedFamilyId, type MyFamilyMembership } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";
import { useInviteLink } from "@/lib/use-invite-link";

const PLAYERS_NEEDED_FOR_FIRST_QUIZ = 3;
const LOW_RESERVE_THRESHOLD = 5;

type QuizState =
  | { kind: "demarrage"; playersCount: number; factsCount: number }
  | {
      kind: "strong" | "muted";
      title: string;
      sub: string;
      link?: string;
      badge?: number;
      onPress: () => void;
    };

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [noSession, setNoSession] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [families, setFamilies] = useState<MyFamilyMembership[]>([]);
  const [familyIndex, setFamilyIndex] = useState(0);

  const family = families[familyIndex] as MyFamilyMembership | undefined;

  const { copied, copy: copyInviteLink } = useInviteLink(family?.familyId ?? null);

  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [knowledgeSub, setKnowledgeSub] = useState("");
  const [profiles, setProfiles] = useState<ProfileCandidate[]>([]);
  const [reserveAlert, setReserveAlert] = useState<string | null>(null);
  const [correctionsBadge, setCorrectionsBadge] = useState(0);
  const [discussionAlert, setDiscussionAlert] = useState<{ count: number; factsCount: number; singleQuizQuestionId: string | null } | null>(null);

  async function loadFamilyDashboard(familyId: string, personId: string) {
    const [{ data: personsData }, { data: factsData }, { data: sessionsData }, { data: correctionsCount }, { data: discussionData }] =
      await Promise.all([
        supabase.from("persons").select("id, kind, first_name, is_central").eq("family_id", familyId),
        supabase.from("facts").select("id, subject_person_id").eq("family_id", familyId).eq("status", "active"),
        supabase
          .from("quiz_sessions")
          .select("id, status, closes_at")
          .eq("family_id", familyId)
          .order("created_at", { ascending: false }),
        supabase.rpc("get_my_pending_corrections_count", { p_family_id: familyId }),
        supabase.rpc("get_unread_discussion_summary", { p_family_id: familyId }),
      ]);

    const familyPersons = personsData ?? [];
    const players = familyPersons.filter((p) => p.kind === "player");
    const facts = factsData ?? [];
    const sessions = sessionsData ?? [];
    setCorrectionsBadge((correctionsCount as number | null) ?? 0);
    const discussion = discussionData as { totalComments: number; factsCount: number; singleQuizQuestionId: string | null } | null;
    setDiscussionAlert(
      discussion && discussion.totalComments > 0
        ? { count: discussion.totalComments, factsCount: discussion.factsCount, singleQuizQuestionId: discussion.singleQuizQuestionId }
        : null,
    );

    const factIds = facts.map((f) => f.id);
    const everPosed = new Set<string>();
    const revealed = new Set<string>();
    if (factIds.length > 0) {
      const { data: posedRows } = await supabase
        .from("quiz_questions")
        .select("fact_id, quiz_sessions (status)")
        .in("fact_id", factIds);
      for (const row of posedRows ?? []) {
        everPosed.add(row.fact_id);
        const status = (row.quiz_sessions as unknown as { status: string } | null)?.status;
        if (status === "closed") revealed.add(row.fact_id);
      }
    }
    const neverPosedCount = facts.filter((f) => !everPosed.has(f.id)).length;
    const revealedSubjects = new Set(facts.filter((f) => revealed.has(f.id)).map((f) => f.subject_person_id));

    // Profils de la tuile « Consulter les connaissances » : tirés à chaque chargement de
    // l'accueil (règle dans src/lib/home-profiles.ts).
    const revealedBySubject = new Map<string, number>();
    for (const f of facts) {
      if (revealed.has(f.id)) revealedBySubject.set(f.subject_person_id, (revealedBySubject.get(f.subject_person_id) ?? 0) + 1);
    }
    setProfiles(
      pickHomeProfiles(
        familyPersons.map((p) => ({
          id: p.id,
          firstName: p.first_name,
          isCentral: p.is_central,
          revealedCount: revealedBySubject.get(p.id) ?? 0,
        })),
      ),
    );

    if (sessions.length === 0) {
      setQuizState({ kind: "demarrage", playersCount: players.length, factsCount: facts.length });
      setKnowledgeSub("Découvre et complète l'arbre de la famille");
      setReserveAlert(null);
      return;
    }

    setKnowledgeSub(`${revealed.size} souvenir${revealed.size === 1 ? "" : "s"} sur ${revealedSubjects.size} personne${revealedSubjects.size === 1 ? "" : "s"}`);
    setReserveAlert(
      neverPosedCount < LOW_RESERVE_THRESHOLD
        ? `Plus que ${neverPosedCount} question${neverPosedCount === 1 ? "" : "s"} en réserve. Et si tu passais voir Mamie ?`
        : null,
    );

    const mostRecent = sessions[0];

    if (mostRecent.status === "open") {
      const { data: qq } = await supabase
        .from("quiz_questions")
        .select("id, fact_id, facts (author_person_id)")
        .eq("session_id", mostRecent.id)
        .limit(1)
        .maybeSingle();

      if (!qq) {
        setQuizState(mutedState("Quiz en cours", "Impossible de charger la question en cours.", null));
        return;
      }

      const authorPersonId = (qq.facts as unknown as { author_person_id: string } | null)?.author_person_id ?? null;
      const dateLabel = new Date(mostRecent.closes_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

      if (authorPersonId === personId) {
        // question_recipients ne laisse chacun voir que sa propre ligne tant que la session
        // est ouverte (voir docs/data-model.md) : l'auteur passe par get_question_participants
        // (security definer) pour savoir qui a répondu, sans jamais voir le contenu des réponses.
        const [{ data: participants }, { data: pendingData }] = await Promise.all([
          supabase.rpc("get_question_participants", { p_quiz_question_id: qq.id }),
          supabase.rpc("get_pending_validations", { p_quiz_question_id: qq.id }),
        ]);
        const participantRows = (participants as { answered: boolean }[] | null) ?? [];
        const pendingGroups = (pendingData?.pending as { count: number }[] | undefined) ?? [];
        const pendingCount = pendingGroups.reduce((sum, g) => sum + g.count, 0);
        if (pendingCount > 0) {
          setQuizState(
            strongState(
              `${pendingCount} réponse${pendingCount === 1 ? "" : "s"} à valider`,
              `Ta question · ${participantRows.length} joueur${participantRows.length === 1 ? "" : "s"} ont répondu`,
              pendingCount,
              () => router.push({ pathname: "/validate", params: { family: familyId } }),
            ),
          );
        } else {
          const answeredCount = participantRows.filter((p) => p.answered).length;
          setQuizState(
            mutedState(
              "Ta question est en jeu",
              `${answeredCount} joueur${answeredCount === 1 ? "" : "s"} sur ${participantRows.length} ont répondu · révélation le ${dateLabel}`,
              "Voir ma question",
              () => router.push({ pathname: "/respond", params: { family: familyId } }),
            ),
          );
        }
        return;
      }

      const { data: myRecipientRow } = await supabase
        .from("question_recipients")
        .select("result")
        .eq("quiz_question_id", qq.id)
        .eq("person_id", personId)
        .maybeSingle();
      const myRow = myRecipientRow;
      if (!myRow) {
        setQuizState(
          mutedState("Un quiz est en cours", "Tu n'y participes pas cette fois : tu as rejoint après la pioche.", null),
        );
        return;
      }

      if (myRow.result === "unanswered") {
        setQuizState(
          strongState("Une question t'attend", `À répondre avant le ${dateLabel}`, 1, () =>
            router.push({ pathname: "/respond", params: { family: familyId } }),
          ),
        );
      } else {
        setQuizState(
          mutedState("Réponse envoyée", `Révélation le ${dateLabel}`, "Voir ou modifier ma réponse", () =>
            router.push({ pathname: "/respond", params: { family: familyId } }),
          ),
        );
      }
      return;
    }

    // Session la plus récente clôturée : "La révélation est là !" tant qu'elle n'a pas été
    // consultée (reveal.tsx marque la dernière session vue sur l'appareil), sinon "entre-deux".
    const lastSeen = await AsyncStorage.getItem(`quizamily:lastSeenReveal:${familyId}`).catch(() => null);
    if (lastSeen !== mostRecent.id) {
      setQuizState(
        strongState("La révélation est là !", "Découvre qui avait trouvé", 1, () =>
          router.push({ pathname: "/reveal", params: { family: familyId } }),
        ),
      );
      return;
    }

    if (neverPosedCount === 0) {
      setQuizState(
        mutedState(
          "Pas de prochain quiz",
          "Il n'y a plus de souvenirs à piocher.",
          "Ajouter des souvenirs",
          () => router.push({ pathname: "/add-fact", params: { family: familyId } }),
        ),
      );
    } else {
      setQuizState(
        mutedState("Quiz terminé", "En attente du prochain quiz", "Revoir la dernière révélation", () =>
          router.push({ pathname: "/reveal", params: { family: familyId } }),
        ),
      );
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        if (!cancelled) {
          setNoSession(true);
          setLoading(false);
        }
        return;
      }

      setUserId(userId);
      const myFamilies = await listMyFamilies(userId);
      if (cancelled) return;
      if (myFamilies.length === 0) {
        setLoading(false);
        return;
      }
      setFamilies(myFamilies);

      const current = await resolveMyFamily(userId, myFamilies);
      if (cancelled || !current) {
        setLoading(false);
        return;
      }
      setFamilyIndex(myFamilies.findIndex((f) => f.familyId === current.familyId));

      await loadFamilyDashboard(current.familyId, current.personId);
      if (!cancelled) setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function switchFamily(familyId: string) {
    const next = families.find((f) => f.familyId === familyId);
    if (!next) return;
    if (userId) setPersistedFamilyId(userId, familyId);
    setFamilyIndex(families.findIndex((f) => f.familyId === familyId));
    setLoading(true);
    loadFamilyDashboard(next.familyId, next.personId).then(() => setLoading(false));
  }

  if (loading) {
    return (
      <View style={[styles.screen, sunsetBackground, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={S.action} />
      </View>
    );
  }

  if (noSession) {
    return <Redirect href="/" />;
  }

  if (families.length === 0) {
    return <Redirect href="/family-setup" />;
  }

  // Garanti non-nul après les gardes ci-dessus (families.length > 0 et familyIndex à jour).
  const currentFamily = family!;

  function openTree(personId?: string) {
    // La famille est explicite dans le lien (voir src/lib/my-family.ts) : sans ça, l'écran
    // suivant devine sa propre famille et peut tomber sur une autre que celle affichée ici.
    const familyParam = families[familyIndex]?.familyId;
    if (personId) router.push({ pathname: "/family-tree", params: { person: personId, recap: "1", family: familyParam } });
    else router.push({ pathname: "/family-tree", params: { family: familyParam } });
  }

  function goAddFact() {
    router.push({ pathname: "/add-fact", params: { family: families[familyIndex]?.familyId } });
  }

  return (
    <View style={[styles.screen, sunsetBackground]}>
      <FamilyHeaderBar
        title={currentFamily.familyName}
        showBack={false}
        families={families}
        currentFamilyId={currentFamily.familyId}
        currentUserId={userId}
        onSwitchFamily={switchFamily}
        copied={copied}
        onCopyInvite={copyInviteLink}
        onSessionCreated={() => loadFamilyDashboard(currentFamily.familyId, currentFamily.personId)}
        onEmblemChanged={({ symbol, color }) =>
          setFamilies((prev) =>
            prev.map((f) => (f.familyId === currentFamily.familyId ? { ...f, emblemSymbol: symbol, emblemColor: color } : f)),
          )
        }
      />

      <ScrollView contentContainerStyle={styles.main}>
        <Text style={styles.greeting}>Bonjour {currentFamily.firstName}</Text>

        {quizState?.kind === "demarrage" ? (
          <View style={styles.startCard}>
            <Text style={styles.startTitle}>Lancer votre premier quiz</Text>
            <Text style={styles.startSub}>
              Le premier quiz démarre dès que la famille compte {PLAYERS_NEEDED_FOR_FIRST_QUIZ} joueurs et quelques
              souvenirs.
            </Text>
            <View style={{ gap: 10 }}>
              <StartStep done label="Famille créée" />
              <StartStep
                done={quizState.playersCount >= PLAYERS_NEEDED_FOR_FIRST_QUIZ}
                label={
                  quizState.playersCount >= PLAYERS_NEEDED_FOR_FIRST_QUIZ
                    ? `${quizState.playersCount} joueurs`
                    : `${quizState.playersCount} joueur${quizState.playersCount === 1 ? "" : "s"} sur ${PLAYERS_NEEDED_FOR_FIRST_QUIZ} · encore ${PLAYERS_NEEDED_FOR_FIRST_QUIZ - quizState.playersCount} à inviter`
                }
              />
              <StartStep
                done={quizState.factsCount > 0}
                label={`${quizState.factsCount} souvenir${quizState.factsCount === 1 ? "" : "s"} ajouté${quizState.factsCount === 1 ? "" : "s"} pour l'instant`}
              />
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable onPress={copyInviteLink} style={styles.startButtonPrimary}>
                <Text style={styles.startButtonPrimaryText}>{copied ? "Lien copié !" : "Inviter des membres"}</Text>
              </Pressable>
              <Pressable onPress={goAddFact} style={styles.startButtonSecondary}>
                <Text style={styles.startButtonSecondaryText}>Ajouter un souvenir</Text>
              </Pressable>
            </View>
          </View>
        ) : quizState?.kind === "strong" ? (
          <Pressable onPress={quizState.onPress} style={styles.quizStrong}>
            {/* Décor : un soleil qui se couche dans le coin. */}
            <View pointerEvents="none" style={[styles.decorDisc, styles.sunOuter]} />
            <View pointerEvents="none" style={[styles.decorDisc, styles.sunInner]} />
            <View style={styles.quizStrongTop}>
              <Text style={[styles.quizLabel, { color: S.actionSoft }]}>Participer au quiz</Text>
              {!!quizState.badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{quizState.badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.quizTitle}>{quizState.title}</Text>
            <Text style={[styles.quizSub, { color: S.actionSoft }]}>{quizState.sub}</Text>
          </Pressable>
        ) : quizState?.kind === "muted" ? (
          <Pressable onPress={quizState.onPress} style={styles.quizMuted}>
            {/* Décor : une lune (deux disques superposés) et deux étoiles. */}
            <View pointerEvents="none" style={[styles.decorDisc, styles.moonLight]} />
            <View pointerEvents="none" style={[styles.decorDisc, styles.moonShadow]} />
            <View pointerEvents="none" style={[styles.star, { top: 58, right: 70 }]} />
            <View pointerEvents="none" style={[styles.star, { top: 24, right: 88, width: 4, height: 4 }]} />
            <Text style={[styles.quizLabel, { color: S.waitingSoft }]}>Participer au quiz</Text>
            <Text style={styles.quizTitle}>{quizState.title}</Text>
            <Text style={[styles.quizSub, { color: S.waitingSoft }]}>{quizState.sub}</Text>
            {quizState.link && (
              <View style={styles.quizMutedLinkRow}>
                <Text style={styles.quizMutedLink}>{quizState.link}</Text>
                <Icon name="chevron-right" size={14} color={S.sun} />
              </View>
            )}
          </Pressable>
        ) : null}

        {discussionAlert && (
          <Pressable
            onPress={() =>
              discussionAlert.factsCount === 1 && discussionAlert.singleQuizQuestionId
                ? router.push({ pathname: "/reveal", params: { questionId: discussionAlert.singleQuizQuestionId, family: families[familyIndex]?.familyId } })
                : router.push({ pathname: "/historique", params: { family: families[familyIndex]?.familyId, filtre: "1" } })
            }
            style={styles.discussionCard}
          >
            <View style={styles.discussionIconWrap}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.sun} strokeWidth={2.4}>
                <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <View style={styles.discussionBadge}>
                <Text style={styles.discussionBadgeText}>{discussionAlert.count}</Text>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.discussionTitle}>Ça discute !</Text>
              <Text style={styles.discussionSub}>
                {discussionAlert.factsCount === 1
                  ? `${discussionAlert.count} nouveau${discussionAlert.count === 1 ? "" : "x"} commentaire${discussionAlert.count === 1 ? "" : "s"}`
                  : `${discussionAlert.count} nouveaux commentaires sur ${discussionAlert.factsCount} réponses`}
              </Text>
            </View>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.6}>
              <Path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        )}

        {/* Toucher un profil ouvre l'arbre sur la personne, récapitulatif ouvert ; toucher
            ailleurs sur la tuile ouvre l'arbre normalement. */}
        <Pressable onPress={() => openTree()} style={styles.knowledgeTile}>
          {profiles.length > 0 && (
            <View style={styles.profilesGrid}>
              {profiles.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityLabel={`Voir ${p.firstName} dans l'arbre`}
                  onPress={() => openTree(p.id)}
                  hitSlop={4}
                >
                  <PersonAvatar personId={p.id} firstName={p.firstName} size={58} isCentral={p.isCentral} />
                </Pressable>
              ))}
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.knowledgeTitle} numberOfLines={2}>
              Consulter les connaissances
            </Text>
            <Text style={styles.knowledgeSub}>{knowledgeSub}</Text>
          </View>
        </Pressable>

        <View style={styles.addCard}>
          <Pressable onPress={goAddFact} style={styles.addButton}>
            <View style={styles.addIcon}>
              <Text style={styles.addIconText}>+</Text>
            </View>
            <Text style={styles.addTitle}>Ajouter un souvenir</Text>
          </Pressable>
          {reserveAlert && (
            <View style={styles.alertBanner}>
              <Icon name="warning" size={16} color={S.alertInk} />
              <Text style={styles.alertText}>{reserveAlert}</Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={() => router.push({ pathname: "/monthly-report", params: { family: families[familyIndex]?.familyId } })}
          style={styles.monthlyReportButton}
        >
          <Text style={styles.monthlyReportText}>Bilan du mois</Text>
        </Pressable>

        <View style={styles.tilesRow}>
          <Pressable
            onPress={() => router.push({ pathname: "/historique", params: { family: families[familyIndex]?.familyId } })}
            style={styles.tile}
          >
            <Text style={styles.tileText}>Historique</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: "/my-facts", params: { family: families[familyIndex]?.familyId } })}
            style={styles.tile}
          >
            <Text style={styles.tileText}>Mes faits</Text>
            {correctionsBadge > 0 && (
              <View style={styles.tileBadge}>
                <Text style={styles.tileBadgeText}>{correctionsBadge}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function strongState(
  title: string,
  sub: string,
  badge: number | undefined,
  onPress: () => void,
): QuizState {
  return { kind: "strong", title, sub, badge, onPress };
}

function mutedState(
  title: string,
  sub: string,
  link: string | null,
  onPress?: () => void,
): QuizState {
  return { kind: "muted", title, sub, link: link ?? undefined, onPress: onPress ?? (() => {}) };
}

function StartStep({ done, label }: { done: boolean; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={[styles.stepCircle, done && styles.stepCircleDone]}>
        {done && <Text style={styles.stepCheck}>✓</Text>}
      </View>
      <Text style={styles.stepLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { padding: 16, paddingTop: 8, gap: 14, maxWidth: 480, width: "100%", alignSelf: "center" },
  greeting: { fontFamily: FONTS.title, fontSize: 26, color: S.ink },

  // ---------- Bouton du quiz ----------
  quizLabel: { fontSize: 14, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.84, textTransform: "uppercase" },
  quizTitle: { fontFamily: FONTS.title, fontSize: 30, lineHeight: 33, color: S.white },
  quizSub: { fontSize: 15, fontFamily: FONTS.bodySemi },
  quizStrong: {
    paddingVertical: 24,
    paddingHorizontal: 22,
    borderRadius: RADIUS.card,
    backgroundColor: S.action,
    gap: 10,
    overflow: "hidden",
    ...solidShadow(S.actionShadow),
  },
  quizStrongTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  quizMuted: {
    paddingVertical: 24,
    paddingHorizontal: 22,
    borderRadius: RADIUS.card,
    backgroundColor: S.waiting,
    gap: 10,
    overflow: "hidden",
    ...solidShadow(S.waitingShadow),
  },
  quizMutedLinkRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  quizMutedLink: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.sun },
  decorDisc: { position: "absolute" },
  sunOuter: { top: -46, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: S.sun, opacity: 0.22 },
  sunInner: { top: -12, right: -6, width: 82, height: 82, borderRadius: 41, backgroundColor: S.sun, opacity: 0.35 },
  moonLight: { top: 14, right: 26, width: 46, height: 46, borderRadius: 23, backgroundColor: S.sun, opacity: 0.9 },
  moonShadow: { top: 8, right: 14, width: 46, height: 46, borderRadius: 23, backgroundColor: S.waiting },
  star: { position: "absolute", width: 5, height: 5, borderRadius: 3, backgroundColor: S.actionSoft },
  badge: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 10,
    backgroundColor: S.sun,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: S.ink, fontFamily: FONTS.bodyHeavy, fontSize: 16 },

  // ---------- Ça discute ! ----------
  discussionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 14,
    borderWidth: 2,
    borderColor: S.white,
    borderRadius: RADIUS.tile,
    backgroundColor: S.cream,
    ...solidShadow("rgba(138,58,18,0.18)", 4),
  },
  discussionIconWrap: { position: "relative", width: 40, height: 40, borderRadius: 20, backgroundColor: S.action, alignItems: "center", justifyContent: "center" },
  discussionBadge: { position: "absolute", top: -5, right: -6, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, borderWidth: 2, borderColor: S.cream, backgroundColor: S.badgeRed, alignItems: "center", justifyContent: "center" },
  discussionBadgeText: { fontSize: 11, fontFamily: FONTS.bodyHeavy, color: S.white },
  discussionTitle: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: S.ink },
  discussionSub: { fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  // ---------- Connaissances ----------
  knowledgeTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    minHeight: 104,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: RADIUS.card,
    backgroundColor: S.knowledge,
    ...solidShadow(),
  },
  // 2 colonnes de ronds de 58 px : jusqu'à 4 profils en carré.
  profilesGrid: { width: 126, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  knowledgeTitle: { fontFamily: FONTS.title, fontSize: 20, lineHeight: 23, color: S.ink },
  knowledgeSub: { fontSize: 15, fontFamily: FONTS.bodySemi, color: S.knowledgeInk },

  // ---------- Ajouter un souvenir ----------
  addCard: { borderRadius: 28, backgroundColor: S.sun, overflow: "hidden", ...solidShadow(undefined, 6) },
  addButton: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 66, paddingHorizontal: 18, paddingVertical: 11 },
  addIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: S.action, alignItems: "center", justifyContent: "center" },
  addIconText: { color: S.white, fontSize: 24, fontFamily: FONTS.bodyHeavy },
  addTitle: { fontFamily: FONTS.title, fontSize: 21, color: S.ink },
  alertBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: S.alertBg },
  alertText: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.alertInk, flexShrink: 1 },

  monthlyReportButton: {
    minHeight: 60,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: S.white,
    backgroundColor: S.creamStrong,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(undefined, 5),
  },
  monthlyReportText: { fontFamily: FONTS.title, fontSize: 18, color: S.ink },

  // ---------- Tuiles ----------
  tilesRow: { flexDirection: "row", gap: 12 },
  tile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: S.glassBorder,
    borderRadius: RADIUS.tile,
    backgroundColor: S.glass,
  },
  tileText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.ink },
  tileBadge: {
    marginLeft: "auto",
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    backgroundColor: S.badgeRed,
    alignItems: "center",
    justifyContent: "center",
  },
  tileBadgeText: { color: S.white, fontSize: 13, fontFamily: FONTS.bodyHeavy },

  // ---------- Famille qui démarre ----------
  startCard: { padding: 20, borderRadius: RADIUS.card, backgroundColor: S.cream, gap: 14, ...solidShadow() },
  startTitle: { fontFamily: FONTS.title, fontSize: 25, color: S.ink },
  startSub: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.bodySemi, color: S.inkSoft },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: S.action,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleDone: { backgroundColor: S.action },
  stepCheck: { color: S.white, fontSize: 14, fontFamily: FONTS.bodyHeavy },
  stepLabel: { fontSize: 16, fontFamily: FONTS.bodySemi, color: S.ink },
  startButtonPrimary: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 4),
  },
  startButtonPrimaryText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 15 },
  startButtonSecondary: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: S.action,
    alignItems: "center",
    justifyContent: "center",
  },
  startButtonSecondaryText: { color: S.action, fontFamily: FONTS.bodyHeavy, fontSize: 15 },
});
