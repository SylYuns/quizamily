// Arriver « en cours de route » (écran, docs/ecrans.md), étape 6 nonies : à la première arrivée
// dans la famille, juste après l'avoir rejointe, le choix entre rattraper les questions passées
// ou voir directement les réponses. Maquette : RattrapageBienvenue.dc.html.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { FONTS, RADIUS, S, solidShadow, sunsetBackground } from "@/constants/soleil";
import { resolveGenderedTokens, type Gender } from "@/lib/gender";
import { listMyFamilies } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";

export default function RattrapageBienvenueScreen() {
  const params = useLocalSearchParams<{ family: string; firstName?: string; gender?: string; inviter?: string }>();
  const familyId = params.family;
  const firstName = typeof params.firstName === "string" ? params.firstName : "";
  const gender = (params.gender as Gender) ?? null;
  const inviter = typeof params.inviter === "string" && params.inviter.length > 0 ? params.inviter : null;

  const [familyName, setFamilyName] = useState("");
  const [total, setTotal] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return;
      const families = await listMyFamilies(uid);
      const current = families.find((f) => f.familyId === familyId);
      if (cancelled) return;
      if (current) setFamilyName(current.familyName);

      const { data: summary } = await supabase.rpc("get_catchup_summary", { p_family_id: familyId });
      if (cancelled) return;
      setTotal((summary as { total?: number } | null)?.total ?? 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [familyId]);

  async function choose(mode: "rattrapage" | "tout_voir") {
    setSubmitting(true);
    await supabase.rpc("set_catchup_mode", { p_family_id: familyId, p_mode: mode });
    router.replace({ pathname: "/home", params: { family: familyId } });
  }

  const welcomeSub = inviter
    ? resolveGenderedTokens(`Tu as rejoint la famille, {invité|invitée} par ${inviter}.`, gender)
    : resolveGenderedTokens("Tu as rejoint la famille.", gender);

  return (
    <View style={[styles.screen, sunsetBackground]}>
      <View style={styles.main}>
        <Text style={styles.familyName}>{familyName}</Text>

        <View style={{ gap: 4 }}>
          <Text style={styles.title}>Bienvenue{firstName ? `, ${firstName}` : ""} !</Text>
          <Text style={styles.sub}>{welcomeSub}</Text>
        </View>

        <View style={styles.statCard}>
          <View pointerEvents="none" style={[styles.decorDisc, styles.moonLight]} />
          <View pointerEvents="none" style={[styles.decorDisc, styles.moonShadow]} />
          <Text style={styles.statKicker}>Avant ton arrivée</Text>
          <View style={styles.statRow}>
            <Text style={styles.statNumber}>{total ?? "…"}</Text>
            <Text style={styles.statText}>questions ont déjà été posées dans la famille</Text>
          </View>
          <Text style={styles.statSub}>Tu veux tenter ta chance, ou découvrir tout de suite leurs souvenirs ?</Text>
        </View>

        <Pressable onPress={() => choose("rattrapage")} disabled={submitting} style={[styles.optionButtonAction, submitting && { opacity: 0.6 }]}>
          <View style={styles.optionIconAction}>
            <Text style={styles.optionIconActionText}>?</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.optionTitleAction}>Les rattraper</Text>
            <Text style={styles.optionSubAction}>Réponds à ton rythme, pour le plaisir.</Text>
          </View>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.white} strokeWidth={2.8}>
            <Path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>

        <Pressable onPress={() => choose("tout_voir")} disabled={submitting} style={[styles.optionButtonNeutral, submitting && { opacity: 0.6 }]}>
          <View style={styles.optionIconNeutral}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.2}>
              <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <Path d="M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
            </Svg>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.optionTitleNeutral}>Voir directement les réponses</Text>
            <Text style={styles.optionSubNeutral}>Tous les souvenirs déjà révélés s&apos;affichent.</Text>
          </View>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.action} strokeWidth={2.8}>
            <Path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>

        <View style={styles.footnoteBox}>
          <Text style={styles.footnoteText}>✦ La question de cette semaine t&apos;attend déjà.</Text>
          <Text style={styles.footnoteText}>✦ Tu pourras tout dévoiler à tout moment si tu en as assez de rattraper.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { flex: 1, padding: 18, paddingTop: 16, gap: 16, maxWidth: 480, width: "100%", alignSelf: "center" },
  familyName: { fontFamily: FONTS.titleMedium, fontSize: 28, color: S.ink, paddingHorizontal: 4 },
  title: { fontFamily: FONTS.titleMedium, fontSize: 30, lineHeight: 33, color: S.ink },
  sub: { fontSize: 16, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  statCard: { position: "relative", gap: 10, padding: 22, borderRadius: RADIUS.card, backgroundColor: S.waiting, overflow: "hidden", ...solidShadow(S.waitingShadow) },
  decorDisc: { position: "absolute" },
  moonLight: { top: 16, right: 26, width: 44, height: 44, borderRadius: 22, backgroundColor: S.sun, opacity: 0.9 },
  moonShadow: { top: 10, right: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: S.waiting },
  statKicker: { fontSize: 13, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.waitingSoft },
  statRow: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  statNumber: { fontFamily: FONTS.title, fontSize: 56, color: S.sun },
  statText: { flex: 1, fontFamily: FONTS.titleMedium, fontSize: 21, lineHeight: 24, color: S.white },
  statSub: { fontSize: 15, lineHeight: 20, color: S.waitingSoft, fontFamily: FONTS.body },

  optionButtonAction: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 26, backgroundColor: S.action, ...solidShadow(S.actionShadow, 6) },
  optionIconAction: { width: 46, height: 46, borderRadius: 23, backgroundColor: S.sun, alignItems: "center", justifyContent: "center" },
  optionIconActionText: { fontFamily: FONTS.title, fontSize: 26, color: S.action },
  optionTitleAction: { fontSize: 18, fontFamily: FONTS.bodyHeavy, color: S.white },
  optionSubAction: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.actionSoft },

  optionButtonNeutral: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 26, borderWidth: 2, borderColor: S.white, backgroundColor: S.cream, ...solidShadow(undefined, 5) },
  optionIconNeutral: { width: 46, height: 46, borderRadius: 23, backgroundColor: S.knowledge, alignItems: "center", justifyContent: "center" },
  optionTitleNeutral: { fontSize: 18, fontFamily: FONTS.bodyHeavy, color: S.ink },
  optionSubNeutral: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  footnoteBox: { marginTop: "auto", gap: 8, padding: 14, borderRadius: 22, backgroundColor: "rgba(255,244,232,0.55)", borderWidth: 2, borderColor: "rgba(255,255,255,0.75)" },
  footnoteText: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.ink },
});
