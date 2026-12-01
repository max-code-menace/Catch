import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Polices, Rayons, Tailles } from '@/constants/theme';
import { brancherEffets, type Effet } from '@/lib/effets';
import { vibrer } from '@/lib/haptics';
import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

const CheminAnime = Animated.createAnimatedComponent(Path);
const LONGUEUR_BARRE = 120;

/** « Viens jouer ! » part du bas de l'écran et s'envole vers le coin en haut à droite */
function BulleQuiSenvole({ onFini }: { onFini: () => void }) {
  const styles = useStyles(creerStyles);
  const { bottom } = useSafeAreaInsets();
  const p = useSharedValue(0);

  useEffect(() => {
    p.set(
      withTiming(1, { duration: 950, easing: Easing.bezier(0.5, 0, 0.8, 0.4) }, (ok) => {
        if (ok) runOnJS(onFini)();
      }),
    );
  }, [onFini, p]);

  const style = useAnimatedStyle(() => {
    const t = p.get();
    // Un petit gonflement, puis le départ
    const gonfle = t < 0.3 ? 1 + 0.08 * (t / 0.3) : 1.08 - 0.5 * ((t - 0.3) / 0.7);
    const depart = Math.max(0, (t - 0.3) / 0.7);
    return {
      opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15,
      transform: [{ translateX: 150 * depart }, { translateY: -460 * depart }, { rotate: `${18 * depart}deg` }, { scale: gonfle }],
    };
  });

  return (
    <View pointerEvents="none" style={[styles.bulleCadre, { bottom: bottom + 120 }]}>
      <Animated.View style={[styles.bulle, style]}>
        <Text maxFontSizeMultiplier={1.3} style={styles.bulleTexte}>
          Viens jouer !
        </Text>
      </Animated.View>
    </View>
  );
}

/** Le mot de l'action barré d'un trait orange, puis « pas de réseau » écrit au marqueur */
function ErreurBarree({ mot, texte, onFini }: { mot: string; texte: string; onFini: () => void }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const reduit = useReducedMotion();
  const barre = useSharedValue(reduit ? 1 : 0);
  const ecrit = useSharedValue(reduit ? 1 : 0);
  const secousse = useSharedValue(0);

  useEffect(() => {
    vibrer.erreur();
    AccessibilityInfo.announceForAccessibility(`Pas de réseau. ${texte}`);
    if (!reduit) {
      barre.set(withDelay(150, withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) })));
      ecrit.set(withDelay(450, withTiming(1, { duration: 220 })));
      secousse.set(withDelay(150, withSequence(withTiming(-1, { duration: 60 }), withTiming(1, { duration: 60 }), withTiming(0, { duration: 60 }))));
    }
    const minuteur = setTimeout(onFini, 3200);
    return () => clearTimeout(minuteur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const propsBarre = useAnimatedProps(() => ({ strokeDashoffset: LONGUEUR_BARRE * (1 - barre.get()) }));
  const styleEcrit = useAnimatedStyle(() => ({ opacity: ecrit.get(), transform: [{ rotate: '-4deg' }, { translateY: 6 * (1 - ecrit.get()) }] }));
  const styleCarte = useAnimatedStyle(() => ({ transform: [{ translateX: 4 * secousse.get() }] }));

  return (
    <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.voile}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onFini} style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.carte, styleCarte]} pointerEvents="none">
        <View>
          <Text maxFontSizeMultiplier={1.3} style={styles.mot}>
            {mot}
          </Text>
          <Svg width="100%" height={16} viewBox="0 0 100 14" preserveAspectRatio="none" style={styles.barre}>
            <CheminAnime
              d="M2 9 C30 4 70 8 98 5"
              stroke={c.creerFin}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={[LONGUEUR_BARRE, LONGUEUR_BARRE]}
              animatedProps={propsBarre}
            />
          </Svg>
        </View>
        <Animated.Text maxFontSizeMultiplier={1.3} style={[styles.pasDeReseau, styleEcrit]}>
          pas de réseau
        </Animated.Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.texte}>
          {texte}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Calque posé une fois dans la racine de l'app : il dessine les effets demandés par lib/effets.ts */
export function CalqueEffets() {
  const [effets, setEffets] = useState<Effet[]>([]);

  useEffect(
    () =>
      brancherEffets((effet) =>
        // Une seule erreur à la fois ; les bulles peuvent se suivre
        setEffets((avant) => [...avant.filter((e) => effet.type !== 'erreur' || e.type !== 'erreur'), effet]),
      ),
    [],
  );

  const retirer = (cle: number) => setEffets((avant) => avant.filter((e) => e.cle !== cle));

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {effets.map((e) =>
        e.type === 'bulle' ? (
          <BulleQuiSenvole key={e.cle} onFini={() => retirer(e.cle)} />
        ) : (
          <ErreurBarree key={e.cle} mot={e.mot} texte={e.texte} onFini={() => retirer(e.cle)} />
        ),
      )}
    </View>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    bulleCadre: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    bulle: {
      backgroundColor: c.creerFin,
      borderRadius: 18,
      borderBottomRightRadius: 4,
      paddingVertical: 10,
      paddingHorizontal: 16,
      boxShadow: c.ombreFlottante,
    },
    bulleTexte: { ...Polices.texteDemi, fontSize: Tailles.texte, color: c.surRouge },
    voile: {
      ...StyleSheet.absoluteFill,
      backgroundColor: c.voile,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
    },
    carte: {
      backgroundColor: c.carte,
      borderRadius: Rayons.carte,
      paddingVertical: 20,
      paddingHorizontal: 24,
      alignItems: 'center',
      gap: 6,
      boxShadow: c.ombreForte,
    },
    mot: { fontFamily: Polices.titre, fontSize: Tailles.titreEcran, color: c.encre, textAlign: 'center' },
    barre: { position: 'absolute', left: -6, right: -6, top: '50%', marginTop: -8 },
    pasDeReseau: { fontFamily: Polices.marqueur, fontSize: Tailles.sousTitre, color: c.creerFin },
    texte: { ...Polices.texte, fontSize: Tailles.aide, color: c.texteSecondaire, textAlign: 'center' },
  });
