import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Polices, Tailles } from '@/constants/theme';
import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

const CheminAnime = Animated.createAnimatedComponent(Path);
const LONGUEUR_FLECHE = 80;
const TAILLE_ONDE = 44;

/** Un anneau orange qui s'éloigne de la session et disparaît */
function Onde({ delai }: { delai: number }) {
  const styles = useStyles(creerStyles);
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delai, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) })));
  }, [delai, p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.get() === 0 ? 0 : 0.9 * (1 - p.get()),
    transform: [{ scale: 1 + 3.2 * p.get() }],
  }));
  return <Animated.View style={[styles.onde, style]} />;
}

/**
 * Juste après la publication (direction street, 1er décembre) : la carte est centrée sur la nouvelle session,
 * deux ondes de peinture partent d'elle et « ici ! » est écrit au marqueur avec une flèche.
 * Posé au centre de l'écran, par-dessus la carte, sans bloquer les touches.
 */
export function IciPubliee() {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const mot = useSharedValue(reduit ? 1 : 0);
  const fleche = useSharedValue(reduit ? 1 : 0);
  // Reste le temps de repérer la session, puis laisse la carte tranquille
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const minuteur = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(minuteur);
  }, []);

  useEffect(() => {
    if (reduit) return;
    mot.set(withDelay(250, withSpring(1, { damping: 10, stiffness: 160 })));
    fleche.set(withDelay(400, withTiming(1, { duration: 320 })));
  }, [fleche, mot, reduit]);

  const styleMot = useAnimatedStyle(() => ({ opacity: Math.min(1, mot.get() * 2), transform: [{ rotate: '-8deg' }, { scale: 0.6 + 0.4 * mot.get() }] }));
  const propsFleche = useAnimatedProps(() => ({ strokeDashoffset: LONGUEUR_FLECHE * (1 - fleche.get()) }));

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.centre} accessibilityLiveRegion="polite" accessibilityLabel="Ta session est ici">
      {!reduit && (
        <>
          <Onde delai={0} />
          <Onde delai={260} />
        </>
      )}
      <View style={styles.ancre}>
        <Animated.View style={[styles.mot, styleMot]}>
          <Text maxFontSizeMultiplier={1.3} style={styles.ici}>
            ici !
          </Text>
        </Animated.View>
        <Svg width={60} height={60} viewBox="0 0 60 60" style={styles.fleche}>
          <CheminAnime
            d="M44 6 C42 24 32 36 16 44 M16 44 L30 46 M16 44 L21 31"
            stroke={c.encre}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={[LONGUEUR_FLECHE, LONGUEUR_FLECHE]}
            animatedProps={propsFleche}
          />
        </Svg>
      </View>
    </View>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    centre: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
    onde: {
      position: 'absolute',
      width: TAILLE_ONDE,
      height: TAILLE_ONDE,
      borderRadius: TAILLE_ONDE / 2,
      borderWidth: 4,
      borderColor: c.creerFin,
    },
    // La flèche part d'en haut à droite et finit au bord de la pastille
    ancre: { position: 'absolute', width: 0, height: 0 },
    fleche: { position: 'absolute', left: 14, top: -84 },
    mot: { position: 'absolute', left: 40, top: -128, width: 120 },
    ici: {
      fontFamily: Polices.marqueur,
      fontSize: Tailles.titreEcran,
      color: c.encre,
      textShadowColor: c.fond,
      textShadowRadius: 6,
    },
  });
