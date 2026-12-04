// Connexion (écran 1, docs/ecrans.md). Charte « Coucher de soleil », piste B (voir login-form.tsx).
import type { Session } from "@supabase/supabase-js";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";

import { LoginForm } from "@/components/login-form";
import { LoginIntro } from "@/components/login-intro";
import { S, sunsetBackground } from "@/constants/soleil";
import { computeFamilyCard } from "@/lib/family-dashboard";
import { getPersistedFamilyId, listMyFamilies } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";

export default function ConnexionScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [destination, setDestination] = useState<"/home" | "/family-choice" | null>(null);
  // Jouée à chaque arrivée sur l'écran de connexion (docs/ecrans.md, écran 1) ; ce state n'est
  // réinitialisé que si l'écran est remonté, donc elle ne rejoue pas à chaque re-render.
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;

    async function resolveDestination() {
      const userId = session!.user.id;
      const families = await listMyFamilies(userId);
      if (cancelled) return;
      if (families.length <= 1) {
        setDestination("/home");
        return;
      }

      const withAction = await Promise.all(
        families.map(async (f) => ({
          familyId: f.familyId,
          hasAction: (await computeFamilyCard(f.familyId, f.personId)).hasAction,
        })),
      );
      if (cancelled) return;
      const pending = withAction.filter((f) => f.hasAction);
      const lastFamilyId = await getPersistedFamilyId(userId);
      // Écran de choix (écran 3) si plusieurs familles ont une action en attente, ou si une
      // famille AUTRE que la dernière consultée en a une (docs/ecrans.md, règle du 2026-11-24).
      const showChoice = pending.length >= 2 || (pending.length === 1 && pending[0].familyId !== lastFamilyId);
      setDestination(showChoice ? "/family-choice" : "/home");
    }

    resolveDestination();
    return () => {
      cancelled = true;
    };
  }, [session]);

  if (checkingSession || (session && !destination)) {
    return (
      <View style={[{ flex: 1, alignItems: "center", justifyContent: "center" }, sunsetBackground]}>
        <ActivityIndicator color={S.action} />
      </View>
    );
  }

  if (session && destination) {
    return <Redirect href={destination} />;
  }

  if (!introDone) {
    return <LoginIntro onFinish={() => setIntroDone(true)} />;
  }

  return (
    <View style={[{ flex: 1 }, sunsetBackground]}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 70, paddingBottom: 30, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        <LoginForm />
      </ScrollView>
    </View>
  );
}
