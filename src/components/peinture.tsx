import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Path, Rect, Text as TexteSvg } from 'react-native-svg';

import { Polices, Tailles } from '@/constants/theme';
import { vibrer } from '@/lib/haptics';
import { useCouleurs } from '@/lib/theme';

const CheminAnime = Animated.createAnimatedComponent(Path);

/** Durées (ms) : la bombe peint, le mot arrive, on le laisse lire, puis la peinture s'en va */
const PEINDRE = 600;
const MOT = 520;
const TENIR = 1250;
const PARTIR = 420;

/** Les points du zigzag de la bombe, de haut en bas, débordant des deux côtés de l'écran */
function zigzag(l: number, h: number) {
  const pts: [number, number][] = [
    [l + 30, h * 0.06],
    [-30, h * 0.27],
    [l + 30, h * 0.48],
    [-30, h * 0.69],
    [l + 30, h * 0.9],
    [-30, h + 80],
  ];
  let longueur = 0;
  for (let i = 1; i < pts.length; i++) longueur += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, d: 'M' + pts.map((p) => p.join(' ')).join(' L'), longueur: Math.ceil(longueur) + 10 };
}

/** Position de la bombe le long du zigzag, pour une avancée de 0 à 1 */
function pointSur(pts: [number, number][], longueur: number, t: number) {
  'worklet';
  let reste = t * longueur;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    const seg = Math.hypot(dx, dy);
    if (reste <= seg) return { x: pts[i - 1][0] + (dx * reste) / seg, y: pts[i - 1][1] + (dy * reste) / seg };
    reste -= seg;
  }
  return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
}

/** La petite bombe de peinture qui passe devant le trait */
function Bombe() {
  const c = useCouleurs();
  return (
    <Svg width={40} height={64} viewBox="0 0 44 70">
      <Rect x={9} y={18} width={26} height={50} rx={6} fill={c.tagContour} />
      <Rect x={11} y={30} width={22} height={20} fill={c.creerFin} />
      <Rect x={15} y={8} width={14} height={12} rx={3} fill={c.tagTexte} stroke={c.tagContour} strokeWidth={2} />
      <Rect x={18} y={2} width={8} height={8} rx={2} fill={c.tagContour} />
    </Svg>
  );
}

/**
 * La peinture des moments d'action (direction street, choisie par Maxime le 1er décembre) :
 * une bombe repeint tout l'écran en orange en zigzag, un mot tagué arrive (« catch ! », « lancé ! »),
 * puis la peinture s'en va : elle s'efface (« efface », après un Catch) ou la bombe la retire trait
 * par trait (« retire », après une publication). Ne bloque pas les touches. Rien avec « Réduire les animations ».
 */
export function Peinture({ mot, sortie, onFini }: { mot: string; sortie: 'efface' | 'retire'; onFini?: () => void }) {
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const [taille, setTaille] = useState<{ l: number; h: number } | null>(null);
  const [visible, setVisible] = useState(true);
  const trace = useMemo(() => (taille ? zigzag(taille.l, taille.h) : null), [taille]);

  const peint = useSharedValue(0);
  const retire = useSharedValue(0);
  const opacite = useSharedValue(1);
  const motEchelle = useSharedValue(0);
  const bombe = useSharedValue(0);

  useEffect(() => {
    if (reduit) {
      onFini?.();
      return;
    }
    if (!trace) return;
    const courbe = Easing.bezier(0.55, 0.1, 0.35, 1);
    const fin = () => {
      setVisible(false);
      onFini?.();
    };
    peint.set(withTiming(1, { duration: PEINDRE, easing: courbe }));
    bombe.set(withTiming(1, { duration: PEINDRE, easing: courbe }));
    motEchelle.set(
      withDelay(
        PEINDRE - 80,
        withSequence(
          withSpring(1, { damping: 9, stiffness: 180 }, (ok) => {
            if (ok) runOnJS(vibrer.succes)();
          }),
          withDelay(TENIR - MOT, withTiming(sortie === 'retire' ? 0 : 1, { duration: 120 })),
        ),
      ),
    );
    const debutSortie = PEINDRE + TENIR;
    if (sortie === 'efface') {
      opacite.set(
        withDelay(debutSortie, withTiming(0, { duration: PARTIR }, (ok) => {
          if (ok) runOnJS(fin)();
        })),
      );
    } else {
      retire.set(
        withDelay(debutSortie, withTiming(1, { duration: PARTIR + 120, easing: courbe }, (ok) => {
          if (ok) runOnJS(fin)();
        })),
      );
    }
    // Lancé une seule fois, dès que la taille de l'écran est connue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trace, reduit]);

  const L = trace?.longueur ?? 1;
  // Le trait se dessine (décalage L → 0), puis, pour « retire », s'efface par son début (0 → -L)
  const propsTrait = useAnimatedProps(() => ({
    strokeDashoffset: L * (1 - peint.get()) - L * retire.get(),
  }));
  const styleCalque = useAnimatedStyle(() => ({ opacity: opacite.get() }));
  const styleMot = useAnimatedStyle(() => ({
    opacity: motEchelle.get() > 0.02 ? 1 : 0,
    transform: [{ rotate: '-8deg' }, { scale: motEchelle.get() }],
  }));
  const styleBombe = useAnimatedStyle(() => {
    if (!trace) return { opacity: 0 };
    // À l'aller elle peint ; pour « retire », elle repasse sur le même chemin
    const t = retire.get() > 0 ? retire.get() : bombe.get();
    const p = pointSur(trace.pts, trace.longueur, t);
    const active = (bombe.get() > 0 && bombe.get() < 1) || (retire.get() > 0 && retire.get() < 1);
    return { opacity: active ? 1 : 0, transform: [{ translateX: p.x - 20 }, { translateY: p.y - 50 }] };
  });

  if (reduit || !visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.calque, styleCalque]}
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        if (!taille && width > 0) setTaille({ l: width, h: height });
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {trace && taille && (
        <>
          <Svg width={taille.l} height={taille.h} style={StyleSheet.absoluteFill}>
            <CheminAnime
              d={trace.d}
              stroke={c.creerFin}
              strokeWidth={taille.h * 0.36}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={[L, L]}
              animatedProps={propsTrait}
            />
          </Svg>
          <View style={styles.centre}>
            <Animated.View style={styleMot}>
              <Svg width={taille.l} height={Tailles.motTag * 1.6}>
                <G>
                  <TexteSvg
                    x={taille.l / 2}
                    y={Tailles.motTag * 1.1}
                    textAnchor="middle"
                    fontFamily={Polices.tag}
                    fontSize={Tailles.motTag}
                    stroke={c.tagContour}
                    strokeWidth={9}
                    strokeLinejoin="round"
                    fill={c.tagContour}>
                    {mot}
                  </TexteSvg>
                  <TexteSvg
                    x={taille.l / 2}
                    y={Tailles.motTag * 1.1}
                    textAnchor="middle"
                    fontFamily={Polices.tag}
                    fontSize={Tailles.motTag}
                    fill={c.tagTexte}>
                    {mot}
                  </TexteSvg>
                </G>
              </Svg>
            </Animated.View>
          </View>
          <Animated.View style={[styles.bombe, styleBombe]}>
            <Bombe />
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  calque: { zIndex: 50, elevation: 50 },
  centre: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  bombe: { position: 'absolute', left: 0, top: 0 },
});
