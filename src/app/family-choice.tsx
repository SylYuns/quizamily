// Accueil - choix de famille (écran 3, docs/ecrans.md), charte « Coucher de soleil » piste A
// retenue le 2026-11-24 (docs/maquettes/soleil/ChoixFamille.dc.html) : une carte par famille,
// teintée de la couleur de son emblème ; dans la carte, les actions puis les alertes ; toucher
// une ligne va directement à l'action, toucher l'en-tête ouvre l'accueil de la famille.
//
// N'existe que si le joueur a au moins 2 familles (voir src/app/index.tsx pour la règle
// d'arrivée). Depuis une famille, on change de famille par le menu de l'emblème : cet écran ne
// sert qu'à l'arrivée.
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { GiveFeedbackSheet } from "@/components/give-feedback-sheet";
import { Icon } from "@/components/icons";
import { LogoSymbol } from "@/components/logo-symbol";
import { FlagMenuIcon } from "@/components/soleil";
import { EMBLEM_PALETTE, FONTS, S, solidShadow, sunsetBackground } from "@/constants/soleil";
import { computeFamilyCard, type FamilyCardRow } from "@/lib/family-dashboard";
import { listMyFamilies, setPersistedFamilyId, type MyFamilyMembership } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";

type FamilyCard = { membership: MyFamilyMembership; rows: FamilyCardRow[] };

export default function FamilyChoiceScreen() {
  const [loading, setLoading] = useState(true);
  const [noSession, setNoSession] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [cards, setCards] = useState<FamilyCard[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const id = userData.user?.id;
      if (!id) {
        if (!cancelled) {
          setNoSession(true);
          setLoading(false);
        }
        return;
      }
      setUserId(id);
      setUserEmail(userData.user?.email ?? "");

      const families = await listMyFamilies(id);
      if (cancelled) return;
      if (families.length === 0) {
        setLoading(false);
        return;
      }

      const withRows = await Promise.all(
        families.map(async (membership) => ({ membership, ...(await computeFamilyCard(membership.familyId, membership.personId)) })),
      );
      if (cancelled) return;

      // Ordre : familles avec une action, puis avec une alerte, puis les autres.
      const ordered = [...withRows].sort((a, b) => {
        const score = (c: typeof a) => (c.hasAction ? 2 : c.rows.length > 0 ? 1 : 0);
        return score(b) - score(a);
      });
      setCards(ordered.map((c) => ({ membership: c.membership, rows: c.rows })));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function openFamily(familyId: string) {
    if (userId) setPersistedFamilyId(userId, familyId);
    router.push({ pathname: "/home", params: { family: familyId } });
  }

  function openAction(familyId: string, route: { pathname: string }) {
    if (userId) setPersistedFamilyId(userId, familyId);
    router.push({ pathname: route.pathname as never, params: { family: familyId } });
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <View style={[styles.screen, sunsetBackground, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={S.action} />
      </View>
    );
  }

  if (noSession) return <Redirect href="/" />;
  if (cards.length === 0) return <Redirect href="/family-setup" />;

  const firstName = cards[0]?.membership.firstName ?? "";

  return (
    <View style={[styles.screen, sunsetBackground]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.greeting}>Bonjour {firstName}</Text>
          <Text style={styles.greetingSub}>Du nouveau dans tes familles.</Text>
        </View>
        <Pressable accessibilityLabel="Menu" onPress={() => setMenuOpen((v) => !v)} style={styles.menuButton}>
          <FlagMenuIcon />
        </Pressable>
      </View>

      <View style={styles.list}>
        {cards.map(({ membership, rows }) => (
          <FamilyCardView key={membership.familyId} membership={membership} rows={rows} onOpen={() => openFamily(membership.familyId)} onRow={(route) => openAction(membership.familyId, route)} />
        ))}

        <Pressable onPress={() => router.push("/family-setup")} style={styles.createButton}>
          <Text style={styles.createButtonText}>+ Créer une autre famille</Text>
        </Pressable>
      </View>

      {menuOpen && (
        <>
          <Pressable style={styles.overlay} onPress={() => setMenuOpen(false)} />
          <View style={styles.menuPanel}>
            <View style={styles.menuHeader}>
              <View style={styles.menuAvatar}>
                <Text style={styles.menuAvatarText}>{firstName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ minWidth: 0 }}>
                <Text style={styles.menuName} numberOfLines={1}>
                  {cards[0]?.membership.firstName}
                </Text>
                <Text style={styles.menuEmail} numberOfLines={1}>
                  {userEmail}
                </Text>
              </View>
            </View>
            <Pressable onPress={() => router.push("/family-setup")} style={styles.menuItem}>
              <Text style={styles.menuItemText}>+ Créer une autre famille</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setShowFeedback(true);
              }}
              style={styles.menuFeedbackItem}
            >
              <Icon name="chat" size={16} color={S.action} />
              <Text style={styles.menuFeedbackItemText}>Donner mon avis</Text>
            </Pressable>
            <View style={styles.menuItem}>
              <Text style={styles.menuItemSoonText}>
                Mon profil <Text style={styles.menuSoonTag}>(bientôt)</Text>
              </Text>
            </View>
            <View style={styles.menuItem}>
              <Text style={styles.menuItemSoonText}>
                Notifications <Text style={styles.menuSoonTag}>(bientôt)</Text>
              </Text>
            </View>
            <Pressable onPress={signOut} style={[styles.menuItem, { borderBottomWidth: 0 }]}>
              <Text style={styles.menuItemLastText}>Se déconnecter</Text>
            </Pressable>
          </View>
        </>
      )}
      <GiveFeedbackSheet visible={showFeedback} onClose={() => setShowFeedback(false)} screen="choix_famille" familyId={null} />
    </View>
  );
}

function FamilyCardView({
  membership,
  rows,
  onOpen,
  onRow,
}: {
  membership: MyFamilyMembership;
  rows: FamilyCardRow[];
  onOpen: () => void;
  onRow: (route: { pathname: string }) => void;
}) {
  const palette = EMBLEM_PALETTE[membership.emblemColor];
  return (
    <View style={[styles.card, { backgroundColor: palette.light, borderColor: palette.main, boxShadow: `0px 6px 0px ${palette.dark}55` }]}>
      <Pressable accessibilityLabel={`Ouvrir l'accueil de la ${membership.familyName}`} onPress={onOpen} style={styles.cardHeader}>
        <View style={styles.cardLogoWrap}>
          <LogoSymbol symbol={membership.emblemSymbol} color={membership.emblemColor} size={50} />
        </View>
        <Text style={styles.cardName} numberOfLines={1}>
          {membership.familyName}
        </Text>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={palette.dark} strokeWidth={2.8}>
          <Path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>

      {rows.length === 0 ? (
        <Text style={styles.nothingText}>Rien à faire pour l&apos;instant</Text>
      ) : (
        rows.map((row, i) => (
          <Pressable
            key={i}
            onPress={() => onRow(row.route)}
            style={[styles.row, row.kind === "action" ? styles.rowAction : row.kind === "wait" ? styles.rowWait : styles.rowAlert]}
          >
            {row.kind === "action" && <View style={styles.actionDot} />}
            {row.kind === "wait" && (
              <View style={styles.moonIconWrap}>
                <View style={styles.moonLight} />
                <View style={styles.moonShadow} />
              </View>
            )}
            {row.kind === "alert" && (
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={S.alertInk} strokeWidth={2.4} style={{ marginHorizontal: 3 }}>
                <Path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M12 9v4M12 17h.01" strokeLinecap="round" />
              </Svg>
            )}
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[styles.rowTitle, row.kind === "alert" && { fontSize: 15, color: S.alertInk }, (row.kind === "action" || row.kind === "wait") && { color: S.white }]}>
                {row.title}
              </Text>
              {row.sub.length > 0 && (
                <Text style={[styles.rowSub, row.kind === "action" ? { color: S.actionSoft } : row.kind === "wait" ? { color: S.waitingSoft } : { color: S.alertInk }]}>
                  {row.sub}
                </Text>
              )}
            </View>
            {row.kind !== "wait" && (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={row.kind === "alert" ? S.alertInk : S.white} strokeWidth={2.8}>
                <Path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            )}
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingTop: 48, paddingHorizontal: 16, paddingBottom: 4 },
  greeting: { fontFamily: FONTS.title, fontSize: 30, color: S.ink },
  greetingSub: { fontSize: 16, fontFamily: FONTS.bodyBold, color: S.inkOnGround },
  menuButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: S.white, alignItems: "center", justifyContent: "center", ...solidShadow("rgba(138,58,18,0.2)", 3) },

  list: { padding: 16, paddingTop: 10, gap: 14, maxWidth: 480, width: "100%", alignSelf: "center" },

  card: { borderRadius: 28, borderWidth: 3, padding: 14, paddingBottom: 16, gap: 10 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardLogoWrap: { padding: 3, borderRadius: 999, backgroundColor: S.white, boxShadow: "0px 3px 0px rgba(59,31,20,0.15)" },
  cardName: { flex: 1, fontFamily: FONTS.titleMedium, fontSize: 23, color: S.ink },
  nothingText: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft, paddingVertical: 4 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingVertical: 11, paddingLeft: 12, paddingRight: 14, borderRadius: 18 },
  rowAction: { backgroundColor: S.action, boxShadow: `0px 4px 0px ${S.actionShadow}` },
  rowWait: { backgroundColor: S.waiting, boxShadow: `0px 4px 0px ${S.waitingShadow}` },
  rowAlert: { backgroundColor: S.alertBg, paddingVertical: 9, boxShadow: `inset 0px 0px 0px 2px rgba(163,58,42,0.25)` },
  actionDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: S.sun, boxShadow: "0px 0px 0px 4px rgba(255,214,107,0.3)" },
  moonIconWrap: { width: 30, height: 30 },
  moonLight: { position: "absolute", left: 2, top: 3, width: 24, height: 24, borderRadius: 12, backgroundColor: S.sun },
  moonShadow: { position: "absolute", left: 9, top: -1, width: 24, height: 24, borderRadius: 12, backgroundColor: S.waiting },
  rowTitle: { fontSize: 17, fontFamily: FONTS.bodyHeavy, lineHeight: 20 },
  rowSub: { fontSize: 13, fontFamily: FONTS.bodyBold },

  createButton: { minHeight: 52, borderRadius: 26, borderWidth: 2, borderColor: S.action, borderStyle: "dashed", backgroundColor: "rgba(255,244,232,0.4)", alignItems: "center", justifyContent: "center" },
  createButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.action },

  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(59,31,20,0.25)" },
  menuPanel: { position: "absolute", top: 104, right: 14, width: 270, borderRadius: 26, backgroundColor: S.cream, overflow: "hidden", boxShadow: "0px 8px 0px rgba(138,58,18,0.25), 0px 18px 40px rgba(59,31,20,0.25)" },
  menuHeader: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, paddingBottom: 14, borderBottomWidth: 2, borderBottomColor: "#F0E0CC" },
  menuAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: S.white, backgroundColor: "#F7A06A", alignItems: "center", justifyContent: "center", boxShadow: "0px 3px 0px rgba(138,58,18,0.18)" },
  menuAvatarText: { fontFamily: FONTS.titleMedium, fontSize: 19, color: "#4A1E06" },
  menuName: { fontSize: 17, fontFamily: FONTS.bodyHeavy, color: S.ink },
  menuEmail: { fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  menuItem: { minHeight: 52, justifyContent: "center", paddingHorizontal: 18, borderBottomWidth: 2, borderBottomColor: "#F0E0CC" },
  menuItemText: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: S.ink },
  menuFeedbackItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 18,
    borderBottomWidth: 2,
    borderBottomColor: "#F0E0CC",
  },
  menuFeedbackItemText: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: S.action },
  menuItemSoonText: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: "#8A6A5A" },
  menuSoonTag: { fontSize: 12, fontFamily: FONTS.bodyBold, color: "#8A6A5A" },
  menuItemLastText: { fontSize: 16, fontFamily: FONTS.bodyHeavy, color: S.alertInk },
});
