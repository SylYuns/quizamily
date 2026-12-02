// Rejoindre une famille (écran 2, docs/ecrans.md), piste A « Carton d'invitation » retenue le
// 2026-11-24 (docs/maquettes/soleil/RejoindreA.dc.html) : l'emblème en grand sur un carton
// crème, puis « Es-tu l'une de ces personnes ? » (tuiles + bouton qui monte du bas une fois
// choisi), puis « Présente-toi » si on n'y est pas.
import type { Session } from "@supabase/supabase-js";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { EmblemButton } from "@/components/emblem-button";
import { Icon } from "@/components/icons";
import { LoginForm } from "@/components/login-form";
import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, type EmblemColor, type EmblemSymbol, solidShadow, sunsetBackground } from "@/constants/soleil";
import { logEvent } from "@/lib/app-events";
import { setPersistedFamilyId } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";

// Arriver « en cours de route » (étape 6 nonies, docs/ecrans.md) : à la première arrivée dans la
// famille, juste après l'avoir rejointe, on propose de rattraper les questions passées s'il y en
// a — sinon, accueil directement comme avant.
async function goToJoinedFamily(personId: string, inviterFirstName: string | null) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  const { data: person } = await supabase.from("persons").select("family_id, first_name, gender").eq("id", personId).maybeSingle();
  if (!person) {
    router.replace("/home");
    return;
  }
  if (userId) await setPersistedFamilyId(userId, person.family_id);

  const { data: summary } = await supabase.rpc("get_catchup_summary", { p_family_id: person.family_id });
  const hasChoice = (summary as { hasChoice?: boolean } | null)?.hasChoice ?? false;
  if (hasChoice) {
    router.replace({
      pathname: "/rattrapage-bienvenue",
      params: { family: person.family_id, firstName: person.first_name, gender: person.gender ?? "", inviter: inviterFirstName ?? "" },
    });
  } else {
    router.replace({ pathname: "/home", params: { family: person.family_id } });
  }
}

type Gender = "homme" | "femme" | null;

type UnclaimedPerson = {
  id: string;
  display_name: string;
  is_central: boolean;
  parent_names: string[];
};

type InvitePreview = {
  familyName: string;
  emblemSymbol: EmblemSymbol;
  emblemColor: EmblemColor;
  emblemLetters: string;
  creatorFirstName: string | null;
  memberInitials: string[];
  memberCount: number;
  factsCount: number;
};

export default function JoinFamilyScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();

  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [unclaimed, setUnclaimed] = useState<UnclaimedPerson[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const [mode, setMode] = useState<"choose" | "create">("choose");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState<Gender>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    logEvent("rejoindre_carton_ouvert");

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
    if (!session || !token) return;
    let cancelled = false;
    logEvent("rejoindre_connecte");

    async function loadPreview() {
      setLoadingPreview(true);
      const [previewResult, personsResult] = await Promise.all([
        supabase.rpc("get_invite_preview", { p_token: token }).maybeSingle(),
        supabase.rpc("get_invite_unclaimed_persons", { p_token: token }),
      ]);
      if (cancelled) return;
      if (previewResult.error || !previewResult.data) {
        setPreviewError("Ce lien d'invitation est invalide ou a expiré.");
      } else {
        const row = previewResult.data as {
          family_name: string;
          emblem_symbol: EmblemSymbol;
          emblem_color: EmblemColor;
          emblem_letters: string;
          creator_first_name: string | null;
          member_initials: string[];
          member_count: number;
          facts_count: number;
        };
        setPreview({
          familyName: row.family_name,
          emblemSymbol: row.emblem_symbol,
          emblemColor: row.emblem_color,
          emblemLetters: row.emblem_letters,
          creatorFirstName: row.creator_first_name,
          memberInitials: row.member_initials ?? [],
          memberCount: row.member_count,
          factsCount: row.facts_count,
        });
        const persons = (personsResult.data as UnclaimedPerson[] | null) ?? [];
        setUnclaimed(persons);
        setMode(persons.length > 0 ? "choose" : "create");
      }
      setLoadingPreview(false);
    }

    loadPreview();
    return () => {
      cancelled = true;
    };
  }, [session, token]);

  async function claim(personId: string) {
    setClaiming(true);
    setError("");
    const { error: rpcError } = await supabase.rpc("claim_person_with_invite", {
      p_token: token,
      p_person_id: personId,
    });
    if (rpcError) {
      setError(rpcError.message);
      setClaiming(false);
      return;
    }
    logEvent("rejoindre_fin", { props: { choix: "profil_existant" } });
    await goToJoinedFamily(personId, preview?.creatorFirstName ?? null);
  }

  async function join() {
    setJoining(true);
    setError("");
    const { data: newPersonId, error: rpcError } = await supabase.rpc("join_family_with_invite", {
      p_token: token,
      p_first_name: firstName.trim(),
      p_last_name: lastName.trim(),
      p_gender: gender,
    });
    if (rpcError) {
      setError(rpcError.message);
      setJoining(false);
      return;
    }
    logEvent("rejoindre_fin", { props: { choix: "nouveau" } });
    await goToJoinedFamily(newPersonId as string, preview?.creatorFirstName ?? null);
  }

  if (checkingSession || (session && loadingPreview)) {
    return (
      <View style={[styles.screen, sunsetBackground, styles.centered]}>
        <ActivityIndicator color={S.action} />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={[styles.screen, sunsetBackground]}>
        <View style={styles.formPad}>
          <LoginForm redirectTo={typeof window !== "undefined" ? window.location.href : undefined} />
        </View>
      </View>
    );
  }

  if (!preview) {
    return (
      <View style={[styles.screen, sunsetBackground, styles.centered, { gap: 10, padding: 24 }]}>
        <Text style={styles.invalidTitle}>Lien invalide</Text>
        <Text style={styles.invalidBody}>{previewError}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, sunsetBackground]}>
      {mode === "choose" ? (
        <ChoiceStep
          preview={preview}
          unclaimed={unclaimed}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onConfirm={() => selectedId && claim(selectedId)}
          claiming={claiming}
          error={error}
          onPresentSelf={() => setMode("create")}
        />
      ) : (
        <PresentSelfStep
          firstName={firstName}
          lastName={lastName}
          gender={gender}
          onFirstName={setFirstName}
          onLastName={setLastName}
          onGender={setGender}
          onSubmit={join}
          joining={joining}
          error={error}
          canGoBack={unclaimed.length > 0}
          onBack={() => setMode("choose")}
        />
      )}
    </View>
  );
}

function InviteCard({ preview }: { preview: InvitePreview }) {
  const others = preview.memberCount - preview.memberInitials.length;
  return (
    <View style={styles.inviteCardWrap}>
      <View style={styles.inviteCard}>
        <Text style={styles.inviteEyebrow}>Tu es invité·e dans la</Text>
        <Text style={styles.inviteFamilyName}>{preview.familyName}</Text>
        {preview.creatorFirstName && <Text style={styles.inviteBy}>par {preview.creatorFirstName}</Text>}
        <View style={styles.facesRow}>
          {preview.memberInitials.map((letter, i) => (
            <PersonAvatar
              key={i}
              personId={letter + i}
              firstName={letter}
              size={44}
              isCentral={false}
              style={i > 0 ? { marginLeft: -10 } : undefined}
            />
          ))}
          {others > 0 && (
            <View style={[styles.overflowRond, preview.memberInitials.length > 0 && { marginLeft: -10 }]}>
              <Text style={styles.overflowRondText}>+{others}</Text>
            </View>
          )}
        </View>
        <Text style={styles.inviteSub}>
          {preview.memberInitials.length > 0 ? `déjà ${preview.factsCount} souvenir${preview.factsCount === 1 ? "" : "s"}` : `déjà ${preview.factsCount} souvenir${preview.factsCount === 1 ? "" : "s"}`}
        </Text>
      </View>
      <View style={styles.inviteEmblemWrap}>
        <EmblemButton symbol={preview.emblemSymbol} color={preview.emblemColor} letters={preview.emblemLetters} size={104} />
      </View>
    </View>
  );
}

function ChoiceStep({
  preview,
  unclaimed,
  selectedId,
  onSelect,
  onConfirm,
  claiming,
  error,
  onPresentSelf,
}: {
  preview: InvitePreview;
  unclaimed: UnclaimedPerson[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  claiming: boolean;
  error: string;
  onPresentSelf: () => void;
}) {
  const selected = unclaimed.find((p) => p.id === selectedId);
  return (
    <>
      <View style={{ flex: 1 }}>
        <View style={{ paddingTop: 74, paddingHorizontal: 18 }}>
          <InviteCard preview={preview} />
        </View>
        <View style={{ padding: 18, paddingTop: 22, gap: 10 }}>
          <Text style={styles.h1}>Es-tu l&apos;une de ces personnes ?</Text>
          <Text style={styles.h1Sub}>
            {preview.creatorFirstName ?? "Le créateur"} les a déjà ajoutées. Choisis-toi pour retrouver ta place dans
            l&apos;arbre.
          </Text>
          <View style={{ gap: 10 }}>
            {unclaimed.map((person) => {
              const on = person.id === selectedId;
              return (
                <Pressable key={person.id} onPress={() => onSelect(person.id)} style={[styles.tile, on && styles.tileOn]}>
                  <PersonAvatar personId={person.id} firstName={person.display_name} size={50} isCentral={person.is_central} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.tileName}>{person.display_name}</Text>
                    <Text style={styles.tileDetail}>
                      {person.is_central
                        ? "Personne centrale"
                        : person.parent_names.length > 0
                          ? `Enfant de ${person.parent_names.join(" et ")}`
                          : ""}
                    </Text>
                  </View>
                  {on ? (
                    <View style={styles.checkOn}>
                      <Text style={styles.checkOnText}>✓</Text>
                    </View>
                  ) : (
                    <View style={styles.checkOff} />
                  )}
                </Pressable>
              );
            })}
            <Pressable onPress={onPresentSelf} style={styles.tile}>
              <View style={styles.dashedRond}>
                <Text style={styles.dashedRondText}>+</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.tileName}>Je ne suis pas dans cette liste</Text>
                <Text style={styles.tileDetail}>Je me présente</Text>
              </View>
              <Icon name="chevron-right" size={20} color={S.action} />
            </Pressable>
          </View>
          {error.length > 0 && <Text style={styles.errorText}>{error}</Text>}
        </View>
      </View>

      {selected && (
        <View style={styles.stickyPanel}>
          <Pressable onPress={onConfirm} disabled={claiming} style={[styles.stickyButton, claiming && { opacity: 0.6 }]}>
            <PersonAvatar personId={selected.id} firstName={selected.display_name} size={48} isCentral={selected.is_central} />
            <Text style={styles.stickyButtonText}>
              {claiming ? "Connexion…" : `C'est moi, ${selected.display_name.split(" ")[0]}`}
            </Text>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.8}>
              <Path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
          <Text style={styles.stickyFootnote}>Tu reprendras sa place dans l&apos;arbre et ses souvenirs.</Text>
        </View>
      )}
    </>
  );
}

function PresentSelfStep({
  firstName,
  lastName,
  gender,
  onFirstName,
  onLastName,
  onGender,
  onSubmit,
  joining,
  error,
  canGoBack,
  onBack,
}: {
  firstName: string;
  lastName: string;
  gender: Gender;
  onFirstName: (v: string) => void;
  onLastName: (v: string) => void;
  onGender: (g: Gender) => void;
  onSubmit: () => void;
  joining: boolean;
  error: string;
  canGoBack: boolean;
  onBack: () => void;
}) {
  const canSubmit = firstName.trim().length > 0 && lastName.trim().length > 0 && !joining;
  return (
    <View style={{ flex: 1, padding: 18, paddingTop: 74, gap: 14 }}>
      <Text style={styles.h1}>Présente-toi</Text>
      <Text style={styles.h1Sub}>Ton lien avec chacun se placera ensuite dans l&apos;arbre.</Text>
      <View style={styles.formCard}>
        <LabeledInput label="Prénom" value={firstName} onChangeText={onFirstName} />
        <LabeledInput label="Nom" value={lastName} onChangeText={onLastName} placeholder="Nom de famille" />
        <View style={{ gap: 8 }}>
          <Text style={styles.inputLabel}>Tu es</Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {(["femme", "homme"] as const).map((g) => (
              <Pressable key={g} onPress={() => onGender(g)} style={[styles.chip, gender === g && styles.chipOn]}>
                <Text style={[styles.chipText, gender === g && styles.chipOnText]}>{g === "femme" ? "une femme" : "un homme"}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={styles.formFootnote}>Sert seulement à bien accorder les questions (« née », « mariée »…).</Text>
      </View>
      {error.length > 0 && <Text style={styles.errorText}>{error}</Text>}
      <View style={{ marginTop: "auto", gap: 8 }}>
        <Pressable onPress={onSubmit} disabled={!canSubmit} style={[styles.primaryButton, !canSubmit && { opacity: 0.6 }]}>
          <Text style={styles.primaryButtonText}>{joining ? "Connexion…" : "Rejoindre la famille"}</Text>
        </Pressable>
        {canGoBack && (
          <Pressable onPress={onBack}>
            <Text style={styles.linkText}>Retour à la liste</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function LabeledInput(props: { label: string; value: string; onChangeText: (v: string) => void; placeholder?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.inputLabel}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centered: { alignItems: "center", justifyContent: "center" },
  formPad: { flex: 1, padding: 20, paddingTop: 70, maxWidth: 480, width: "100%", alignSelf: "center" },
  invalidTitle: { fontFamily: FONTS.title, fontSize: 26, color: S.ink },
  invalidBody: { fontFamily: FONTS.bodySemi, fontSize: 16, color: S.inkOnGround, textAlign: "center" },

  inviteCardWrap: { position: "relative" },
  inviteCard: {
    padding: 6,
    borderRadius: 32,
    backgroundColor: S.cream,
    ...solidShadow(undefined, 8),
  },
  inviteEmblemWrap: { position: "absolute", left: "50%", top: -52, transform: [{ translateX: -52 }] },
  inviteEyebrow: {
    textAlign: "center",
    fontSize: 13,
    fontFamily: FONTS.bodyHeavy,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: S.action,
    marginTop: 54,
  },
  inviteFamilyName: { textAlign: "center", fontFamily: FONTS.titleMedium, fontSize: 32, color: S.ink, marginTop: 8 },
  inviteBy: { textAlign: "center", fontSize: 15, fontFamily: FONTS.bodyBold, color: S.inkSoft, marginTop: 4 },
  facesRow: { flexDirection: "row", justifyContent: "center", marginTop: 12 },
  overflowRond: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: S.white,
    backgroundColor: S.white,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow("rgba(138,58,18,0.18)", 3),
  },
  overflowRondText: { fontFamily: FONTS.bodyHeavy, fontSize: 14, color: S.action },
  inviteSub: { textAlign: "center", fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft, marginTop: 10, paddingBottom: 22 },

  h1: { fontFamily: FONTS.titleMedium, fontSize: 27, lineHeight: 30, color: S.ink },
  h1Sub: { fontSize: 15, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  tile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 74,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.75)",
    backgroundColor: "rgba(255,244,232,0.6)",
  },
  tileOn: { borderWidth: 3, borderColor: S.action, backgroundColor: S.cream, ...solidShadow("rgba(138,58,18,0.25)", 5) },
  tileName: { fontSize: 18, fontFamily: FONTS.bodyHeavy, color: S.ink },
  tileDetail: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  checkOn: { width: 30, height: 30, borderRadius: 15, backgroundColor: S.action, alignItems: "center", justifyContent: "center" },
  checkOnText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 16 },
  checkOff: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: "rgba(138,58,18,0.35)" },
  dashedRond: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: S.action,
    borderStyle: "dashed",
    backgroundColor: S.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  dashedRondText: { fontFamily: FONTS.titleMedium, fontSize: 26, color: S.action },
  errorText: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.alertInk },

  stickyPanel: {
    gap: 8,
    padding: 18,
    paddingTop: 16,
    paddingBottom: 26,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: S.cream,
    boxShadow: "0px -10px 30px rgba(59,31,20,0.22)",
  },
  stickyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 66,
    paddingLeft: 10,
    paddingRight: 18,
    borderRadius: 33,
    backgroundColor: S.action,
  },
  stickyButtonText: { flex: 1, color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 19 },
  stickyFootnote: { textAlign: "center", fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  formCard: { gap: 14, padding: 20, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow() },
  inputLabel: { fontSize: 13, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  input: {
    height: 50,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: "#EAD9BD",
    borderRadius: 14,
    backgroundColor: S.white,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    color: S.ink,
  },
  chip: { flex: 1, minHeight: 46, borderRadius: 23, borderWidth: 2, borderColor: "#EAD9BD", alignItems: "center", justifyContent: "center" },
  chipOn: { borderWidth: 3, borderColor: S.action, backgroundColor: S.white },
  chipText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.inkSoft },
  chipOnText: { color: S.action },
  formFootnote: { fontSize: 12, fontFamily: FONTS.bodyBold, color: S.inkSoft },

  primaryButton: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: S.action,
    alignItems: "center",
    justifyContent: "center",
    ...solidShadow(S.actionShadow, 5),
  },
  primaryButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 17 },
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
