import { useWindowDimensions } from 'react-native';

/**
 * Points de rupture de l'app (en dp) :
 *  - compact : téléphone, ou petite tablette en portrait (< 700) → une colonne, boutons sous le texte ;
 *  - wide    : tablette en paysage (≥ 1000) → colonnes côte à côte.
 * Recalculé à chaque rotation de l'écran.
 */
export function useLayout() {
  const { width } = useWindowDimensions();
  return { width, compact: width < 700, wide: width >= 1000 };
}
