// Volet générique qui monte du bas de l'écran sur un fond assombri (docs/maquettes/soleil/,
// repris pour « Donner mon avis » — servira aussi aux futurs volets Réglages/Retirer). Ferme en
// touchant le fond ; le contenu gère ses propres boutons (pas de bouton de fermeture imposé).
// Modal plutôt qu'une simple View en position absolue : posé depuis un menu déjà imbriqué
// (emblème de la famille, choix de famille…), une position absolue resterait cantonnée aux
// dimensions de ce petit bouton (position "relative" par défaut en React Native) au lieu de
// couvrir l'écran entier.
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { RADIUS, S } from "@/constants/soleil";

export function BottomSheet(props: { visible: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={props.visible} transparent animationType="fade" onRequestClose={props.onClose}>
      <View style={styles.root}>
        <Pressable style={styles.scrim} onPress={props.onClose} accessibilityLabel="Fermer" />
        <View style={styles.panel}>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {props.children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(59,31,20,0.45)" },
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "85%",
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    backgroundColor: S.cream,
    boxShadow: "0px -6px 24px rgba(94,38,11,0.22)",
  },
  handle: { alignSelf: "center", width: 44, height: 5, marginTop: 10, marginBottom: 4, borderRadius: 3, backgroundColor: "#E3C9B0" },
  content: { paddingHorizontal: 18, paddingBottom: 26, paddingTop: 6, gap: 12 },
});
