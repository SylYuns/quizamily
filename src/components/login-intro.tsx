// Intro animée de l'écran de connexion (écran 1, docs/ecrans.md ; chronologie reprise de
// docs/maquettes/soleil/ConnexionIntro.gen.py). Composant isolé, comme demandé par la note
// « Pour le code » du maquettage : joue une fois à chaque arrivée sur l'écran de connexion, puis
// rend la place à <LoginForm/> (src/app/index.tsx), qui affiche exactement la même carte dans son
// état final — d'où le fait que cette intro réutilise les styles de login-visuals.tsx plutôt que
// de les dupliquer, pour ne jamais diverger visuellement du point d'arrivée.
//
// Double toucher ou réglage « Réduire les animations » (useReducedMotion) : on saute direct à la
// fin plutôt que d'essayer d'animer un raccourci — l'intro se démonte, LoginForm apparaît déjà
// dans son état final statique.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GestureDetector, useTapGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";

import { BrandRow, GHOST_QUESTION, QUESTION_TEXT, SAMPLE_ANSWERS, loginStyles } from "@/components/login-visuals";
import { S, sunsetBackground } from "@/constants/soleil";

// Chronologie en ms (ConnexionIntro.gen.py).
const T = {
  sunIn: 350,
  sunFull: 1050,
  nameIn: 1000,
  nameFull: 1500,
  move: 1850,
  moved: 2450,
  label: 2850,
  q: 3000,
};
const LETTER_MS = 26;
const LETTER_FADE_MS = 60;
const CONVO_LETTER_MS = 30;
const DOTS_MS = 800;
const ROW_GAP_MS = 300;
const BOUNCE_MS = 220;

function typingDuration(text: string): number {
  return text.length * LETTER_MS + LETTER_FADE_MS;
}

function convoTypingDuration(text: string): number {
  return text.length * CONVO_LETTER_MS + LETTER_FADE_MS;
}

export function LoginIntro({ onFinish }: { onFinish: () => void }) {
  const reducedMotion = useReducedMotion();
  const finishedRef = useRef(false);

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }

  const tapGesture = useTapGesture({ numberOfTaps: 2, onActivate: finish });

  // Rond O, rond L, puis le rond « ? » final (sans « … », tapé direct).
  const questionEnd = T.q + typingDuration(QUESTION_TEXT);
  const { rows, cursor: afterRows } = SAMPLE_ANSWERS.reduce<{
    rows: ((typeof SAMPLE_ANSWERS)[number] & { bounceStart: number; dotsStart: number; textStart: number })[];
    cursor: number;
  }>(
    (acc, a) => {
      const bounceStart = acc.cursor;
      const dotsStart = bounceStart + BOUNCE_MS;
      const textStart = dotsStart + DOTS_MS;
      const nextCursor = textStart + convoTypingDuration(a.text) + ROW_GAP_MS;
      return { rows: [...acc.rows, { ...a, bounceStart, dotsStart, textStart }], cursor: nextCursor };
    },
    { rows: [], cursor: questionEnd + ROW_GAP_MS },
  );
  const ghostBounceStart = afterRows;
  const ghostTextStart = ghostBounceStart + BOUNCE_MS;
  const cardEnd = ghostTextStart + convoTypingDuration(GHOST_QUESTION) + 100;
  // Fin de la séquence : explication (cardEnd+300) puis formulaire (cardEnd+600+350), voir
  // ExplainAndForm ; c'est ce qui rend la main à <LoginForm/>, interactif, à la même place.
  const sequenceEnd = cardEnd + 950;

  useEffect(() => {
    if (reducedMotion) {
      finish();
      return;
    }
    const timer = setTimeout(finish, sequenceEnd);
    return () => clearTimeout(timer);
  }, [reducedMotion, sequenceEnd]);

  if (reducedMotion) return null;

  return (
    <GestureDetector gesture={tapGesture}>
      <View style={[StyleSheet.absoluteFill, sunsetBackground]}>
        <Sun />
        {/* Même boîte que la ScrollView de src/app/index.tsx (largeur limitée à 480 px, puis
            marges à l'intérieur) : sinon la colonne est plus large pendant l'intro que sur
            l'écran final, et tout « rétrécit » visiblement au moment du relais vers LoginForm. */}
        <View style={styles.contentWrap}>
          <View style={styles.column}>
            <GrowingTitle />
            <AnimatedCard rows={rows} ghostBounceStart={ghostBounceStart} ghostTextStart={ghostTextStart} />
            <ExplainAndForm startAt={cardEnd} />
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

function Sun() {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.4);
  useEffect(() => {
    opacity.value = withSequence(
      withDelay(T.sunIn, withTiming(1, { duration: T.sunFull - T.sunIn })),
      withDelay(T.move - T.sunFull, withTiming(1, { duration: 0 })),
      withTiming(0, { duration: T.moved - T.move }),
    );
    scale.value = withDelay(T.sunIn, withTiming(1, { duration: T.sunFull - T.sunIn }));
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.sunWrap, style]}>
      <View style={[styles.sunHalo, { width: 200, height: 200, opacity: 0.25 }]} />
      <View style={[styles.sunHalo, { width: 120, height: 120, opacity: 0.6 }]} />
      <View style={[styles.sunHalo, { width: 70, height: 70, backgroundColor: S.sun }]} />
    </Animated.View>
  );
}

// « Quizamily » apparaît en très gros au centre, puis monte et rapetisse jusqu'à sa taille et sa
// position normales (celles de <BrandRow/>, qui reste ensuite affiché tel quel par LoginForm).
//
// L'agrandissement est un transform (scale), qui ne change pas la mise en page : sans précaution,
// un gros titre déborde largement d'un écran de téléphone étroit. On mesure donc la largeur réelle
// de BrandRow (onLayout, fiable même sous scale puisque RN ne recalcule pas la mise en page pour un
// transform) et on plafonne l'agrandissement à 88 % de la largeur de l'écran — adaptatif, quel que
// soit l'appareil, plutôt qu'un facteur fixe pensé pour un seul format.
function GrowingTitle() {
  const { width: screenWidth } = useWindowDimensions();
  const [naturalWidth, setNaturalWidth] = useState(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);
  const translateY = useSharedValue(120);
  useEffect(() => {
    if (naturalWidth === 0) return;
    const bigScale = Math.min(2.4, (screenWidth * 0.88) / naturalWidth);
    opacity.value = withDelay(T.nameIn, withTiming(1, { duration: T.nameFull - T.nameIn }));
    // withSequence (plutôt que deux affectations séparées de scale.value) : saute instantanément
    // à bigScale, tient cette valeur pendant l'attente, puis rapetisse — sans ça, la seconde
    // affectation peut ne pas repartir de bigScale comme prévu.
    scale.value = withSequence(withTiming(bigScale, { duration: 0 }), withDelay(T.move, withTiming(1, { duration: T.moved - T.move })));
    translateY.value = withDelay(T.move, withTiming(0, { duration: T.moved - T.move }));
  }, [naturalWidth, screenWidth]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));
  return (
    // alignItems:"center" (plutôt qu'un stretch par défaut) : le View de mesure se dimensionne
    // alors à son contenu réel (badge + texte), pas à toute la largeur de la colonne — sans ça,
    // onLayout mesurait la largeur étirée du conteneur et bigScale ne changeait jamais rien.
    <Animated.View style={[styles.growingTitleWrap, style]}>
      <View onLayout={(e) => setNaturalWidth(e.nativeEvent.layout.width)}>
        <BrandRow />
      </View>
    </Animated.View>
  );
}

function AnimatedCard({
  rows,
  ghostBounceStart,
  ghostTextStart,
}: {
  rows: { letter: string; text: string; bg: string; fg: string; bounceStart: number; dotsStart: number; textStart: number }[];
  ghostBounceStart: number;
  ghostTextStart: number;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(40);
  useEffect(() => {
    opacity.value = withDelay(T.moved, withTiming(1, { duration: T.label - T.moved }));
    translateY.value = withDelay(T.moved, withTiming(0, { duration: T.label - T.moved }));
  }, []);
  // Le style animé remplace entièrement le transform de base (les tableaux ne se fusionnent pas
  // en RN) : on reprend donc ici l'inclinaison de loginStyles.questionCard pour qu'elle reste
  // visible pendant l'animation, pas seulement une fois LoginForm affiché en statique.
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { rotate: "-1.5deg" }],
  }));

  return (
    <Animated.View style={[loginStyles.questionCard, style]}>
      <View pointerEvents="none" style={[loginStyles.decorDisc, loginStyles.sunOuter]} />
      <View pointerEvents="none" style={[loginStyles.decorDisc, loginStyles.sunInner]} />
      <FadeIn delay={T.label} duration={200}>
        <Text style={loginStyles.questionLabel}>Question de la semaine</Text>
      </FadeIn>
      <TypedText text={QUESTION_TEXT} startDelay={T.q} letterMs={LETTER_MS} fadeMs={LETTER_FADE_MS} style={loginStyles.questionText} />
      <View style={{ gap: 8, marginTop: 4 }}>
        {rows.map((row) => (
          <View key={row.letter} style={loginStyles.answerRow}>
            <Bounce delay={row.bounceStart}>
              <View style={[loginStyles.answerRond, { backgroundColor: row.bg }]}>
                <Text style={[loginStyles.answerRondText, { color: row.fg }]}>{row.letter}</Text>
              </View>
            </Bounce>
            <View style={styles.bubbleZone}>
              <TypingDots startAt={row.dotsStart} endAt={row.textStart} />
              <FadeIn delay={row.textStart} duration={150}>
                <View style={loginStyles.answerBubble}>
                  <TypedText text={row.text} startDelay={row.textStart} letterMs={CONVO_LETTER_MS} fadeMs={LETTER_FADE_MS} style={loginStyles.answerBubbleText} />
                </View>
              </FadeIn>
            </View>
          </View>
        ))}
        <View style={loginStyles.answerRow}>
          <Bounce delay={ghostBounceStart}>
            <View style={[loginStyles.answerRond, { backgroundColor: S.sun }]}>
              <Text style={[loginStyles.answerRondText, { color: "#5A3A00" }]}>?</Text>
            </View>
          </Bounce>
          <View style={loginStyles.answerBubbleGhost}>
            <TypedText text={GHOST_QUESTION} startDelay={ghostTextStart} letterMs={CONVO_LETTER_MS} fadeMs={LETTER_FADE_MS} style={loginStyles.answerBubbleGhostText} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

function ExplainAndForm({ startAt }: { startAt: number }) {
  const explainOpacity = useSharedValue(0);
  const explainY = useSharedValue(16);
  const formOpacity = useSharedValue(0);
  const formY = useSharedValue(30);
  useEffect(() => {
    explainOpacity.value = withDelay(startAt, withTiming(1, { duration: 300 }));
    explainY.value = withDelay(startAt, withTiming(0, { duration: 300 }));
    const formAt = startAt + 600;
    formOpacity.value = withDelay(formAt, withTiming(1, { duration: 350 }));
    formY.value = withDelay(formAt, withTiming(0, { duration: 350 }));
  }, []);
  const explainStyle = useAnimatedStyle(() => ({ opacity: explainOpacity.value, transform: [{ translateY: explainY.value }] }));
  const formStyle = useAnimatedStyle(() => ({ opacity: formOpacity.value, transform: [{ translateY: formY.value }] }));

  return (
    <>
      <Animated.Text style={[loginStyles.explain, explainStyle]}>
        Chaque semaine, une question sur quelqu&apos;un de la famille. Dimanche, on découvre la réponse… et
        l&apos;histoire qui va avec.
      </Animated.Text>
      {/* Visuel seulement (mêmes styles que le vrai formulaire) : LoginForm prend le relais,
          interactif, dès que l'intro se démonte (onFinish), exactement à la même place. */}
      <Animated.View style={[loginStyles.formCard, formStyle]} pointerEvents="none">
        <Text style={loginStyles.inputLabel}>Ton adresse e-mail</Text>
        <View style={loginStyles.input} />
        <View style={loginStyles.primaryButton}>
          <Text style={loginStyles.primaryButtonText}>Entrer dans le jeu</Text>
        </View>
        <Text style={loginStyles.formFootnote}>On t&apos;envoie un lien par e-mail, sans mot de passe.</Text>
      </Animated.View>
    </>
  );
}

function Bounce({ delay, children }: { delay: number; children: React.ReactNode }) {
  const scale = useSharedValue(0);
  useEffect(() => {
    scale.value = withDelay(delay, withSequence(withTiming(1.15, { duration: BOUNCE_MS * 0.6 }), withTiming(1, { duration: BOUNCE_MS * 0.4 })));
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function FadeIn({ delay, duration, children }: { delay: number; duration: number; children: React.ReactNode }) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration }));
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

// Bulle « … » qui indique que quelqu'un écrit, entre le rebond du rond et le texte tapé.
function TypingDots({ startAt, endAt }: { startAt: number; endAt: number }) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withSequence(withDelay(startAt, withTiming(1, { duration: 120 })), withDelay(Math.max(endAt - startAt - 120, 0), withTiming(0, { duration: 120 })));
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[loginStyles.answerBubble, styles.dotsBubble, style]} pointerEvents="none">
      <Text style={styles.dotsText}>…</Text>
    </Animated.View>
  );
}

// Un élément par lettre (React Native ne permet pas d'animer les lettres d'un même Text) ; les
// lettres d'un même mot restent groupées (insécable) dans une rangée qui, elle, peut passer à la
// ligne au niveau du conteneur `flexWrap`.
function TypedText({ text, startDelay, letterMs, fadeMs, style }: { text: string; startDelay: number; letterMs: number; fadeMs: number; style: object }) {
  const words = text.split(" ").reduce<{ word: string; start: number }[]>((acc, word) => {
    const start = acc.length > 0 ? acc[acc.length - 1].start + acc[acc.length - 1].word.length + 1 : 0;
    return [...acc, { word, start }];
  }, []);
  return (
    <View style={styles.typedWrap}>
      {words.map(({ word, start }, wi) => (
        <View key={wi} style={styles.typedWord}>
          {word.split("").map((char, li) => (
            <AnimatedLetter key={li} char={char} delay={startDelay + (start + li) * letterMs} fadeMs={fadeMs} style={style} />
          ))}
          {wi < words.length - 1 && <Text style={style}> </Text>}
        </View>
      ))}
    </View>
  );
}

function AnimatedLetter({ char, delay, fadeMs, style }: { char: string; delay: number; fadeMs: number; style: object }) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: fadeMs }));
  }, []);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.Text style={[style, animatedStyle]}>{char}</Animated.Text>;
}

const styles = StyleSheet.create({
  // Reprend exactement la boîte de la ScrollView de src/app/index.tsx (contentContainerStyle) :
  // la largeur est d'abord limitée à 480 px, puis les marges intérieures sont posées dedans.
  contentWrap: { paddingHorizontal: 20, paddingTop: 70, paddingBottom: 30, width: "100%", maxWidth: 480, alignSelf: "center" },
  column: { gap: 22, width: "100%" },
  growingTitleWrap: { alignItems: "center" },
  sunWrap: { position: "absolute", top: "28%", alignItems: "center", justifyContent: "center" },
  sunHalo: { position: "absolute", borderRadius: 999, backgroundColor: S.sun },
  typedWrap: { flexDirection: "row", flexWrap: "wrap" },
  typedWord: { flexDirection: "row" },
  // La bulle « … » doit occuper exactement la même place que la vraie bulle de réponse (son
  // frère dans bubbleZone, en flux normal, qui fixe la taille du conteneur) : sans ça, une
  // position absolute sans décalage se cale par défaut en haut à gauche de la rangée et recouvre
  // le rond de l'avatar au lieu d'apparaître à côté.
  bubbleZone: { position: "relative" },
  dotsBubble: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  dotsText: { color: S.inkSoft, fontSize: 18, letterSpacing: 2 },
});
