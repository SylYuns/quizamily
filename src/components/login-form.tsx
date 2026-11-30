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

import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { supabase } from "@/lib/supabase";

type SendStatus = "idle" | "sending" | "sent" | "error";

const SAMPLE_ANSWERS = [
  { letter: "O", text: "Au bal du village", bg: "#F7A06A", fg: "#4A1E06" },
  { letter: "L", text: "À l'usine, à Lyon", bg: "#B9A3E3", fg: "#2E1A5C" },
] as const;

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
      <View style={styles.brandRow}>
        <View style={styles.questionBadge}>
          <Text style={styles.questionBadgeText}>?</Text>
        </View>
        <Text style={styles.brandText}>
          <Text style={{ color: S.action }}>Quiz</Text>amily
        </Text>
      </View>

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
      <View style={styles.questionCard}>
        <View pointerEvents="none" style={[styles.decorDisc, styles.sunOuter]} />
        <View pointerEvents="none" style={[styles.decorDisc, styles.sunInner]} />
        <Text style={styles.questionLabel}>Question de la semaine</Text>
        <Text style={styles.questionText}>Où Mamie Marie a-t-elle rencontré Papi Jean ?</Text>
        <View style={{ gap: 8, marginTop: 4 }}>
          {SAMPLE_ANSWERS.map((a) => (
            <View key={a.letter} style={styles.answerRow}>
              <View style={[styles.answerRond, { backgroundColor: a.bg }]}>
                <Text style={[styles.answerRondText, { color: a.fg }]}>{a.letter}</Text>
              </View>
              <View style={styles.answerBubble}>
                <Text style={styles.answerBubbleText}>{a.text}</Text>
              </View>
            </View>
          ))}
          <View style={styles.answerRow}>
            <View style={[styles.answerRond, { backgroundColor: S.sun }]}>
              <Text style={[styles.answerRondText, { color: "#5A3A00" }]}>?</Text>
            </View>
            <View style={styles.answerBubbleGhost}>
              <Text style={styles.answerBubbleGhostText}>Et toi, tu dirais quoi ?</Text>
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.explain}>
        Chaque semaine, une question sur quelqu&apos;un de la famille. Dimanche, on découvre la réponse… et
        l&apos;histoire qui va avec.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.inputLabel}>Ton adresse e-mail</Text>
        <TextInput
          value={email}
          onChangeText={onChangeEmail}
          placeholder="prenom@exemple.fr"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          style={styles.input}
        />
        <Pressable
          onPress={onSubmit}
          disabled={status === "sending" || email.trim().length === 0}
          style={[styles.primaryButton, (status === "sending" || email.trim().length === 0) && { opacity: 0.6 }]}
        >
          <Text style={styles.primaryButtonText}>{status === "sending" ? "Envoi…" : "Entrer dans le jeu"}</Text>
        </Pressable>
        <Text style={styles.formFootnote}>On t&apos;envoie un lien par e-mail, sans mot de passe.</Text>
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
        <View pointerEvents="none" style={[styles.decorDisc, styles.moonLight]} />
        <View pointerEvents="none" style={[styles.decorDisc, styles.moonShadow]} />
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
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 6 },
  questionBadge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 4,
    borderColor: S.cream,
    backgroundColor: S.sun,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-8deg" }],
    ...solidShadow("rgba(138,58,18,0.25)", 4),
  },
  questionBadgeText: { fontFamily: FONTS.title, fontSize: 36, color: "#8A3A12" },
  brandText: { fontFamily: FONTS.title, fontSize: 52, lineHeight: 54, letterSpacing: -0.5, color: S.ink },

  decorDisc: { position: "absolute" },
  sunOuter: { top: -46, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: S.sun, opacity: 0.22 },
  sunInner: { top: -12, right: -6, width: 82, height: 82, borderRadius: 41, backgroundColor: S.sun, opacity: 0.35 },
  moonLight: { top: 18, right: 30, width: 46, height: 46, borderRadius: 23, backgroundColor: S.sun, opacity: 0.9 },
  moonShadow: { top: 12, right: 18, width: 46, height: 46, borderRadius: 23, backgroundColor: S.waiting },

  questionCard: {
    padding: 20,
    paddingTop: 22,
    borderRadius: RADIUS.card,
    backgroundColor: S.action,
    overflow: "hidden",
    gap: 12,
    transform: [{ rotate: "-1.5deg" }],
    ...solidShadow(S.actionShadow),
  },
  questionLabel: {
    fontSize: 13,
    fontFamily: FONTS.bodyHeavy,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: S.actionSoft,
  },
  questionText: { fontFamily: FONTS.titleMedium, fontSize: 25, lineHeight: 28, color: S.white },
  answerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  answerRond: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: S.white,
    alignItems: "center",
    justifyContent: "center",
  },
  answerRondText: { fontFamily: FONTS.titleMedium, fontSize: 16 },
  answerBubble: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 16, borderBottomLeftRadius: 4, backgroundColor: S.cream },
  answerBubbleText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.ink },
  answerBubbleGhost: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    borderWidth: 2,
    borderColor: "rgba(255,227,207,0.6)",
    borderStyle: "dashed",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  answerBubbleGhostText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.actionSoft },

  explain: { paddingHorizontal: 6, fontSize: 17, lineHeight: 22, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  formCard: { gap: 12, padding: 20, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow() },
  inputLabel: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: "#EAD9BD",
    borderRadius: 16,
    backgroundColor: S.white,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    color: S.ink,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 5),
  },
  primaryButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 17 },
  formFootnote: { textAlign: "center", fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },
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
