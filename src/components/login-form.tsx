// Connexion (écran 1, docs/ecrans.md), piste B « Une question pour commencer » retenue le
// 2026-11-24 (docs/maquettes/soleil/ConnexionB.dc.html) : le nom de l'appli, une fausse carte
// « Question de la semaine » qui montre tout de suite le principe du jeu, une phrase
// d'explication, puis le formulaire d'email ; une fois le lien envoyé, la carte devient prune.
//
// L'intro animée (ConnexionIntro.dc.html, Reanimated) n'est pas encore codée : report volontaire,
// l'écran arrive directement dans son état final (voir docs/roadmap.md, étape 6 sexies).
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { BrandRow, GHOST_QUESTION, QUESTION_TEXT, SAMPLE_ANSWERS, loginStyles } from "@/components/login-visuals";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { supabase } from "@/lib/supabase";

type SendStatus = "idle" | "sending" | "sent" | "error";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SendStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function sendMagicLink() {
    setStatus("sending");
    setErrorMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: redirectTo ?? (typeof window !== "undefined" ? window.location.origin : undefined),
      },
    });
    if (error) {
      setStatus("error");
      setErrorMessage(error.message);
    } else {
      setStatus("sent");
    }
  }

  return (
    <View style={{ gap: 22, width: "100%" }}>
      <BrandRow />

      {status === "sent" ? (
        <SentCard email={email.trim()} onResend={sendMagicLink} onChangeEmail={() => setStatus("idle")} />
      ) : (
        <FormCard
          email={email}
          onChangeEmail={setEmail}
          status={status}
          errorMessage={errorMessage}
          onSubmit={sendMagicLink}
        />
      )}
    </View>
  );
}

function FormCard({
  email,
  onChangeEmail,
  status,
  errorMessage,
  onSubmit,
}: {
  email: string;
  onChangeEmail: (v: string) => void;
  status: SendStatus;
  errorMessage: string;
  onSubmit: () => void;
}) {
  return (
    <>
      <View style={loginStyles.questionCard}>
        <View pointerEvents="none" style={[loginStyles.decorDisc, loginStyles.sunOuter]} />
        <View pointerEvents="none" style={[loginStyles.decorDisc, loginStyles.sunInner]} />
        <Text style={loginStyles.questionLabel}>Question de la semaine</Text>
        <Text style={loginStyles.questionText}>{QUESTION_TEXT}</Text>
        <View style={{ gap: 8, marginTop: 4 }}>
          {SAMPLE_ANSWERS.map((a) => (
            <View key={a.letter} style={loginStyles.answerRow}>
              <View style={[loginStyles.answerRond, { backgroundColor: a.bg }]}>
                <Text style={[loginStyles.answerRondText, { color: a.fg }]}>{a.letter}</Text>
              </View>
              <View style={loginStyles.answerBubble}>
                <Text style={loginStyles.answerBubbleText}>{a.text}</Text>
              </View>
            </View>
          ))}
          <View style={loginStyles.answerRow}>
            <View style={[loginStyles.answerRond, { backgroundColor: S.sun }]}>
              <Text style={[loginStyles.answerRondText, { color: "#5A3A00" }]}>?</Text>
            </View>
            <View style={loginStyles.answerBubbleGhost}>
              <Text style={loginStyles.answerBubbleGhostText}>{GHOST_QUESTION}</Text>
            </View>
          </View>
        </View>
      </View>

      <Text style={loginStyles.explain}>
        Chaque semaine, une question sur quelqu&apos;un de la famille. Dimanche, on découvre la réponse… et
        l&apos;histoire qui va avec.
      </Text>

      <View style={loginStyles.formCard}>
        <Text style={loginStyles.inputLabel}>Ton adresse e-mail</Text>
        <TextInput
          value={email}
          onChangeText={onChangeEmail}
          placeholder="prenom@exemple.fr"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          style={loginStyles.input}
        />
        <Pressable
          onPress={onSubmit}
          disabled={status === "sending" || email.trim().length === 0}
          style={[loginStyles.primaryButton, (status === "sending" || email.trim().length === 0) && { opacity: 0.6 }]}
        >
          <Text style={loginStyles.primaryButtonText}>{status === "sending" ? "Envoi…" : "Entrer dans le jeu"}</Text>
        </Pressable>
        <Text style={loginStyles.formFootnote}>On t&apos;envoie un lien par e-mail, sans mot de passe.</Text>
        {status === "error" && <Text style={styles.errorText}>{errorMessage}</Text>}
      </View>
    </>
  );
}

function SentCard({
  email,
  onResend,
  onChangeEmail,
}: {
  email: string;
  onResend: () => void;
  onChangeEmail: () => void;
}) {
  return (
    <>
      <View style={styles.sentCard}>
        <View pointerEvents="none" style={styles.moonLight} />
        <View pointerEvents="none" style={styles.moonShadow} />
        <Text style={styles.sentLabel}>Presque !</Text>
        <Text style={styles.sentTitle}>Regarde tes e-mails</Text>
        <Text style={styles.sentBody}>
          Un lien vient de partir vers <Text style={{ color: S.white }}>{email}</Text>. Touche-le depuis ce
          téléphone pour entrer.
        </Text>
      </View>
      <View style={styles.infoBox}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={S.waiting} strokeWidth={2.2}>
          <Path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" strokeLinecap="round" />
          <Path d="M12 8v5M12 16h.01" strokeLinecap="round" />
        </Svg>
        <Text style={styles.infoText}>Rien reçu au bout d&apos;une minute ? Regarde dans les courriers indésirables.</Text>
      </View>
      <View style={{ gap: 10 }}>
        <Pressable onPress={onResend} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Renvoyer le lien</Text>
        </Pressable>
        <Pressable onPress={onChangeEmail}>
          <Text style={styles.linkText}>Changer d&apos;adresse</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  moonLight: { position: "absolute", top: 18, right: 30, width: 46, height: 46, borderRadius: 23, backgroundColor: S.sun, opacity: 0.9 },
  moonShadow: { position: "absolute", top: 12, right: 18, width: 46, height: 46, borderRadius: 23, backgroundColor: S.waiting },

  errorText: { textAlign: "center", fontSize: 14, fontFamily: FONTS.bodyBold, color: S.alertInk },

  sentCard: {
    padding: 24,
    borderRadius: RADIUS.card,
    backgroundColor: S.waiting,
    overflow: "hidden",
    gap: 10,
    ...solidShadow(S.waitingShadow),
  },
  sentLabel: { fontSize: 13, fontFamily: FONTS.bodyHeavy, letterSpacing: 1.3, textTransform: "uppercase", color: S.waitingSoft },
  sentTitle: { fontFamily: FONTS.titleMedium, fontSize: 30, lineHeight: 32, color: S.white, paddingRight: 64 },
  sentBody: { fontSize: 16, lineHeight: 22, fontFamily: FONTS.body, color: S.waitingSoft },

  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: "rgba(255,244,232,0.55)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.7)",
  },
  infoText: { flex: 1, fontSize: 15, lineHeight: 20, fontFamily: FONTS.bodyBold, color: S.ink },

  secondaryButton: {
    minHeight: 52,
    borderWidth: 2,
    borderColor: S.action,
    borderRadius: 26,
    backgroundColor: S.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: { color: S.action, fontFamily: FONTS.bodyHeavy, fontSize: 16 },
  linkText: {
    textAlign: "center",
    minHeight: 44,
    lineHeight: 44,
    fontFamily: FONTS.bodyHeavy,
    fontSize: 15,
    color: S.ink,
    textDecorationLine: "underline",
  },
});
