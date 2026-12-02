// Créer une famille (écran 2, docs/ecrans.md), piste A « Étapes » retenue le 2026-11-24
// (docs/maquettes/soleil/CreerA.dc.html + FamilleEmbleme.dc.html pour l'étape 1) : barre
// d'avancement en 5 pastilles (la famille, toi, personnes centrales, leurs enfants, inviter),
// une carte par étape, les personnes déjà saisies repliées en tuiles « Modifier », pas
// d'étape « Récapitulatif » (la dernière étape fête la famille créée).
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { EmblemButton } from "@/components/emblem-button";
import { Icon } from "@/components/icons";
import { LogoSymbol } from "@/components/logo-symbol";
import { PersonAvatar } from "@/components/soleil";
import {
  EMBLEM_COLORS,
  EMBLEM_PALETTE,
  EMBLEM_SYMBOLS,
  FONTS,
  RADIUS,
  S,
  solidShadow,
  sunsetBackground,
  type EmblemColor,
  type EmblemSymbol,
} from "@/constants/soleil";
import { logEvent } from "@/lib/app-events";
import { setPersistedFamilyId } from "@/lib/my-family";
import { supabase } from "@/lib/supabase";

function randomOf<T>(options: readonly T[]): T {
  return options[Math.floor(Math.random() * options.length)];
}

function defaultLetters(name: string): string {
  return name
    .replace(/[^a-zA-ZÀ-ÿ]/g, "")
    .slice(0, 2)
    .toUpperCase();
}

type Gender = "homme" | "femme" | null;

type CentralPerson = {
  firstName: string;
  lastName: string;
  gender: Gender;
  isDeceased: boolean;
  relationshipLabel: string;
};

const RELATIONSHIP_OPTIONS = [
  "Mère",
  "Père",
  "Grand-mère",
  "Grand-père",
  "Arrière-grand-mère",
  "Arrière-grand-père",
  "Tante",
  "Oncle",
  "Marraine",
  "Parrain",
  "Autre",
];

function emptyCentralPerson(): CentralPerson {
  return { firstName: "", lastName: "", gender: null, isDeceased: false, relationshipLabel: "" };
}

type ChildPerson = { firstName: string; lastName: string; gender: Gender; isDeceased: boolean };

function emptyChild(): ChildPerson {
  return { firstName: "", lastName: "", gender: null, isDeceased: false };
}

const STEP_NAMES = ["La famille", "Toi", "Les personnes centrales", "Leurs enfants", "Inviter"];
type StepKey = "famille" | "toi" | "centrales" | "enfants" | "fin";
const STEP_INDEX: Record<StepKey, number> = { famille: 0, toi: 1, centrales: 2, enfants: 3, fin: 4 };

export default function FamilySetupScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [step, setStep] = useState<StepKey>("famille");

  const [familySurname, setFamilySurname] = useState("");
  const [emblemSymbol, setEmblemSymbol] = useState<EmblemSymbol>(() => randomOf(EMBLEM_SYMBOLS));
  const [emblemColor, setEmblemColor] = useState<EmblemColor>(() => randomOf(EMBLEM_COLORS));
  const [emblemLetters, setEmblemLetters] = useState("");
  const [lettersTouched, setLettersTouched] = useState(false);

  const [myFirstName, setMyFirstName] = useState("");
  const [myLastName, setMyLastName] = useState("");
  const [myGender, setMyGender] = useState<Gender>(null);
  const [knownIdentity, setKnownIdentity] = useState(false);

  const [centralPersons, setCentralPersons] = useState<CentralPerson[]>([]);
  const [centralDraft, setCentralDraft] = useState<CentralPerson>(emptyCentralPerson());
  const [children, setChildren] = useState<ChildPerson[]>([]);
  const [childDraft, setChildDraft] = useState<ChildPerson>(emptyChild());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [createdFamilyId, setCreatedFamilyId] = useState<string | null>(null);
  const [createdFamilyName, setCreatedFamilyName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const id = userData.user?.id ?? null;
      if (cancelled) return;
      setUserId(id);
      if (id) {
        const { data: existing } = await supabase
          .from("persons")
          .select("first_name, last_name, gender")
          .eq("user_id", id)
          .eq("kind", "player")
          .limit(1)
          .maybeSingle();
        if (cancelled) return;
        if (existing) {
          setMyFirstName(existing.first_name);
          setMyLastName(existing.last_name);
          setMyGender(existing.gender);
          setKnownIdentity(true);
        }
      }
      setCheckedAuth(true);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const letters = lettersTouched ? emblemLetters : defaultLetters(familySurname) || emblemLetters;

  function goNextFromFamille() {
    const next = knownIdentity ? "centrales" : "toi";
    setStep(next);
    logEvent("creer_famille_etape", { props: { etape: STEP_INDEX[next] + 1 } });
  }

  function commitCentralDraft(list: CentralPerson[]): CentralPerson[] {
    const d = centralDraft;
    if (d.firstName.trim().length === 0 || d.lastName.trim().length === 0 || d.relationshipLabel.length === 0) return list;
    return [...list, d];
  }

  function addCentralPerson() {
    if (centralDraft.firstName.trim().length === 0 || centralDraft.lastName.trim().length === 0) return;
    setCentralPersons((prev) => [...prev, centralDraft]);
    setCentralDraft(emptyCentralPerson());
  }

  function removeCentralPerson(index: number) {
    setCentralPersons((prev) => prev.filter((_, i) => i !== index));
  }

  function goNextFromCentrales() {
    const draftFilled = centralDraft.firstName.trim().length > 0 || centralDraft.lastName.trim().length > 0;
    const final = draftFilled ? commitCentralDraft(centralPersons) : centralPersons;
    if (final.length === 0) return;
    setCentralPersons(final);
    setCentralDraft(emptyCentralPerson());
    setStep("enfants");
    logEvent("creer_famille_etape", { props: { etape: STEP_INDEX.enfants + 1 } });
  }

  function commitChildDraft(list: ChildPerson[]): ChildPerson[] {
    const d = childDraft;
    if (d.firstName.trim().length === 0 || d.lastName.trim().length === 0) return list;
    return [...list, d];
  }

  function addChild() {
    if (childDraft.firstName.trim().length === 0 || childDraft.lastName.trim().length === 0) return;
    setChildren((prev) => [...prev, childDraft]);
    setChildDraft(emptyChild());
  }

  function removeChild(index: number) {
    setChildren((prev) => prev.filter((_, i) => i !== index));
  }

  async function createFamily() {
    if (!userId) return;
    const draftFilled = childDraft.firstName.trim().length > 0 || childDraft.lastName.trim().length > 0;
    const finalChildren = draftFilled ? commitChildDraft(children) : children;

    setSubmitting(true);
    setError("");
    try {
      const familyName = `Famille ${familySurname.trim()}`;
      const { data: familyRow, error: familyError } = await supabase
        .from("families")
        .insert({
          name: familyName,
          emblem_symbol: emblemSymbol,
          emblem_color: emblemColor,
          emblem_letters: letters.length > 0 ? letters : null,
        })
        .select()
        .single();
      if (familyError) throw familyError;

      const familyId = familyRow.id as string;

      const { error: meError } = await supabase.from("persons").insert({
        family_id: familyId,
        kind: "player",
        user_id: userId,
        first_name: myFirstName.trim(),
        last_name: myLastName.trim(),
        gender: myGender,
        joined_at: new Date().toISOString(),
      });
      if (meError) throw meError;

      const centralPersonIds: string[] = [];
      for (const cp of centralPersons) {
        const { data: cpRow, error: cpError } = await supabase
          .from("persons")
          .insert({
            family_id: familyId,
            kind: "profile",
            first_name: cp.firstName.trim(),
            last_name: cp.lastName.trim(),
            relationship_label: cp.relationshipLabel,
            gender: cp.gender,
            is_central: true,
            is_deceased: cp.isDeceased,
          })
          .select()
          .single();
        if (cpError) throw cpError;
        centralPersonIds.push(cpRow.id as string);
      }

      for (const child of finalChildren) {
        const { data: childRow, error: childError } = await supabase
          .from("persons")
          .insert({
            family_id: familyId,
            kind: "profile",
            first_name: child.firstName.trim(),
            last_name: child.lastName.trim(),
            gender: child.gender,
            is_central: false,
            is_deceased: child.isDeceased,
          })
          .select()
          .single();
        if (childError) throw childError;

        for (const centralPersonId of centralPersonIds) {
          const { error: relError } = await supabase.from("relationships").insert({
            family_id: familyId,
            person_a_id: centralPersonId,
            person_b_id: childRow.id,
            relation_type: "parent_of",
          });
          if (relError) throw relError;
        }
      }

      const { data: inviteRow, error: inviteError } = await supabase
        .from("invites")
        .insert({ family_id: familyId, created_by: userId })
        .select()
        .single();
      if (inviteError) throw inviteError;

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setInviteLink(`${origin}/join/${inviteRow.token}`);
      setCreatedFamilyName(familyName);
      await setPersistedFamilyId(userId, familyId);
      setCreatedFamilyId(familyId);
      setStep("fin");
      logEvent("creer_famille_fin", { familyId });
    } catch (e) {
      const message = typeof e === "object" && e !== null && "message" in e ? String(e.message) : null;
      setError(message || "Une erreur est survenue.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyInviteLink() {
    if (!inviteLink) return;
    await Clipboard.setStringAsync(inviteLink);
    setCopied(true);
    logEvent("lien_copie", { familyId: createdFamilyId });
    setTimeout(() => setCopied(false), 2000);
  }

  async function shareInviteLink() {
    if (!inviteLink) return;
    try {
      await Share.share({ message: inviteLink });
      logEvent("invitation_partagee", { familyId: createdFamilyId });
    } catch {
      // partage annulé ou indisponible : rien à faire, "Copier" reste disponible
    }
  }

  if (checkedAuth && !userId) {
    router.replace("/");
    return null;
  }

  const canGoNextFamille = familySurname.trim().length > 0;
  const canGoNextToi = myFirstName.trim().length > 0 && myLastName.trim().length > 0;
  const centralCount = centralPersons.length + (centralDraft.firstName.trim().length > 0 ? 1 : 0);
  const canGoNextCentrales = centralCount > 0;

  return (
    <View style={[styles.screen, sunsetBackground]}>
      <Header
        title={step === "fin" ? "Famille créée" : "Créer une famille"}
        stepKey={step}
        onBack={() => {
          if (step === "toi") setStep("famille");
          else if (step === "centrales") setStep(knownIdentity ? "famille" : "toi");
          else if (step === "enfants") setStep("centrales");
          else if (step !== "famille" && step !== "fin") setStep("famille");
          else if (step === "famille") router.back();
        }}
      />

      <ScrollView contentContainerStyle={styles.main}>
        {step === "famille" && (
          <FamilleStep
            surname={familySurname}
            onSurname={setFamilySurname}
            symbol={emblemSymbol}
            color={emblemColor}
            letters={letters}
            onLetters={(v) => {
              setLettersTouched(true);
              setEmblemLetters(v);
            }}
            onRandomize={() => {
              setEmblemSymbol(randomOf(EMBLEM_SYMBOLS));
              setEmblemColor(randomOf(EMBLEM_COLORS));
            }}
            onSymbol={setEmblemSymbol}
            onColor={setEmblemColor}
            canNext={canGoNextFamille}
            onNext={goNextFromFamille}
          />
        )}

        {step === "toi" && (
          <ToiStep
            firstName={myFirstName}
            lastName={myLastName}
            gender={myGender}
            onFirstName={setMyFirstName}
            onLastName={setMyLastName}
            onGender={setMyGender}
            canNext={canGoNextToi}
            onNext={() => {
              setStep("centrales");
              logEvent("creer_famille_etape", { props: { etape: STEP_INDEX.centrales + 1 } });
            }}
          />
        )}

        {step === "centrales" && (
          <CentralesStep
            persons={centralPersons}
            onRemove={removeCentralPerson}
            draft={centralDraft}
            onDraft={setCentralDraft}
            onAdd={addCentralPerson}
            canAddMore={centralPersons.length < 4}
            canNext={canGoNextCentrales}
            onNext={goNextFromCentrales}
          />
        )}

        {step === "enfants" && (
          <EnfantsStep
            parentNames={centralPersons.map((cp) => cp.firstName.trim()).filter((n) => n.length > 0).join(" et ") || "la personne centrale"}
            kids={children}
            onRemove={removeChild}
            draft={childDraft}
            onDraft={setChildDraft}
            onAdd={addChild}
            submitting={submitting}
            error={error}
            onNext={createFamily}
          />
        )}

        {step === "fin" && inviteLink && (
          <FinStep
            familyName={createdFamilyName}
            symbol={emblemSymbol}
            color={emblemColor}
            letters={letters}
            memberCount={1 + centralPersons.length + children.length}
            inviteLink={inviteLink}
            copied={copied}
            onCopy={copyInviteLink}
            onShare={shareInviteLink}
            onGoHome={() =>
              router.replace({ pathname: "/home", params: createdFamilyId ? { family: createdFamilyId } : {} })
            }
          />
        )}
      </ScrollView>
    </View>
  );
}

function Header({ title, stepKey, onBack }: { title: string; stepKey: StepKey; onBack: () => void }) {
  const idx = STEP_INDEX[stepKey];
  return (
    <>
      <View style={styles.headerRow}>
        <Pressable accessibilityLabel="Étape précédente" onPress={onBack} style={styles.backButton}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={S.ink} strokeWidth={2.6}>
            <Path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {stepKey !== "fin" && (
        <View style={styles.progressWrap}>
          <View style={styles.progressRow}>
            {STEP_NAMES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.progressBar,
                  i === idx ? styles.progressBarActive : i < idx ? styles.progressBarDone : styles.progressBarTodo,
                ]}
              />
            ))}
          </View>
          <Text style={styles.progressLabel}>
            Étape {idx + 1} sur 5 · {STEP_NAMES[idx]}
          </Text>
        </View>
      )}
    </>
  );
}

function FamilleStep({
  surname,
  onSurname,
  symbol,
  color,
  letters,
  onLetters,
  onRandomize,
  onSymbol,
  onColor,
  canNext,
  onNext,
}: {
  surname: string;
  onSurname: (v: string) => void;
  symbol: EmblemSymbol;
  color: EmblemColor;
  letters: string;
  onLetters: (v: string) => void;
  onRandomize: () => void;
  onSymbol: (s: EmblemSymbol) => void;
  onColor: (c: EmblemColor) => void;
  canNext: boolean;
  onNext: () => void;
}) {
  return (
    <>
      <View style={styles.card}>
        <View style={{ gap: 6 }}>
          <Text style={styles.inputLabel}>Nom de la famille</Text>
          <View style={styles.nameInputRow}>
            <Text style={styles.nameInputPrefix}>Famille</Text>
            <TextInput value={surname} onChangeText={onSurname} placeholder="Chardaire" style={styles.nameInput} />
          </View>
        </View>

        <View style={styles.emblemPreviewRow}>
          <EmblemButton symbol={symbol} color={color} letters={letters || "··"} size={88} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.eyebrow}>Son emblème</Text>
            <Text style={styles.emblemTitle}>
              {SYMBOL_LABELS[symbol]} {EMBLEM_PALETTE[color] ? COLOR_LABELS[color].toLowerCase() : ""}
            </Text>
            <Pressable onPress={onRandomize} style={styles.randomButton}>
              <Text style={styles.randomButtonText}>⚄ Au hasard</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={styles.inputLabel}>Symbole</Text>
          <View style={styles.row}>
            {EMBLEM_SYMBOLS.map((s) => (
              <Pressable key={s} accessibilityLabel={s} onPress={() => onSymbol(s)} style={[styles.swatch, s === symbol && styles.swatchSelected]}>
                <LogoSymbol symbol={s} color={color} size={44} />
              </Pressable>
            ))}
          </View>
          <Text style={styles.footnote}>Une vingtaine de symboles à dessiner : animaux et objets familiers.</Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={styles.inputLabel}>Couleur</Text>
          <View style={styles.row}>
            {EMBLEM_COLORS.map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={c}
                onPress={() => onColor(c)}
                style={[styles.colorDot, { backgroundColor: EMBLEM_PALETTE[c].main }, c === color && styles.colorDotSelected]}
              />
            ))}
          </View>
        </View>

        <View style={styles.lettersRow}>
          <Text style={styles.inputLabel}>Lettres</Text>
          <TextInput value={letters} onChangeText={(v) => onLetters(v.toUpperCase().slice(0, 2))} maxLength={2} style={styles.lettersInput} />
          <Text style={[styles.footnote, { flex: 1 }]}>les 2 premières lettres du nom, modifiables</Text>
        </View>
      </View>

      <NextButton disabled={!canNext} onPress={onNext} />
      <Text style={styles.footnoteCenter}>Seul le créateur de la famille pourra changer l&apos;emblème ensuite.</Text>
    </>
  );
}

const SYMBOL_LABELS: Record<EmblemSymbol, string> = { vache: "Vache", lezard: "Lézard", chien: "Chien" };
const COLOR_LABELS: Record<EmblemColor, string> = {
  bleu: "Bleue",
  rouge: "Rouge",
  jaune: "Jaune",
  vert: "Verte",
  orange: "Orange",
  rose: "Rose",
  violet: "Violette",
  brun: "Brune",
};

function ToiStep({
  firstName,
  lastName,
  gender,
  onFirstName,
  onLastName,
  onGender,
  canNext,
  onNext,
}: {
  firstName: string;
  lastName: string;
  gender: Gender;
  onFirstName: (v: string) => void;
  onLastName: (v: string) => void;
  onGender: (g: Gender) => void;
  canNext: boolean;
  onNext: () => void;
}) {
  return (
    <>
      <Text style={styles.stepTitle}>Et toi, qui es-tu ?</Text>
      <View style={styles.card}>
        <View style={styles.meRow}>
          <View style={styles.meRond}>
            <Text style={styles.meRondText}>{firstName.charAt(0).toUpperCase() || "?"}</Text>
          </View>
          <Text style={[styles.footnote, { flex: 1 }]}>Ton rond dans l&apos;arbre. Il prend l&apos;initiale de ton prénom.</Text>
        </View>
        <LabeledInput label="Prénom" value={firstName} onChangeText={onFirstName} />
        <LabeledInput label="Nom" value={lastName} onChangeText={onLastName} />
        <GenderPicker value={gender} onChange={onGender} />
      </View>
      <Text style={styles.footnoteCenter}>Étape sautée si tu as déjà une famille : on reprend ta fiche.</Text>
      <NextButton disabled={!canNext} onPress={onNext} />
    </>
  );
}

function CentralesStep({
  persons,
  onRemove,
  draft,
  onDraft,
  onAdd,
  canAddMore,
  canNext,
  onNext,
}: {
  persons: CentralPerson[];
  onRemove: (i: number) => void;
  draft: CentralPerson;
  onDraft: (d: CentralPerson) => void;
  onAdd: () => void;
  canAddMore: boolean;
  canNext: boolean;
  onNext: () => void;
}) {
  return (
    <>
      <Text style={styles.stepTitle}>Autour de qui tourne la famille ?</Text>
      <Text style={styles.stepSub}>Souvent les grands-parents : la plupart des questions parleront d&apos;eux. 1 à 4 personnes.</Text>

      {persons.map((cp, i) => (
        <DoneTile
          key={i}
          letter={cp.firstName.charAt(0).toUpperCase()}
          name={`${cp.firstName} ${cp.lastName}`}
          detail={`Ta ${cp.relationshipLabel.toLowerCase()}`}
          central
          onEdit={() => onRemove(i)}
        />
      ))}

      {persons.length < 4 && (
        <View style={styles.draftCard}>
          <View style={styles.rowGap}>
            <TextInput value={draft.firstName} onChangeText={(v) => onDraft({ ...draft, firstName: v })} placeholder="Prénom" style={styles.halfInput} />
            <TextInput value={draft.lastName} onChangeText={(v) => onDraft({ ...draft, lastName: v })} placeholder="Nom" style={styles.halfInput} />
          </View>
          <GenderPicker value={draft.gender} onChange={(g) => onDraft({ ...draft, gender: g })} />
          <View style={{ gap: 8 }}>
            <Text style={styles.inputLabel}>Son lien avec toi</Text>
            <View style={styles.chipsRow}>
              {RELATIONSHIP_OPTIONS.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => onDraft({ ...draft, relationshipLabel: option })}
                  style={[styles.relChip, draft.relationshipLabel === option && styles.relChipOn]}
                >
                  <Text style={[styles.relChipText, draft.relationshipLabel === option && styles.relChipOnText]}>{option}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{draft.gender === "homme" ? "Il est décédé" : "Elle est décédée"}</Text>
            <Switch value={draft.isDeceased} onValueChange={(v) => onDraft({ ...draft, isDeceased: v })} trackColor={{ true: S.action }} />
          </View>
        </View>
      )}

      {canAddMore && (
        <Pressable onPress={onAdd} style={styles.addButton}>
          <Text style={styles.addButtonText}>+ Ajouter une personne centrale</Text>
        </Pressable>
      )}

      <NextButton disabled={!canNext} onPress={onNext} label="Suivant" />
    </>
  );
}

function EnfantsStep({
  parentNames,
  kids,
  onRemove,
  draft,
  onDraft,
  onAdd,
  submitting,
  error,
  onNext,
}: {
  parentNames: string;
  kids: ChildPerson[];
  onRemove: (i: number) => void;
  draft: ChildPerson;
  onDraft: (d: ChildPerson) => void;
  onAdd: () => void;
  submitting: boolean;
  error: string;
  onNext: () => void;
}) {
  return (
    <>
      <Text style={styles.stepTitle}>Les enfants de {parentNames}</Text>
      <Text style={styles.stepSub}>
        Facultatif, mais chacun se retrouvera plus facilement en rejoignant la famille.
      </Text>

      {kids.map((c, i) => (
        <DoneTile
          key={i}
          letter={c.firstName.charAt(0).toUpperCase()}
          name={`${c.firstName} ${c.lastName}`}
          detail={`Enfant de ${parentNames}`}
          onEdit={() => onRemove(i)}
        />
      ))}

      <View style={styles.draftCard}>
        <View style={styles.rowGap}>
          <TextInput value={draft.firstName} onChangeText={(v) => onDraft({ ...draft, firstName: v })} placeholder="Prénom" style={styles.halfInput} />
          <TextInput value={draft.lastName} onChangeText={(v) => onDraft({ ...draft, lastName: v })} placeholder="Nom" style={styles.halfInput} />
        </View>
        <GenderPicker value={draft.gender} onChange={(g) => onDraft({ ...draft, gender: g })} />
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{draft.gender === "homme" ? "Il est décédé" : "Elle est décédée"}</Text>
          <Switch value={draft.isDeceased} onValueChange={(v) => onDraft({ ...draft, isDeceased: v })} trackColor={{ true: S.action }} />
        </View>
      </View>

      <Pressable onPress={onAdd} style={styles.addButton}>
        <Text style={styles.addButtonText}>+ Ajouter un enfant</Text>
      </Pressable>

      {error.length > 0 && <Text style={styles.errorText}>{error}</Text>}
      <NextButton disabled={submitting} onPress={onNext} label={submitting ? "Création…" : "Créer la famille"} />
    </>
  );
}

function FinStep({
  familyName,
  symbol,
  color,
  letters,
  memberCount,
  inviteLink,
  copied,
  onCopy,
  onShare,
  onGoHome,
}: {
  familyName: string;
  symbol: EmblemSymbol;
  color: EmblemColor;
  letters: string;
  memberCount: number;
  inviteLink: string;
  copied: boolean;
  onCopy: () => void;
  onShare: () => void;
  onGoHome: () => void;
}) {
  return (
    <>
      <View style={styles.finHero}>
        <EmblemButton symbol={symbol} color={color} letters={letters} size={96} />
        <Text style={styles.finTitle}>{familyName} est prête !</Text>
        <Text style={styles.finSub}>
          {memberCount} personne{memberCount === 1 ? "" : "s"} dans l&apos;arbre
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.emblemTitle}>Invite les autres</Text>
        <Text style={styles.footnote}>Un seul lien pour tout le monde : chacun se choisira dans la liste, ou se présentera.</Text>
        <View style={styles.linkBox}>
          <Text style={styles.linkBoxText} numberOfLines={1}>
            {inviteLink}
          </Text>
        </View>
        <View style={styles.rowGap}>
          <Pressable onPress={onShare} style={styles.shareButton}>
            <Text style={styles.shareButtonText}>Partager</Text>
          </Pressable>
          <Pressable onPress={onCopy} style={styles.copyButton}>
            <Text style={styles.copyButtonText}>{copied ? "Copié !" : "Copier"}</Text>
          </Pressable>
        </View>
      </View>

      <Pressable onPress={onGoHome} style={styles.goHomeButton}>
        <Text style={styles.goHomeButtonText}>Aller à l&apos;accueil de la famille</Text>
      </Pressable>
    </>
  );
}

function DoneTile({
  letter,
  name,
  detail,
  central,
  onEdit,
}: {
  letter: string;
  name: string;
  detail: string;
  central?: boolean;
  onEdit: () => void;
}) {
  return (
    <View style={styles.doneTile}>
      <PersonAvatar personId={name} firstName={letter} size={46} isCentral={!!central} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.doneTileName}>{name}</Text>
        <Text style={styles.doneTileDetail}>{detail}</Text>
      </View>
      <Pressable onPress={onEdit} style={styles.editLinkRow}>
        <Icon name="pencil" size={13} color={S.action} />
        <Text style={styles.editLink}>Modifier</Text>
      </Pressable>
    </View>
  );
}

function LabeledInput(props: { label: string; value: string; onChangeText: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.inputLabel}>{props.label}</Text>
      <TextInput value={props.value} onChangeText={props.onChangeText} style={styles.input} />
    </View>
  );
}

function GenderPicker(props: { value: Gender; onChange: (g: Gender) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.inputLabel}>Tu es</Text>
      <View style={styles.rowGap}>
        {(["femme", "homme"] as const).map((g) => (
          <Pressable key={g} onPress={() => props.onChange(g)} style={[styles.chip, props.value === g && styles.chipOn]}>
            <Text style={[styles.chipText, props.value === g && styles.chipOnText]}>{g === "femme" ? "une femme" : "un homme"}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function NextButton({ disabled, onPress, label = "Suivant" }: { disabled: boolean; onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.primaryButton, disabled && { opacity: 0.5 }]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 4 },
  backButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontFamily: FONTS.titleMedium, fontSize: 25, color: S.ink },
  progressWrap: { gap: 6, paddingHorizontal: 20, paddingTop: 2, paddingBottom: 10 },
  progressRow: { flexDirection: "row", gap: 6 },
  progressBar: { flex: 1, height: 8, borderRadius: 4 },
  progressBarActive: { flex: 2.4, backgroundColor: S.action },
  progressBarDone: { backgroundColor: S.action, opacity: 0.55 },
  progressBarTodo: { backgroundColor: "rgba(255,244,232,0.7)" },
  progressLabel: { fontSize: 13, fontFamily: FONTS.bodyHeavy, color: S.inkOnGround },

  main: { padding: 16, paddingTop: 4, paddingBottom: 24, gap: 12, maxWidth: 480, width: "100%", alignSelf: "center" },
  stepTitle: { fontFamily: FONTS.titleMedium, fontSize: 24, lineHeight: 27, color: S.ink, paddingHorizontal: 4 },
  stepSub: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkOnGround, paddingHorizontal: 4, marginTop: -4 },

  card: { gap: 14, padding: 18, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow() },
  inputLabel: { fontSize: 13, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  input: { height: 50, paddingHorizontal: 14, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 14, backgroundColor: S.white, fontFamily: FONTS.bodyBold, fontSize: 17, color: S.ink },
  halfInput: { flex: 1, minWidth: 0, height: 50, paddingHorizontal: 14, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 14, backgroundColor: S.white, fontFamily: FONTS.bodyBold, fontSize: 17, color: S.ink },

  nameInputRow: { flexDirection: "row", alignItems: "center", gap: 8, height: 50, paddingHorizontal: 14, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 14, backgroundColor: S.white },
  nameInputPrefix: { fontSize: 17, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  nameInput: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 17, color: S.ink },

  emblemPreviewRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingTop: 4 },
  eyebrow: { fontSize: 12, fontFamily: FONTS.bodyHeavy, letterSpacing: 0.6, textTransform: "uppercase", color: S.action },
  emblemTitle: { fontFamily: FONTS.titleMedium, fontSize: 21, color: S.ink },
  randomButton: { alignSelf: "flex-start", minHeight: 40, paddingHorizontal: 14, borderWidth: 2, borderColor: S.action, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  randomButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 14, color: S.action },

  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  rowGap: { flexDirection: "row", gap: 10 },
  swatch: { padding: 3, borderRadius: 999, borderWidth: 3, borderColor: "transparent" },
  swatchSelected: { borderColor: S.action },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 3, borderColor: S.white },
  colorDotSelected: { borderColor: S.ink, boxShadow: `0px 0px 0px 3px ${S.ink}` },
  footnote: { fontSize: 12, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  footnoteCenter: { textAlign: "center", fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkOnGround, paddingHorizontal: 6 },

  lettersRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  lettersInput: { width: 64, height: 42, paddingHorizontal: 10, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 12, backgroundColor: S.white, fontFamily: FONTS.titleMedium, fontSize: 18, letterSpacing: 1, textAlign: "center", color: S.ink },

  meRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  meRond: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: S.white, backgroundColor: EMBLEM_PALETTE.orange.main, alignItems: "center", justifyContent: "center", ...solidShadow("rgba(138,58,18,0.18)", 3) },
  meRondText: { fontFamily: FONTS.titleMedium, fontSize: 26, color: EMBLEM_PALETTE.orange.dark },

  chip: { flex: 1, minHeight: 44, borderRadius: 22, borderWidth: 2, borderColor: "#EAD9BD", alignItems: "center", justifyContent: "center" },
  chipOn: { borderWidth: 3, borderColor: S.action, backgroundColor: S.white },
  chipText: { fontFamily: FONTS.bodyHeavy, fontSize: 15, color: S.inkSoft },
  chipOnText: { color: S.action },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  relChip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 2, borderColor: "#EAD9BD", alignItems: "center", justifyContent: "center" },
  relChipOn: { borderWidth: 2, borderColor: S.action, backgroundColor: S.action },
  relChipText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: S.inkSoft },
  relChipOnText: { color: S.white },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },

  doneTile: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 22, backgroundColor: "rgba(255,244,232,0.8)", borderWidth: 2, borderColor: S.white },
  doneTileName: { fontSize: 17, fontFamily: FONTS.bodyHeavy, color: S.ink },
  doneTileDetail: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.inkSoft },
  editLinkRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  editLink: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.action },

  draftCard: { gap: 12, padding: 16, borderRadius: 26, backgroundColor: S.cream, borderWidth: 3, borderColor: S.action, ...solidShadow("rgba(138,58,18,0.25)", 6) },
  addButton: { minHeight: 50, borderRadius: 25, borderWidth: 2, borderColor: S.action, borderStyle: "dashed", backgroundColor: "rgba(255,244,232,0.35)", alignItems: "center", justifyContent: "center" },
  addButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.action },

  primaryButton: { minHeight: 54, borderRadius: 27, backgroundColor: S.action, alignItems: "center", justifyContent: "center", ...solidShadow(S.actionShadow, 5) },
  primaryButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 17 },
  errorText: { fontSize: 14, fontFamily: FONTS.bodyBold, color: S.alertInk },

  finHero: { alignItems: "center", gap: 10, paddingVertical: 10 },
  finTitle: { marginTop: 6, fontFamily: FONTS.titleMedium, fontSize: 27, lineHeight: 30, color: S.ink, textAlign: "center" },
  finSub: { fontSize: 15, fontFamily: FONTS.bodyBold, color: S.inkOnGround },

  linkBox: { height: 48, paddingHorizontal: 14, justifyContent: "center", borderWidth: 2, borderColor: "#D9BFA0", borderStyle: "dashed", borderRadius: 14, backgroundColor: S.white },
  linkBoxText: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  shareButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 52, borderRadius: 26, backgroundColor: S.action, ...solidShadow(S.actionShadow, 5) },
  shareButtonText: { color: S.white, fontFamily: FONTS.bodyHeavy, fontSize: 16 },
  copyButton: { minHeight: 52, paddingHorizontal: 20, borderRadius: 26, borderWidth: 2, borderColor: S.action, alignItems: "center", justifyContent: "center" },
  copyButtonText: { color: S.action, fontFamily: FONTS.bodyHeavy, fontSize: 16 },

  goHomeButton: { marginTop: "auto", minHeight: 50, borderRadius: 25, borderWidth: 2, borderColor: S.white, backgroundColor: "rgba(255,244,232,0.55)", alignItems: "center", justifyContent: "center" },
  goHomeButtonText: { fontFamily: FONTS.bodyHeavy, fontSize: 16, color: S.ink },
});
