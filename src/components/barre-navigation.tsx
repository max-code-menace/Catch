import type { TabTriggerSlotProps } from "expo-router/ui";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BarreNavigation as Mesures,
  Durees,
  Polices,
  Rayons,
  Ressorts,
  Tailles,
} from "@/constants/theme";
import { IconeCreer } from "@/components/icones";
import { useCouleurs, useStyles, type Palette } from "@/lib/theme";

const PressableAnime = Animated.createAnimatedComponent(Pressable);

type Icone = (props: { couleur: string; taille?: number }) => React.ReactNode;

type OngletProps = Omit<TabTriggerSlotProps, "ref"> & {
  ref?: React.Ref<any>;
  titre: string;
  Icone: Icone;
  /** Nombre affiché en pastille sur l'icône (messages non lus) */
  pastille?: number;
};

export function Onglet({
  titre,
  Icone,
  pastille = 0,
  isFocused,
  onPressIn,
  onPressOut,
  style,
  ...props
}: OngletProps) {
  const c = useCouleurs();
  const styles = useStyles(creerStyles);
  const echelle = useSharedValue(1);
  const actif = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    actif.set(withTiming(isFocused ? 1 : 0, { duration: Durees.standard }));
  }, [isFocused, actif]);

  const styleOnglet = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.get() }],
  }));
  const styleFond = useAnimatedStyle(() => ({ opacity: actif.get() }));
  const couleur = isFocused ? c.surRouge : c.texteSecondaire;

  return (
    <PressableAnime
      accessibilityRole="tab"
      accessibilityState={{ selected: !!isFocused }}
      accessibilityLabel={
        pastille > 0 ? `${titre}, ${pastille} non lus` : titre
      }
      onPressIn={(e) => {
        echelle.set(withSpring(0.96, Ressorts.snappy));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        echelle.set(withSpring(1, Ressorts.snappy));
        onPressOut?.(e);
      }}
      style={[styles.onglet, styleOnglet]}
      {...props}
    >
      <Animated.View style={[styles.fondActif, styleFond]} />
      <View>
        <Icone couleur={couleur} taille={22} />
        {pastille > 0 && (
          <View style={styles.pastille}>
            <Text maxFontSizeMultiplier={1.3} style={styles.pastilleTexte}>
              {pastille > 9 ? "9+" : pastille}
            </Text>
          </View>
        )}
      </View>
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.titre, { color: couleur }]}
      >
        {titre}
      </Text>
    </PressableAnime>
  );
}

type BoutonCreerProps = Omit<TabTriggerSlotProps, "ref"> & {
  ref?: React.Ref<any>;
};

/**
 * Bouton « + » rond, au milieu de la barre (entre Mes sessions et Messages) :
 * il dépasse un peu vers le haut pour montrer que c'est l'action principale.
 */
export function BoutonCreer({
  isFocused,
  onPressIn,
  onPressOut,
  style,
  ...props
}: BoutonCreerProps) {
  const c = useCouleurs();
  const styles = useStyles(creerStyles);
  const echelle = useSharedValue(1);
  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.get() }],
  }));

  return (
    <View style={styles.emplacementCreer} pointerEvents="box-none">
      <PressableAnime
        accessibilityRole="button"
        accessibilityLabel="Créer une session"
        accessibilityState={{ selected: !!isFocused }}
        onPressIn={(e) => {
          echelle.set(withSpring(0.94, Ressorts.snappy));
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          echelle.set(withSpring(1, Ressorts.snappy));
          onPressOut?.(e);
        }}
        style={[styles.creer, styleAnime]}
        {...props}
      >
        <IconeCreer couleur={c.surCreer} taille={26} />
      </PressableAnime>
    </View>
  );
}


/** Chemin de la barre : une pilule avec une encoche arrondie au milieu, où se loge le bouton « + ». */
function cheminBarre(largeur: number) {
  const h = Mesures.hauteur;
  const r = h / 2;
  const cx = largeur / 2;
  const demi = Mesures.encocheDemiLargeur;
  const p = Mesures.encocheProfondeur;
  const adouci = 26;
  return [
    `M ${r} 0`,
    `H ${cx - demi}`,
    `C ${cx - demi + adouci} 0, ${cx - 30} ${p}, ${cx} ${p}`,
    `C ${cx + 30} ${p}, ${cx + demi - adouci} 0, ${cx + demi} 0`,
    `H ${largeur - r}`,
    `A ${r} ${r} 0 0 1 ${largeur} ${r}`,
    `A ${r} ${r} 0 0 1 ${largeur - r} ${h}`,
    `H ${r}`,
    `A ${r} ${r} 0 0 1 0 ${r}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    "Z",
  ].join(" ");
}

/** Fond blanc de la barre (avec l'encoche), posé derrière la liste des onglets. */
export function FondBarre() {
  const c = useCouleurs();
  const styles = useStyles(creerStyles);
  const { bottom } = useSafeAreaInsets();
  const [largeur, setLargeur] = useState(0);
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      style={[
        styles.fondBarre,
        { bottom: Math.max(bottom, Mesures.margeBas) },
      ]}
    >
      {largeur > 0 && (
        <Svg width={largeur} height={Mesures.hauteur}>
          <Path
            d={cheminBarre(largeur)}
            fill={c.carte}
            stroke={c.trait}
            strokeWidth={1}
          />
        </Svg>
      )}
    </View>
  );
}

/** Style de la barre (transparente : son fond est dessiné par FondBarre), à poser sur <TabList> dans src/app/_layout.tsx. */
export function useStyleBarre() {
  const styles = useStyles(creerStyles);
  const { bottom } = useSafeAreaInsets();
  return [styles.barre, { bottom: Math.max(bottom, Mesures.margeBas) }];
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    fondBarre: {
      position: "absolute",
      left: Mesures.margeCotes,
      right: Mesures.margeCotes,
      height: Mesures.hauteur,
      // L'ombre suit la forme dessinée (encoche comprise)
      ...Platform.select<object>({
        ios: {
          shadowColor: c.encre,
          shadowOpacity: 0.14,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        },
        web: { filter: `drop-shadow(0 6px 10px ${c.encre}24)` },
        default: {},
      }),
    },
    barre: {
      position: "absolute",
      left: Mesures.margeCotes,
      right: Mesures.margeCotes,
      height: Mesures.hauteur,
      padding: 6,
      flexDirection: "row",
      alignItems: "stretch",
    },
    onglet: {
      // Chaque onglet part de la largeur de son texte (« Mes sessions » est plus long), puis le reste est partagé
      // Quatre onglets de même largeur : le « + » tombe pile au milieu
      flex: 1,
      paddingHorizontal: 0,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      borderRadius: Rayons.pilule,
    },
    pastille: {
      position: "absolute",
      top: -5,
      right: -10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: Rayons.pilule,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.rouge,
      borderWidth: 2,
      borderColor: c.carte,
    },
    pastilleTexte: {
      ...Polices.texteDemi,
      fontSize: Tailles.minuscule,
      lineHeight: 12,
      color: c.surRouge,
    },
    fondActif: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: c.rouge,
      borderRadius: Rayons.pilule,
    },
    titre: { ...Polices.texteMoyen, fontSize: Tailles.micro },
    // Place réservée au milieu de la barre ; le rond dépasse vers le haut, dans l'encoche
    emplacementCreer: {
      width: Mesures.emplacementCreer,
      height: "100%",
    },
    creer: {
      position: "absolute",
      alignSelf: "center",
      top: -(Mesures.saillieCreer + 6),
      width: Mesures.hauteurCreer,
      height: Mesures.hauteurCreer,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: Rayons.pilule,
      // Couleur unie, plus de dégradé (audit du 27 novembre)
      backgroundColor: c.creerFin,
      boxShadow: c.ombrePetite,
    },
  });
