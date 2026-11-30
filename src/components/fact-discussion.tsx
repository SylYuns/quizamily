// Réactions et discussion après la révélation (écran 8, docs/ecrans.md, conçu le 2026-11-25) :
// 6 emojis fixes (un toucher ajoute/retire la mienne, appui long montre qui a réagi), au bas de
// la carte « Question posée par » ; un seul fil de commentaires texte sur la question entière,
// dans sa propre carte après les résultats — ouvert à toute la famille sans limite de temps,
// accessible seulement une fois le fait révélé (src/app/reveal.tsx). Maquette :
// RevelationDiscussion.dc.html (Revelation.dc.html, état discussion=true). useFactDiscussion
// charge les deux une seule fois ; ReactionsRow et DiscussionThread se posent où la maquette les
// veut (la carte de l'anecdote pour l'une, sa propre carte après les résultats pour l'autre).
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { PersonAvatar } from "@/components/soleil";
import { FONTS, RADIUS, S, solidShadow } from "@/constants/soleil";
import { supabase } from "@/lib/supabase";

const REACTIONS: { emoji: string; label: string }[] = [
  { emoji: "😮", label: "Surpris" },
  { emoji: "😂", label: "Drôle" },
  { emoji: "❤️", label: "Émouvant" },
  { emoji: "👏", label: "Bravo" },
  { emoji: "🤔", label: "J'en doute" },
  { emoji: "👍", label: "J'ai aimé, d'accord" },
];

type ReactionRow = { emoji: string; personId: string; displayName: string };
type CommentRow = {
  id: string;
  personId: string;
  displayName: string;
  body: string;
  createdAt: string;
  updatedAt: string | null;
};

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
}

export function useFactDiscussion(factId: string | null, myPersonId: string | null) {
  const [reactions, setReactions] = useState<ReactionRow[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);

  async function loadAll() {
    if (!factId) return;
    const [{ data: reactionRows }, { data: commentRows }] = await Promise.all([
      supabase.from("fact_reactions").select("emoji, person_id, persons(display_name)").eq("fact_id", factId),
      supabase
        .from("fact_comments")
        .select("id, person_id, body, created_at, updated_at, persons(display_name)")
        .eq("fact_id", factId)
        .order("created_at", { ascending: true }),
    ]);
    setReactions(
      ((reactionRows ?? []) as unknown as { emoji: string; person_id: string; persons: { display_name: string } | null }[]).map((r) => ({
        emoji: r.emoji,
        personId: r.person_id,
        displayName: r.persons?.display_name ?? "",
      })),
    );
    setComments(
      ((commentRows ?? []) as unknown as {
        id: string;
        person_id: string;
        body: string;
        created_at: string;
        updated_at: string | null;
        persons: { display_name: string } | null;
      }[]).map((c) => ({
        id: c.id,
        personId: c.person_id,
        displayName: c.persons?.display_name ?? "",
        body: c.body,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })),
    );
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadAll();
      if (cancelled || !myPersonId || !factId) return;
      // Ouvrir la discussion marque les commentaires comme lus (signal « Ça discute ! » de
      // l'accueil et pastilles « nouveaux » de l'Historique/Bilan du mois).
      await supabase.from("fact_comment_reads").upsert({ person_id: myPersonId, fact_id: factId, last_read_at: new Date().toISOString() });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recharge seulement si on change de fait ou de compte.
  }, [factId, myPersonId]);

  async function toggleReaction(emoji: string) {
    if (!myPersonId || !factId) return;
    const mine = reactions.find((r) => r.emoji === emoji && r.personId === myPersonId);
    if (mine) {
      await supabase.from("fact_reactions").delete().eq("fact_id", factId).eq("person_id", myPersonId).eq("emoji", emoji);
    } else {
      await supabase.from("fact_reactions").insert({ fact_id: factId, person_id: myPersonId, emoji });
    }
    await loadAll();
  }

  async function sendComment(body: string) {
    if (!myPersonId || !factId || body.trim().length === 0) return;
    const { error } = await supabase.from("fact_comments").insert({ fact_id: factId, person_id: myPersonId, body: body.trim() });
    if (!error) await loadAll();
    return !error;
  }

  async function saveEdit(commentId: string, body: string) {
    if (body.trim().length === 0) return;
    await supabase.from("fact_comments").update({ body: body.trim(), updated_at: new Date().toISOString() }).eq("id", commentId);
    await loadAll();
  }

  async function deleteComment(commentId: string) {
    await supabase.from("fact_comments").delete().eq("id", commentId);
    await loadAll();
  }

  return { reactions, comments, toggleReaction, sendComment, saveEdit, deleteComment };
}

export function ReactionsRow({
  reactions,
  myPersonId,
  onToggle,
}: {
  reactions: ReactionRow[];
  myPersonId: string | null;
  onToggle: (emoji: string) => void;
}) {
  const [revealedNames, setRevealedNames] = useState<string | null>(null);

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.reactionsRow}>
        {REACTIONS.map(({ emoji, label }) => {
          const matches = reactions.filter((r) => r.emoji === emoji);
          const mine = myPersonId !== null && matches.some((r) => r.personId === myPersonId);
          return (
            <Pressable
              key={emoji}
              accessibilityLabel={label}
              onPress={() => onToggle(emoji)}
              onLongPress={() => setRevealedNames(matches.length > 0 ? matches.map((r) => r.displayName).join(", ") : null)}
              style={[styles.reactionPill, mine ? styles.reactionPillMine : matches.length > 0 ? styles.reactionPillActive : styles.reactionPillEmpty]}
            >
              <Text style={styles.reactionEmoji}>{emoji}</Text>
              {matches.length > 0 && <Text style={styles.reactionCount}>{matches.length}</Text>}
            </Pressable>
          );
        })}
      </View>
      {revealedNames && <Text style={styles.whoReacted}>{revealedNames}</Text>}
    </View>
  );
}

export function DiscussionThread({
  comments,
  authorPersonId,
  myPersonId,
  onSend,
  onSaveEdit,
  onDelete,
}: {
  comments: CommentRow[];
  authorPersonId: string | null;
  myPersonId: string | null;
  onSend: (body: string) => Promise<boolean | undefined>;
  onSaveEdit: (commentId: string, body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  async function handleSend() {
    setSending(true);
    const ok = await onSend(draft);
    if (ok) setDraft("");
    setSending(false);
  }

  return (
    <View style={styles.discussionCard}>
      <View style={styles.discussionHeader}>
        <View style={styles.discussionIcon}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.sun} strokeWidth={2.4}>
            <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
        <Text style={styles.discussionTitle}>On en parle</Text>
        {comments.length > 0 && (
          <Text style={styles.discussionCount}>
            {comments.length} commentaire{comments.length === 1 ? "" : "s"}
          </Text>
        )}
      </View>

      {comments.map((c) => {
        const mine = c.personId === myPersonId;
        const isEditing = editingId === c.id;
        return (
          <View key={c.id} style={styles.commentRow}>
            <PersonAvatar personId={c.personId} firstName={c.displayName} size={38} isCentral={false} />
            <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
              <View style={styles.commentMetaRow}>
                <Text style={styles.commentName}>{c.displayName}</Text>
                {c.personId === authorPersonId && (
                  <View style={styles.authorTag}>
                    <Text style={styles.authorTagText}>auteur·e</Text>
                  </View>
                )}
                <Text style={styles.commentWhen}>
                  {timeAgo(c.createdAt)}
                  {c.updatedAt ? " · modifié" : ""}
                </Text>
              </View>
              {isEditing ? (
                <View style={{ gap: 6 }}>
                  <TextInput value={editDraft} onChangeText={setEditDraft} style={styles.editInput} multiline />
                  <View style={styles.rowGap}>
                    <Pressable
                      onPress={async () => {
                        await onSaveEdit(c.id, editDraft);
                        setEditingId(null);
                      }}
                    >
                      <Text style={styles.actionLink}>Enregistrer</Text>
                    </Pressable>
                    <Pressable onPress={() => setEditingId(null)}>
                      <Text style={styles.actionLinkMuted}>Annuler</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <>
                  <View style={[styles.commentBubble, mine && styles.commentBubbleMine]}>
                    <Text style={styles.commentText}>{c.body}</Text>
                  </View>
                  {mine && (
                    <View style={styles.rowGap}>
                      <Pressable
                        onPress={() => {
                          setEditingId(c.id);
                          setEditDraft(c.body);
                        }}
                      >
                        <Text style={styles.actionLink}>Modifier</Text>
                      </Pressable>
                      <Pressable onPress={() => onDelete(c.id)}>
                        <Text style={styles.actionLink}>Supprimer</Text>
                      </Pressable>
                    </View>
                  )}
                </>
              )}
            </View>
          </View>
        );
      })}

      <View style={styles.composerRow}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Écrire un commentaire…" style={styles.composerInput} multiline />
        <Pressable
          accessibilityLabel="Envoyer"
          onPress={handleSend}
          disabled={sending || draft.trim().length === 0}
          style={[styles.sendButton, (sending || draft.trim().length === 0) && { opacity: 0.5 }]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={S.white} strokeWidth={2.4}>
            <Path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  reactionsRow: { flexDirection: "row", justifyContent: "space-between", gap: 4, paddingTop: 8, borderTopWidth: 2, borderTopColor: "#F0E0CC" },
  reactionPill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, minWidth: 44, minHeight: 40, paddingHorizontal: 7, borderRadius: 20 },
  reactionPillMine: { borderWidth: 2, borderColor: S.action, backgroundColor: S.sun },
  reactionPillActive: { borderWidth: 2, borderColor: "#EAD9BD", backgroundColor: S.white },
  reactionPillEmpty: { borderWidth: 2, borderColor: "#E0CDB4", borderStyle: "dashed", opacity: 0.8 },
  reactionEmoji: { fontSize: 18, lineHeight: 20 },
  reactionCount: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
  whoReacted: { fontSize: 13, fontFamily: FONTS.bodyBold, color: S.inkSoft, paddingHorizontal: 4 },

  discussionCard: { gap: 12, padding: 16, paddingTop: 18, borderRadius: RADIUS.card, backgroundColor: S.cream, ...solidShadow() },
  discussionHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  discussionIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: S.action, alignItems: "center", justifyContent: "center" },
  discussionTitle: { flex: 1, fontFamily: FONTS.titleMedium, fontSize: 22, color: S.ink },
  discussionCount: { fontSize: 14, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },

  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  commentMetaRow: { flexDirection: "row", alignItems: "baseline", gap: 6, flexWrap: "wrap" },
  commentName: { fontSize: 15, fontFamily: FONTS.bodyHeavy, color: S.ink },
  authorTag: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, backgroundColor: S.sun },
  authorTagText: { fontSize: 11, fontFamily: FONTS.bodyHeavy, color: "#5A3A00" },
  commentWhen: { fontSize: 12, fontFamily: FONTS.bodyBold, color: "#8A6A5A" },
  commentBubble: { alignSelf: "flex-start", maxWidth: "100%", paddingVertical: 9, paddingHorizontal: 13, borderRadius: 18, borderTopLeftRadius: 4, backgroundColor: S.white },
  commentBubbleMine: { backgroundColor: S.sun },
  commentText: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.bodySemi, color: S.ink },
  rowGap: { flexDirection: "row", gap: 14 },
  actionLink: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.action },
  actionLinkMuted: { fontSize: 12, fontFamily: FONTS.bodyHeavy, color: S.inkSoft },
  editInput: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 14, backgroundColor: S.white, fontFamily: FONTS.body, fontSize: 15, color: S.ink },

  composerRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 4 },
  composerInput: { flex: 1, minHeight: 48, maxHeight: 120, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 2, borderColor: "#EAD9BD", borderRadius: 24, backgroundColor: S.white, fontFamily: FONTS.bodyBold, fontSize: 15, color: S.ink },
  sendButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: S.action, alignItems: "center", justifyContent: "center", ...solidShadow(S.actionShadow, 3) },
});
