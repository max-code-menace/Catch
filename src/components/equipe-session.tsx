import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';

import { Bouton } from '@/components/bouton';
import { IconeInviter } from '@/components/icones';
import { Polices, Rayons, Tailles } from '@/constants/theme';
import type { Session } from '@/donnees/sessions';
import { estEnDirect, placesLibres } from '@/lib/formats';
import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

/** Tu annules ta participation : ton rond quitte l'équipe et tombe (direction street, 1er décembre) */
const ToiQuiTombe = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }] },
  30: { opacity: 1, transform: [{ translateY: -10 }, { rotate: '0deg' }] },
  100: { opacity: 0, transform: [{ translateY: 120 }, { rotate: '35deg' }] },
}).duration(700);

/** Au-delà, la dernière case affiche « +N » : la grille reste sur 3 lignes. */
const CASES_MAX = 15;

/**
 * L'équipe d'une session : un rond par joueur inscrit (« Toi » en rouge) et un rond en pointillés
 * par place libre, pour voir d'un coup d'œil qui vient et ce qui reste à remplir.
 */
export function EquipeSession({
  session,
  onInviter,
  onEcrire,
}: {
  session: Session;
  onInviter?: () => void;
  /** Toucher un joueur (pas soi-même) lui écrit en privé. Sans cette fonction, les ronds ne réagissent pas. */
  onEcrire?: (id: string, prenom: string) => void;
}) {
  const c = useCouleurs();
  const styles = useStyles(creerStyles);
  const teintes = [c.avatar1, c.avatar2, c.avatar3, c.avatar4];
  const libres = placesLibres(session);
  const nombre = session.inscrits.length;

  // Les cases : les inscrits puis les places libres, coupées à CASES_MAX avec un « +N » à la fin
  const cases: ({ type: 'joueur'; nom: string; id: string | undefined } | { type: 'libre' })[] = [
    ...session.inscrits.map((nom, i) => ({ type: 'joueur' as const, nom, id: session.idsInscrits[i] })),
    ...Array.from({ length: libres }, () => ({ type: 'libre' as const })),
  ];
  const coupees = cases.length > CASES_MAX ? cases.slice(0, CASES_MAX - 1) : cases;
  const reste = cases.length - coupees.length;

  const resume = libres === 0 ? 'Complet' : libres === 1 ? '1 place à remplir' : `${libres} places à remplir`;

  return (
    <View style={styles.carte}>
      <View style={styles.entete}>
        <Text accessibilityRole="header" style={styles.titre}>
          L’équipe
        </Text>
        <Text style={styles.compte}>
          {nombre} {estEnDirect(session) ? 'jouent' : nombre === 1 ? 'inscrit' : 'inscrits'} sur {session.joueurs}
        </Text>
      </View>

      <View
        style={styles.grille}
        accessible={!onEcrire}
        accessibilityLabel={onEcrire ? undefined : `${session.inscrits.join(', ')}. ${resume}.`}>
        {coupees.map((une, i) => {
          if (une.type === 'libre') return <View key={'libre' + i} style={[styles.rond, styles.libre]} />;
          const moi = une.nom === 'Toi';
          const rond = (presse: boolean) => (
            <View
              style={[
                styles.rond,
                { backgroundColor: moi ? c.rouge : teintes[i % teintes.length] },
                presse && styles.presse,
              ]}>
              <Text
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
                style={[styles.initiales, moi && { color: c.surRouge }]}>
                {une.nom}
              </Text>
            </View>
          );
          const id = une.id;
          // Clés stables : quand « Toi » disparaît, c'est bien ton rond qui tombe
          if (moi) return <Animated.View key="toi" exiting={ToiQuiTombe}>{rond(false)}</Animated.View>;
          if (!onEcrire || !id) return <View key={id ?? une.nom + i}>{rond(false)}</View>;
          // Dans la vue des sessions, seules les deux premières lettres du prénom sont connues
          const prenom = i === 0 ? session.organisateur : une.nom;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`${prenom}. Lui écrire en privé`}
              onPress={() => onEcrire(id, prenom)}>
              {({ pressed }) => rond(pressed)}
            </Pressable>
          );
        })}
        {reste > 0 && (
          <View style={[styles.rond, { backgroundColor: c.beige }]}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.initiales, { color: c.encre }]}>
              +{reste}
            </Text>
          </View>
        )}
      </View>
      {onEcrire && nombre > 1 && <Text style={styles.astuce}>Touche un joueur pour lui écrire en privé</Text>}

      <View style={styles.pied}>
        <Text style={[styles.resume, libres === 0 && { color: c.texteSecondaire }]}>{resume}</Text>
        {libres > 0 && onInviter && (
          <Bouton titre="Inviter" variante="secondaire" Icone={IconeInviter} onPress={onInviter} style={styles.inviter} />
        )}
      </View>
    </View>
  );
}

const TAILLE_ROND = 48;

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    carte: {
      gap: 14,
      padding: 16,
      backgroundColor: c.carte,
      borderRadius: Rayons.carte,
      borderWidth: 1,
      borderColor: c.trait,
    },
    entete: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    titre: { fontFamily: Polices.titre, fontSize: Tailles.sousTitre, color: c.encre },
    compte: { ...Polices.texte, fontSize: Tailles.aide, color: c.texteSecondaire },
    grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    rond: {
      width: TAILLE_ROND,
      height: TAILLE_ROND,
      borderRadius: TAILLE_ROND / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    presse: { opacity: 0.6 },
    astuce: { ...Polices.texte, fontSize: Tailles.aide, color: c.texteSecondaire, marginTop: -4 },
    libre: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.rougeBordure },
    initiales: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.surAvatar },
    pied: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
    resume: { flex: 1, ...Polices.texteDemi, fontSize: Tailles.courant, color: c.rougeTexte },
    inviter: { paddingHorizontal: 16 },
  });
