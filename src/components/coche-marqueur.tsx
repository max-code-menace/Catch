import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

const CheminAnime = Animated.createAnimatedComponent(Path);
const LONGUEUR = 60;

/**
 * Case à cocher de la direction street (1er décembre) : une case à contour encre,
 * et quand elle est cochée, une coche orange tracée au marqueur qui déborde de la case.
 */
export function CocheMarqueur({ cochee, taille = 28 }: { cochee: boolean; taille?: number }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const trace = useSharedValue(cochee ? 1 : 0);

  useEffect(() => {
    trace.set(cochee ? (reduit ? 1 : withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) })) : 0);
  }, [cochee, reduit, trace]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: LONGUEUR * (1 - trace.get()) }));

  return (
    <View style={[styles.case, { width: taille, height: taille, borderRadius: taille * 0.28 }]}>
      <Svg
        width={taille * 1.4}
        height={taille * 1.4}
        viewBox="0 0 42 42"
        style={{ position: 'absolute', left: -taille * 0.15, top: -taille * 0.38 }}
        pointerEvents="none">
        <CheminAnime
          d="M7 22 L17 32 L38 4"
          stroke={c.creerFin}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={[LONGUEUR, LONGUEUR]}
          animatedProps={props}
        />
      </Svg>
    </View>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    case: { borderWidth: 2.5, borderColor: c.encre, backgroundColor: c.carte, overflow: 'visible' },
  });
