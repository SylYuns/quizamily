// Bilan du mois (écran 12 bis, docs/ecrans.md) : podium (bonnes réponses seulement, 3 marches,
// égalités partagées), auteurs du mois, titres (Coup de maître, Plume d'or, Toujours présent),
// progression personnelle, jauge de la famille, questions du mois, palmarès des mois passés.
// Maquette : BilanMois.dc.html (+ BilanMoisDebut, BilanMoisChoix).
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { FamilyHeaderBar } from "@/components/family-header";
import { HistoryQuestionCard, type HistoryQuestion } from "@/components/history-question-card";
import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, solidShadow, sunsetBackground } from "@/constants/soleil";
import { listMyFamilies, resolveMyFamily, setPersistedFamilyId, type MyFamilyMembership } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";
import { useInviteLink } from "@/lib/use-invite-link";

type TitlePerson = { personId: string; displayName: string };
type PodiumEntry = { personId: string; displayName: string; correctCount: number; rank: number };

type Bilan = {
  month: string;
  frozen: boolean;
  questionsRevealed: number;
  podium: PodiumEntry[];
  authors: { personId: string; displayName: string; authoredCount: number }[];
  titles: { coupDeMaitre: TitlePerson[]; plumeOr: TitlePerson[]; toujoursPresent: TitlePerson[] };
  me: { correctCount: number; receivedCount: number; bestStreak: number; factsAddedCount: number; totalCorrectEver: number; totalFactsEver: number };
  family: { correctTotal: number; expectedTotal: number; factsRevealedEver: number };
  questions: HistoryQuestion[];
};

type MonthOption = { month: string; championNames: string[]; championScore: number | null };

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function monthLabel(iso: string): string {
  const d = new Date(iso);
  const label = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function shortMonthLabel(iso: string): string {
  const d = new Date(iso);
  const label = d.toLocaleDateString("fr-FR", { month: "long" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
function toDateParam(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
function joinNames(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
}

export default function MonthlyReportScreen() {
  const params = useLocalSearchParams<{ family?: string }>();
  const paramFamily = typeof params.family === "string" && params.family.length > 0 ? params.family : null;

  const [ready, setReady] = useState(false);
  const [noSession, setNoSession] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [families, setFamilies] = useState<MyFamilyMembership[]>([]);
  const [familyIndex, setFamilyIndex] = useState(0);
  const family = families[familyIndex];
  const { copied, copy: copyInviteLink } = useInviteLink(family?.familyId ?? null);

  const today = new Date();
  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStart);

  const [bilan, setBilan] = useState<Bilan | null>(null);
  const [prevBilan, setPrevBilan] = useState<Bilan | null>(null);
  const [loadingBilan, setLoadingBilan] = useState(false);
  const [monthOptions, setMonthOptions] = useState<MonthOption[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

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
    const familyId = family.familyId;
    let cancelled = false;

    async function loadBilan() {
      setLoadingBilan(true);
      const { data } = await supabase.rpc("get_monthly_bilan", { p_family_id: familyId, p_month: toDateParam(selectedMonth) });
      if (cancelled) return;
      const result = data as Bilan;
      setBilan(result);

      if (monthKey(selectedMonth) === monthKey(currentMonthStart) && result.questionsRevealed < 2) {
        const { data: prevData } = await supabase.rpc("get_monthly_bilan", {
          p_family_id: familyId,
          p_month: toDateParam(addMonths(selectedMonth, -1)),
        });
        if (cancelled) return;
        setPrevBilan(prevData as Bilan);
      } else {
        setPrevBilan(null);
      }
      setLoadingBilan(false);
    }

    loadBilan();
    return () => {
      cancelled = true;
    };
  }, [family?.familyId, selectedMonth]);

  useEffect(() => {
    if (!family) return;
    let cancelled = false;
    async function loadMonths() {
      const { data } = await supabase.rpc("get_bilan_months", { p_family_id: family!.familyId });
      if (cancelled) return;
      setMonthOptions(
        ((data ?? []) as Record<string, unknown>[]).map((r) => ({
          month: r.month as string,
          championNames: (r.champion_names as string[]) ?? [],
          championScore: (r.champion_score as number | null) ?? null,
        })),
      );
    }
    loadMonths();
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

  const isDebut = prevBilan !== null;
  const displayed = isDebut ? prevBilan! : bilan;
  const isCurrentMonth = monthKey(selectedMonth) === monthKey(currentMonthStart);
  const canGoNext = !isCurrentMonth;
  const earliestMonth = monthOptions.length > 0 ? monthOptions[monthOptions.length - 1].month : null;
  const canGoPrev = !earliestMonth || toDateParam(selectedMonth) !== toDateParam(new Date(earliestMonth));

  const feed = isDebut && bilan ? [...bilan.questions, ...prevBilan!.questions] : (bilan?.questions ?? []);

  return (
    <View style={[styles.screen, sunsetBackground]}>
      {!ready || !family ? (
        <View style={styles.centered}>
          <ActivityIndicator color={S.action} />
        </View>
      ) : (
        <>
          <FamilyHeaderBar
            title="Bilan du mois"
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

          {loadingBilan && !bilan ? (
            <View style={styles.centered}>
              <ActivityIndicator color={S.action} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.main}>
              <View style={styles.monthSelector}>
                <Pressable
                  accessibilityLabel="Mois précédent"
                  disabled={!canGoPrev}
                  onPress={() => setSelectedMonth((m) => addMonths(m, -1))}
                  style={styles.monthArrow}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={canGoPrev ? S.action : "#C9B9A8"} strokeWidth={2.8}>
                    <Path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </Pressable>
                <Pressable onPress={() => setPickerOpen(true)} style={styles.monthLabelButton}>
                  <Text style={styles.monthLabelText}>{monthLabel(toDateParam(selectedMonth))}</Text>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.8}>
                    <Path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </Pressable>
                <Pressable
                  accessibilityLabel="Mois suivant"
                  disabled={!canGoNext}
                  onPress={() => setSelectedMonth((m) => addMonths(m, 1))}
                  style={styles.monthArrow}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={canGoNext ? S.action : "#C9B9A8"} strokeWidth={2.8}>
                    <Path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </Pressable>
              </View>

              {isDebut && bilan && (
                <View style={styles.debutBanner}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.2} style={{ flexShrink: 0 }}>
                    <Path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" strokeLinejoin="round" />
                    <Path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  </Svg>
                  <Text style={styles.debutBannerText}>
                    {monthLabel(toDateParam(selectedMonth))} commence : {bilan.questionsRevealed} question
                    {bilan.questionsRevealed === 1 ? "" : "s"} révélée{bilan.questionsRevealed === 1 ? "" : "s"}. Le podium de{" "}
                    {shortMonthLabel(toDateParam(selectedMonth)).toLowerCase()} s&apos;affichera dès la 2ᵉ.
                  </Text>
                </View>
              )}

              {displayed && displayed.podium.length > 0 && (
                <PodiumCard
                  kicker={isDebut ? `Les champions de ${shortMonthLabel(displayed.month).toLowerCase()}` : `Le podium de ${shortMonthLabel(displayed.month).toLowerCase()}`}
                  podium={displayed.podium}
                />
              )}

              {displayed && displayed.authors.length > 0 && (
                <View style={styles.authorsCard}>
                  <View style={{ flexDirection: "row" }}>
                    {displayed.authors.map((a, i) => (
                      <PersonAvatar key={a.personId} personId={a.personId} firstName={a.displayName} size={44} isCentral={false} style={i > 0 ? { marginLeft: -12 } : undefined} />
                    ))}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.authorsKicker}>Les auteurs de {shortMonthLabel(displayed.month).toLowerCase()}</Text>
                    <Text style={styles.authorsText}>
                      {displayed.authors.length <= 2
                        ? // Tournure sans pronom genré (« il »/« elle ») : l'auteur accorderait le participe, pas
                          // disponible ici (displayName seul, pas le genre de la personne).
                          `Merci ${joinNames(displayed.authors.map((a) => a.displayName))} ! ${displayed.authors.reduce((s, a) => s + a.authoredCount, 0)} souvenir${displayed.authors.reduce((s, a) => s + a.authoredCount, 0) === 1 ? "" : "s"} du mois mis en jeu.`
                        : `${displayed.authors.length} auteurs ont fait jouer la famille ce mois-ci.`}
                    </Text>
                  </View>
                </View>
              )}

              {displayed && (displayed.titles.coupDeMaitre.length > 0 || displayed.titles.plumeOr.length > 0 || displayed.titles.toujoursPresent.length > 0) && (
                <View style={{ gap: 10 }}>
                  <Text style={styles.sectionKicker}>Les titres de {shortMonthLabel(displayed.month).toLowerCase()}</Text>
                  <View style={styles.titlesGrid}>
                    <TitleTile label="Coup de maître" people={displayed.titles.coupDeMaitre} why="Seul à trouver une question" />
                    <TitleTile label="Plume d'or" people={displayed.titles.plumeOr} why="Le plus de souvenirs ajoutés" />
                    <TitleTile label="Toujours présent" people={displayed.titles.toujoursPresent} why="A répondu à toutes ses questions" />
                  </View>
                </View>
              )}

              {bilan && (
                <View style={styles.meCard}>
                  <Text style={styles.meTitle}>Toi, ce mois-ci</Text>
                  <View style={styles.statsGrid}>
                    <StatTile value={`${bilan.me.correctCount}/${bilan.me.receivedCount}`} label="bonnes réponses" />
                    <StatTile value={String(bilan.me.bestStreak)} label="d'affilée, ta meilleure série" />
                    <StatTile value={String(bilan.me.factsAddedCount)} label="souvenirs ajoutés" />
                  </View>
                  <Text style={styles.meFootnote}>
                    Depuis le début : {bilan.me.totalCorrectEver} bonne{bilan.me.totalCorrectEver === 1 ? "" : "s"} réponse
                    {bilan.me.totalCorrectEver === 1 ? "" : "s"}, {bilan.me.totalFactsEver} souvenir{bilan.me.totalFactsEver === 1 ? "" : "s"} ajouté
                    {bilan.me.totalFactsEver === 1 ? "" : "s"}.
                  </Text>
                </View>
              )}

              {bilan && (
                <View style={styles.familyCard}>
                  <View pointerEvents="none" style={[styles.decorDisc, styles.moonLight]} />
                  <View pointerEvents="none" style={[styles.decorDisc, styles.moonShadow]} />
                  <Text style={styles.familyKicker}>Toute la famille</Text>
                  <Text style={styles.familyTitle}>
                    Ensemble, {bilan.family.correctTotal} bonne{bilan.family.correctTotal === 1 ? "" : "s"} réponse
                    {bilan.family.correctTotal === 1 ? "" : "s"} sur {bilan.family.expectedTotal} ce mois-ci
                  </Text>
                  <View style={styles.gaugeTrack}>
                    <View
                      style={[
                        styles.gaugeFill,
                        { width: `${bilan.family.expectedTotal > 0 ? Math.round((bilan.family.correctTotal / bilan.family.expectedTotal) * 100) : 0}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.familySub}>
                    {bilan.family.expectedTotal > 0 ? Math.round((bilan.family.correctTotal / bilan.family.expectedTotal) * 100) : 0} % · Depuis le
                    début, {bilan.family.factsRevealedEver} souvenir{bilan.family.factsRevealedEver === 1 ? "" : "s"} révélé
                    {bilan.family.factsRevealedEver === 1 ? "" : "s"}.
                  </Text>
                </View>
              )}

              {feed.length > 0 && (
                <View style={{ gap: 10 }}>
                  <Text style={styles.sectionKicker}>
                    {isDebut ? `Les questions de ${shortMonthLabel(toDateParam(selectedMonth)).toLowerCase()} et ${shortMonthLabel(displayed!.month).toLowerCase()}` : `Les questions de ${shortMonthLabel(toDateParam(selectedMonth)).toLowerCase()}`}
                  </Text>
                  {feed.map((q) => (
                    <HistoryQuestionCard key={q.quizQuestionId} question={q} familyId={family.familyId} />
                  ))}
                </View>
              )}

              {monthOptions.length > 1 && (
                <View style={styles.palmaresCard}>
                  <Text style={styles.palmaresTitle}>Les champions des mois passés</Text>
                  {monthOptions
                    .filter((m) => toDateParam(selectedMonth) !== `${m.month}`)
                    .slice(0, 6)
                    .map((m) => (
                      <Pressable
                        key={m.month}
                        onPress={() => setSelectedMonth(new Date(m.month))}
                        style={styles.palmaresRow}
                      >
                        <Text style={styles.palmaresMonth}>{shortMonthLabel(m.month)}</Text>
                        <View style={{ flexDirection: "row" }}>
                          {m.championNames.map((n, i) => (
                            <PersonAvatar key={n + i} personId={n} firstName={n} size={32} isCentral={false} style={i > 0 ? { marginLeft: -10 } : undefined} />
                          ))}
                        </View>
                        <Text style={styles.palmaresNames} numberOfLines={1}>
                          {joinNames(m.championNames)}
                        </Text>
                        {m.championScore !== null && (
                          <Text style={styles.palmaresScore}>
                            {m.championScore} bonne{m.championScore === 1 ? "" : "s"}
                          </Text>
                        )}
                        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.8}>
                          <Path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                      </Pressable>
                    ))}
                </View>
              )}
            </ScrollView>
          )}

          {pickerOpen && (
            <>
              <Pressable style={styles.overlay} onPress={() => setPickerOpen(false)} />
              <View style={styles.pickerPanel}>
                <View style={styles.pickerHandle} />
                <Text style={styles.pickerTitle}>Choisir un mois</Text>
                <Text style={styles.pickerSub}>Chaque mois montre son champion.</Text>
                <View style={styles.pickerGrid}>
                  {monthOptions.map((m) => {
                    const isCurrent = toDateParam(currentMonthStart) === `${m.month}`;
                    return (
                      <Pressable
                        key={m.month}
                        onPress={() => {
                          setSelectedMonth(new Date(m.month));
                          setPickerOpen(false);
                        }}
                        style={[styles.pickerMonthTile, isCurrent && styles.pickerMonthTileCurrent]}
                      >
                        <Text style={styles.pickerMonthName}>{shortMonthLabel(m.month)}</Text>
                        <View style={{ flexDirection: "row", alignItems: "center", minHeight: 30 }}>
                          {m.championNames.map((n, i) => (
                            <PersonAvatar key={n + i} personId={n} firstName={n} size={30} isCentral={false} style={i > 0 ? { marginLeft: -8 } : undefined} />
                          ))}
                          {isCurrent && <Text style={styles.pickerCurrentTag}>en cours</Text>}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          )}
        </>
      )}
    </View>
  );
}

function buildPodiumSteps(podium: PodiumEntry[]) {
  const byRank = (rank: number) => podium.filter((p) => p.rank === rank);
  const order = [2, 1, 3];
  return order
    .map((rank) => byRank(rank))
    .filter((group) => group.length > 0)
    .map((group) => ({
      rank: group[0].rank,
      names: joinNames(group.map((p) => p.displayName)),
      people: group,
      score: `${group[0].correctCount} bonne${group[0].correctCount === 1 ? "" : "s"} réponse${group[0].correctCount === 1 ? "" : "s"}`,
    }));
}

function PodiumCard({ kicker, podium }: { kicker: string; podium: PodiumEntry[] }) {
  const steps = buildPodiumSteps(podium);
  const heightFor = (rank: number) => (rank === 1 ? 100 : rank === 2 ? 70 : 48);
  const first = podium.find((p) => p.rank === 1);
  const title = first ? `${first.displayName} mène la danse` : "";
  return (
    <View style={styles.podiumCard}>
      <View pointerEvents="none" style={[styles.decorDisc, styles.sunDecor]} />
      <Text style={styles.podiumKicker}>{kicker}</Text>
      <Text style={styles.podiumTitle}>{title}</Text>
      <View style={styles.podiumSteps}>
        {steps.map((s) => (
          <View key={s.rank} style={styles.podiumStep}>
            {s.rank === 1 && (
              <Svg width={30} height={20} viewBox="0 0 30 20">
                <Path d="M3 18 L1 4 L9 10 L15 1 L21 10 L29 4 L27 18 Z" fill={S.action} stroke={S.cream} strokeWidth={2} strokeLinejoin="round" />
              </Svg>
            )}
            <View style={{ flexDirection: "row" }}>
              {s.people.map((p, i) => (
                <PersonAvatar key={p.personId} personId={p.personId} firstName={p.displayName} size={s.rank === 1 ? 62 : s.rank === 2 ? 54 : 50} isCentral={false} style={i > 0 ? { marginLeft: -16 } : undefined} />
              ))}
            </View>
            <Text style={styles.podiumNames} numberOfLines={2}>
              {s.names}
            </Text>
            <Text style={styles.podiumScore}>{s.score}</Text>
            <View style={[styles.podiumBlock, { height: heightFor(s.rank) }]}>
              <Text style={styles.podiumRank}>{s.rank}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function TitleTile({ label, people, why }: { label: string; people: TitlePerson[]; why: string }) {
  if (people.length === 0) {
    return (
      <View style={[styles.titleTile, { opacity: 0.4 }]}>
        <Text style={styles.titleTileName}>{label}</Text>
        <Text style={styles.titleTileWhy}>Personne ce mois-ci</Text>
      </View>
    );
  }
  return (
    <View style={styles.titleTile}>
      <View style={styles.titleIconWrap}>
        <Text style={styles.titleIconText}>★</Text>
      </View>
      <Text style={styles.titleTileName}>{label}</Text>
      <View style={{ flexDirection: "row" }}>
        {people.map((p, i) => (
          <PersonAvatar key={p.personId} personId={p.personId} firstName={p.displayName} size={32} isCentral={false} style={i > 0 ? { marginLeft: -10 } : undefined} />
        ))}
      </View>
      <Text style={styles.titleTileWhy} numberOfLines={2}>
        {why}
      </Text>
    </View>
  );
}

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 32 },
  main: { padding: 16, paddingTop: 4, paddingBottom: 28, gap: 16, maxWidth: 480, width: "100%", alignSelf: "center" },

  monthSelector: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, padding: 4, borderRadius: 24, backgroundColor: "rgba(255,244,232,0.6)", borderWidth: 2, borderColor: S.white },
  monthArrow: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  monthLabelButton: { flexDirection: "row", alignItems: "center", gap: 6 },
  monthLabelText: { fontFamily: FONTS.titleMedium, fontSize: 19, color: S.ink },

  debutBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 18, backgroundColor: "rgba(255,244,232,0.6)", borderWidth: 2, borderColor: "rgba(255,255,255,0.8)" },
  debutBannerText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  decorDisc: { position: "absolute" },
  sunDecor: { top: -50, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: S.white, opacity: 0.25 },
  moonLight: { top: 12, right: 22, width: 40, height: 40, borderRadius: 20, backgroundColor: S.sun, opacity: 0.9 },
  moonShadow: { top: 6, right: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: S.waiting },

  podiumCard: { gap: 4, paddingTop: 20, paddingHorizontal: 16, paddingBottom: 0, borderRadius: RADIUS.card, backgroundColor: S.sun, overflow: "hidden", ...solidShadow("#C99A2E", 7) },
  podiumKicker: { fontSize: 13, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.action },
  podiumTitle: { fontFamily: FONTS.titleMedium, fontSize: 26, lineHeight: 28, color: S.ink },
  podiumSteps: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 8, marginTop: 14 },
  podiumStep: { alignItems: "center", gap: 6, width: 104 },
  podiumNames: { fontSize: 14, fontFamily: FONTS.bodyHeavy, textAlign: "center", color: S.ink },
  podiumScore: { fontSize: 12, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  podiumBlock: { width: "100%", alignItems: "center", paddingTop: 8, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: S.action },
  podiumRank: { fontFamily: FONTS.titleMedium, fontWeight: "700", fontSize: 26, color: S.sun },

  authorsCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: RADIUS.tile, backgroundColor: S.cream, borderWidth: 2, borderColor: "#C99A2E", borderStyle: "dashed" },
  authorsKicker: { fontSize: 12, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.action },
  authorsText: { fontSize: 15, fontFamily: FONTS.bodyHeavy, lineHeight: 19, color: S.ink },

  sectionKicker: { paddingHorizontal: 4, fontSize: 13, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.inkOnGround },
  titlesGrid: { flexDirection: "row", gap: 8 },
  titleTile: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 22, backgroundColor: "rgba(255,244,232,0.75)", borderWidth: 2, borderColor: S.white },
  titleIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: S.action, alignItems: "center", justifyContent: "center" },
  titleIconText: { color: S.sun, fontSize: 18 },
  titleTileName: { fontFamily: FONTS.titleMedium, fontSize: 15, textAlign: "center", color: S.ink },
  titleTileWhy: { fontSize: 11, fontFamily: FONTS.bodyBold, textAlign: "center", color: S.inkSoft },

  meCard: { gap: 12, padding: 18, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow() },
  meTitle: { fontFamily: FONTS.titleMedium, fontSize: 22, color: S.ink },
  statsGrid: { flexDirection: "row", gap: 8 },
  statTile: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 16, backgroundColor: S.white },
  statValue: { fontFamily: FONTS.titleMedium, fontSize: 22, color: S.action },
  statLabel: { fontSize: 11, fontFamily: FONTS.bodyBold, textAlign: "center", lineHeight: 14, color: S.inkSoft },
  meFootnote: { fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  familyCard: { gap: 10, padding: 18, borderRadius: RADIUS.card, backgroundColor: S.waiting, overflow: "hidden", ...solidShadow(S.waitingShadow, 6) },
  familyKicker: { fontSize: 13, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.waitingSoft },
  familyTitle: { fontFamily: FONTS.titleMedium, fontSize: 21, lineHeight: 24, color: S.white, paddingRight: 40 },
  gaugeTrack: { height: 14, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  gaugeFill: { height: "100%", borderRadius: 7, backgroundColor: S.sun },
  familySub: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.waitingSoft },

  palmaresCard: { gap: 8, padding: 16, paddingVertical: 14, borderRadius: 26, backgroundColor: "rgba(255,244,232,0.75)", borderWidth: 2, borderColor: S.white },
  palmaresTitle: { fontFamily: FONTS.titleMedium, fontSize: 20, color: S.ink },
  palmaresRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  palmaresMonth: { width: 82, fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.action },
  palmaresNames: { flex: 1, fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
  palmaresScore: { fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(59,31,20,0.35)" },
  pickerPanel: { position: "absolute", left: 0, right: 0, bottom: 0, gap: 12, padding: 18, paddingBottom: 26, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: S.cream, boxShadow: "0px -10px 30px rgba(59,31,20,0.25)" },
  pickerHandle: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#E6D2B8" },
  pickerTitle: { fontFamily: FONTS.titleMedium, fontSize: 23, color: S.ink },
  pickerSub: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  pickerGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pickerMonthTile: { width: "31%", alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 6, borderRadius: 20, borderWidth: 2, borderColor: "#EAD9BD", backgroundColor: S.white },
  pickerMonthTileCurrent: { borderWidth: 3, borderColor: S.action, backgroundColor: S.sun },
  pickerMonthName: { fontFamily: FONTS.titleMedium, fontSize: 17, color: S.ink },
  pickerCurrentTag: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.action },
});
