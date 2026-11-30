// Connexion (écran 1, docs/ecrans.md). Charte « Coucher de soleil », piste B (voir login-form.tsx).
import type { Session } from "@supabase/supabase-js";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";

import { LoginForm } from "@/components/login-form";
import { S, sunsetBackground } from "@/constants/soleil";
import { supabase } from "@/lib/supabase";

export default function ConnexionScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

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

  if (checkingSession) {
    return (
      <View style={[{ flex: 1, alignItems: "center", justifyContent: "center" }, sunsetBackground]}>
        <ActivityIndicator color={S.action} />
      </View>
    );
  }

  if (session) {
    return <Redirect href="/home" />;
  }

  return (
    <View style={[{ flex: 1 }, sunsetBackground]}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 70, paddingBottom: 30, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        <LoginForm />
      </ScrollView>
    </View>
  );
}
