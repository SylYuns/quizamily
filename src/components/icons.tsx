// Petites icônes vectorielles (étoile, crayon, avertissement, chevrons, croix), remplaçant les
// glyphes en caractères utilisés jusqu'ici (★, ✎, ⚠, ‹, ›, ✕). Dessinées en react-native-svg
// (déjà utilisé pour l'emblème de la famille, src/components/logo-symbol.tsx) plutôt que par une
// police d'icônes : rendu identique web/iOS/Android, aucune dépendance supplémentaire. Tracés
// repris du jeu d'icônes Material (licence Apache 2.0), viewBox 24x24.
import { Path, Svg } from "react-native-svg";

export type IconName = "star" | "pencil" | "warning" | "chevron-left" | "chevron-right" | "close" | "chat";

const PATHS: Record<IconName, string> = {
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  pencil:
    "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  warning: "M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z",
  "chevron-left": "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  "chevron-right": "M8.59 16.59L10 18l6-6-6-6-1.41 1.41L13.17 12z",
  close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  chat: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z",
};

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} fill={color} />
    </Svg>
  );
}
