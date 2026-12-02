// Profil : la carte de joueur (finition 3 choisie par Maxime le 26 novembre, maquettes
// https://claude.ai/artifact/EKi9mpqNJWqrBcJmPZTAQD). En haut, une carte orange comme l'en-tête d'une session :
// son rond, son prénom, « Joue au foot, au padel… » et l'interrupteur « Dispo ce soir ? ». Elle reste en haut et
// se replie en une ligne en défilant. Dessous, une seule page : la question du moment, les potes, les Catchs en
// photos, les sports. Plus d'« À venir » : c'est l'onglet Mes sessions.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/bouton';
import { Chargement } from '@/components/chargement';
import { Aide, Ecran } from '@/components/ecran';
import { IconeChevron, IconeMenu, IconePhoto, IconeProfil, IconeVerifie } from '@/components/icones';
import { SITE } from '@/constants/liens';
import { BarreNavigation, Espaces, Polices, RESERVE_BAS, Rayons, Tailles } from '@/constants/theme';
import { ImagesSports } from '@/donnees/images-sports';
import type { Sport } from '@/donnees/pictos';
import { NOM_ZONE } from '@/donnees/sessions';
import { ficheSport } from '@/donnees/sports';
import { choisir, prevenir } from '@/lib/alerte';
import { useCompte, type Compte } from '@/lib/compte';
import { quand } from '@/lib/formats';
import { vibrer } from '@/lib/haptics';
import { useHistorique } from '@/lib/historique';
import { useMesSports } from '@/lib/mes-sports';
import { optionsJoueur, ouvrirJoueur } from '@/lib/options-joueur';
import { usePhoto } from '@/lib/photo';
import { repondre, usePotes, type Pote } from '@/lib/potes';
import {
  accorder,
  dateAvecJour,
  initiale,
  modeleDepuisTrace,
  separerTraces,
  sportsDuProfil,
  texteAvec,
  type Trace,
} from '@/lib/profil';
import { lireArrivees } from '@/lib/messages';
import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

/** Hauteur de la carte de joueur une fois repliée (rond de 36, marges comprises, sans la zone du haut de l'écran) */
const HAUTEUR_REPLIEE = 54;

function inviterDesAmis() {
  const texte = 'Viens faire du sport avec moi sur Catch :';
  Share.share(Platform.OS === 'ios' ? { message: texte, url: SITE } : { message: `${texte} ${SITE}` }).catch(
    () => {},
  );
}

/** « Lu », « Sa » : les deux premières lettres du prénom */
function deuxLettres(prenom: string) {
  const net = prenom.trim();
  return net ? net.charAt(0).toUpperCase() + net.slice(1, 2).toLowerCase() : '?';
}

/** Les trois traits : réglages, aide, compte */
function BoutonMenu() {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Réglages"
      onPress={() => router.push('/reglages')}
      hitSlop={8}
      style={({ pressed }) => [styles.menu, pressed && { backgroundColor: c.trait }]}>
      <IconeMenu couleur={c.encre} taille={22} />
    </Pressable>
  );
}

/** Son rond : sa photo, sinon l'initiale. Remplit son conteneur ; la lettre rétrécit avec le défilement. */
function MonRond({ prenom, progres }: { prenom: string | null; progres?: SharedValue<number> }) {
  const styles = useStyles(creerStyles);
  const { photo } = usePhoto();
  const styleLettre = useAnimatedStyle(() => ({
    fontSize: interpolate(progres?.get() ?? 0, [0, 1], [Tailles.titreEcran, Tailles.accent]),
  }));
  return (
    <View
      style={[styles.monRond, photo && styles.monRondPhoto]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {photo ? (
        <Image source={{ uri: photo }} style={styles.photo} accessibilityIgnoresInvertColors />
      ) : (
        <Animated.Text style={[styles.monRondLettre, styleLettre]} maxFontSizeMultiplier={1}>
          {initiale(prenom) || '?'}
        </Animated.Text>
      )}
    </View>
  );
}

/** Le grand rond de l'en-tête : le toucher pour mettre, changer ou retirer sa photo */
function RondAvecPhoto({ prenom, progres }: { prenom: string | null; progres: SharedValue<number> }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const { photo, envoi, choisir: choisirPhoto, retirer } = usePhoto();

  async function prendre(source: 'appareil' | 'galerie') {
    const resultat = await choisirPhoto(source);
    if (resultat === 'ok') vibrer.succes();
    if (resultat === 'erreur') {
      vibrer.erreur();
      prevenir('Photo pas envoyée', 'Pas de réseau. Réessaie.');
    }
  }

  function ouvrir() {
    vibrer.selection();
    choisir({
      titre: 'Une photo de ton visage aide les autres à te reconnaître au terrain.',
      couleur: c.rouge,
      options: [
        { texte: 'Prendre une photo', onPress: () => prendre('appareil') },
        { texte: 'Choisir dans mes photos', onPress: () => prendre('galerie') },
        ...(photo
          ? [
              {
                texte: 'Retirer ma photo',
                destructif: true,
                onPress: async () => {
                  if (!(await retirer())) prevenir('Pas de réseau', 'Ta photo n’a pas été retirée. Réessaie.');
                },
              },
            ]
          : []),
      ],
    });
  }

  const styleBadge = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, progres.get() * 2) }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={photo ? 'Changer ma photo' : 'Ajouter une photo'}
      onPress={ouvrir}
      disabled={envoi}
      style={({ pressed }) => [styles.rondAvecPhoto, (pressed || envoi) && styles.presse]}>
      <MonRond prenom={prenom} progres={progres} />
      {!photo && (
        <Animated.View style={[styles.badgePhoto, styleBadge]}>
          <IconePhoto couleur={c.surEncre} taille={13} />
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Rond d'un pote : sa photo ou ses deux premières lettres, entouré de rouge s'il est dispo ce soir */
function RondPote({ prenom, index, dispo = false, photo }: { prenom: string; index: number; dispo?: boolean; photo?: string | null }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const fond = [c.avatar1, c.avatar2, c.avatar3, c.avatar4][index % 4];
  return (
    <View style={[styles.anneauPote, dispo && styles.anneauDispo]}>
      <View style={[styles.rondPote, { backgroundColor: fond }]}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} accessibilityIgnoresInvertColors />
        ) : (
          <Text style={styles.rondPoteTexte} maxFontSizeMultiplier={1}>
            {deuxLettres(prenom)}
          </Text>
        )}
      </View>
    </View>
  );
}

/** « Joue au foot, au padel et au basket » */
function phraseSports(sports: Sport[]) {
  if (sports.length === 0) return 'Choisis tes sports pour commencer';
  const noms = sports.slice(0, 3).map((s) => `au ${(ficheSport(s).nomTuile ?? ficheSport(s).nom).toLowerCase()}`);
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : noms[0];
  return `Joue ${liste}${sports.length > 3 ? '…' : ''}`;
}

/** Partie de la carte qui se referme en douceur : sa hauteur et sa transparence suivent le défilement */
function Repliable({ progres, children }: { progres: SharedValue<number>; children: React.ReactNode }) {
  const naturelle = useSharedValue(-1);
  const style = useAnimatedStyle(() => {
    const h = naturelle.get();
    if (h < 0) return {};
    const p = progres.get();
    return { height: h * (1 - p), opacity: Math.max(0, 1 - p * 2.2), overflow: 'hidden' as const };
  });
  return (
    <Animated.View style={style}>
      <View onLayout={(e) => naturelle.set(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

/**
 * La carte de joueur (finition 3 choisie par Maxime le 26 novembre) : orange comme l'en-tête d'une session,
 * son rond, son prénom, les sports qu'il joue et l'interrupteur « Dispo ce soir ? ». Elle reste en haut et
 * se replie en une ligne, au rythme du doigt : `progres` va de 0 (ouverte) à 1 (repliée).
 */
function CarteJoueur({
  compte,
  sports,
  dispo,
  onDispo,
  progres,
  onMesure,
}: {
  compte: Compte;
  sports: Sport[];
  dispo: boolean;
  onDispo: () => void;
  progres: SharedValue<number>;
  onMesure: (hauteur: number) => void;
}) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const { top } = useSafeAreaInsets();
  const styleCarte = useAnimatedStyle(() => ({
    paddingTop: top + interpolate(progres.get(), [0, 1], [14, 8]),
    paddingBottom: interpolate(progres.get(), [0, 1], [16, 10]),
  }));
  const styleRond = useAnimatedStyle(() => {
    const t = interpolate(progres.get(), [0, 1], [58, 36]);
    return { width: t, height: t };
  });
  const stylePrenom = useAnimatedStyle(() => ({
    fontSize: interpolate(progres.get(), [0, 1], [Tailles.titreSession, Tailles.accent]),
  }));
  const styleDispoMini = useAnimatedStyle(() => ({
    opacity: Math.max(0, progres.get() * 3 - 2),
    maxWidth: 150 * progres.get(),
    paddingHorizontal: 10 * progres.get(),
  }));
  return (
    <Animated.View
      style={[styles.carteJoueur, styleCarte]}
      // On ne retient la hauteur que carte ouverte : c'est elle qui réserve la place en haut de la page
      onLayout={(e) => progres.get() < 0.01 && onMesure(e.nativeEvent.layout.height)}>
      <View style={styles.identite}>
        <Animated.View style={styleRond}>
          <RondAvecPhoto prenom={compte.prenom} progres={progres} />
        </Animated.View>
        <View style={styles.identiteTextes}>
          <Animated.Text accessibilityRole="header" style={[styles.prenom, stylePrenom]} numberOfLines={1}>
            {compte.prenom ?? 'Profil'}
          </Animated.Text>
          <Repliable progres={progres}>
            <View style={styles.verifie}>
              {compte.verifiePar && <IconeVerifie couleur={c.surCreer} taille={15} />}
              <Text style={styles.verifieTexte} numberOfLines={1}>
                {compte.verifiePar ? `Vérifié · ${NOM_ZONE}` : NOM_ZONE}
              </Text>
            </View>
          </Repliable>
        </View>
        {dispo && (
          <Animated.View style={[styles.dispoMini, styleDispoMini]}>
            <Text style={styles.dispoMiniTexte} maxFontSizeMultiplier={1.3} numberOfLines={1}>
              Dispo ce soir
            </Text>
          </Animated.View>
        )}
        <BoutonMenu />
      </View>
      <Repliable progres={progres}>
        <View style={styles.sousIdentite}>
          <Pressable onPress={() => router.push('/mes-sports')} accessibilityRole="button" accessibilityHint="Choisir mes sports">
            <Text style={styles.joue}>{phraseSports(sports)}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Dispo ce soir"
            accessibilityHint="Tes potes le voient jusqu’à minuit"
            accessibilityState={{ checked: dispo }}
            onPress={onDispo}
            style={({ pressed }) => [styles.interrupteur, dispo && styles.interrupteurActif, pressed && styles.presse]}>
            <Text style={[styles.interrupteurTexte, dispo && styles.interrupteurTexteActif]} maxFontSizeMultiplier={1.3}>
              {dispo ? 'Dispo ce soir' : 'Dispo ce soir ?'}
            </Text>
            <View style={[styles.glissiere, dispo && styles.glissiereActive]}>
              <View style={[styles.bouleGlissiere, dispo && styles.bouleGlissiereActive]} />
            </View>
          </Pressable>
        </View>
      </Repliable>
    </Animated.View>
  );
}

/** « Tu rejouerais avec qui ? » : on coche les joueurs ici même, sans changer d'écran */
function QuestionRejouer({ donnees }: { donnees: ReturnType<typeof usePotes> }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const [coches, setCoches] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [merci, setMerci] = useState<string | null>(null);
  const q = donnees.question;
  if (merci !== null) {
    return (
      <View style={styles.carte}>
        <Text style={styles.titreQuestion}>Merci !</Text>
        <Text style={styles.aide}>{merci}</Text>
      </View>
    );
  }
  if (!q) return null;
  const teintes = [c.avatar1, c.avatar2, c.avatar3, c.avatar4];

  async function valider() {
    if (!q) return;
    setEnvoi(true);
    const nouveaux = await repondre(q.sessionId, coches);
    setEnvoi(false);
    if (nouveaux === null) {
      vibrer.erreur();
      prevenir('Pas de réseau', 'Ta réponse n’est pas partie. Réessaie.');
      return;
    }
    vibrer.succes();
    setMerci(
      nouveaux.length
        ? `Toi et ${nouveaux.map((p) => p.prenom).join(', ')}, vous êtes potes maintenant.`
        : 'C’est noté.',
    );
    donnees.recharger();
  }

  return (
    <View style={styles.carte}>
      <View>
        <Text style={styles.titreQuestion}>Tu rejouerais avec qui ?</Text>
        <Text style={styles.aide} numberOfLines={1}>
          {q.titre} · {q.lieu}
        </Text>
      </View>
      <View style={styles.choixJoueurs}>
        {q.joueurs.map((j, i) => {
          const coche = coches.includes(j.id);
          return (
            <Pressable
              key={j.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: coche }}
              accessibilityLabel={j.prenom}
              onPress={() => {
                vibrer.selection();
                setCoches((avant) => (coche ? avant.filter((x) => x !== j.id) : [...avant, j.id]));
              }}
              style={[styles.choixJoueur, coche && styles.choixJoueurCoche]}>
              <View style={[styles.miniRond, { backgroundColor: teintes[i % 4] }]}>
                <Text style={styles.miniRondTexte} maxFontSizeMultiplier={1}>
                  {initiale(j.prenom)}
                </Text>
              </View>
              <Text style={[styles.choixJoueurTexte, coche && styles.choixJoueurTexteCoche]} maxFontSizeMultiplier={1.3}>
                {j.prenom}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.boutonGauche}>
        <Bouton titre={coches.length ? 'C’est bon' : 'Personne cette fois'} variante={coches.length ? undefined : 'secondaire'} attente={envoi} onPress={valider} />
      </View>
    </View>
  );
}

/** Mes potes : un rond chacun, entouré de rouge s'il est dispo ce soir ; puis ce qu'ils jouent cette semaine */
function BlocPotes({ donnees }: { donnees: ReturnType<typeof usePotes> }) {
  const styles = useStyles(creerStyles);
  const { potes, semaine: sessions } = donnees;
  if (potes.length === 0) {
    return (
      <View style={styles.bloc}>
        <Text style={styles.titreBloc}>Mes potes</Text>
        <View style={styles.vide}>
          <Text style={styles.titreVide}>Pas encore de potes</Text>
          <Text style={styles.aideCentree}>Après une session, dis avec qui tu rejouerais. Si c’est réciproque, vous devenez potes.</Text>
          <Bouton titre="Inviter des amis" variante="secondaire" onPress={inviterDesAmis} />
        </View>
      </View>
    );
  }
  const aVenir = [...sessions].sort((a, b) => a.debut.getTime() - b.debut.getTime()).slice(0, 3);
  return (
    <View style={styles.bloc}>
      <Text style={styles.titreBloc}>Mes potes · {potes.length}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ronds}>
        {potes.map((p, i) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${p.prenom}${p.dispo ? ', dispo ce soir' : ''}. Voir son profil`}
            accessibilityHint="Appui long pour signaler"
            accessibilityActions={[{ name: 'longpress', label: 'Plus d’options' }]}
            onAccessibilityAction={() => optionsPote(p)}
            onPress={() => ouvrirJoueur(p.id, p.prenom)}
            onLongPress={() => optionsPote(p)}
            style={styles.rondAvecNom}>
            <RondPote prenom={p.prenom} index={i} dispo={p.dispo} photo={p.photo} />
            <Text style={styles.nomRond} numberOfLines={1}>
              {p.prenom}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {aVenir.map((s) => {
        const pote = potes.find((p) => p.id === s.poteId);
        return (
          <Pressable
            key={`${s.poteId}:${s.sessionId}`}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.sessionId } })}
            style={({ pressed }) => [styles.ligneSession, pressed && styles.presse]}>
            <Image source={ImagesSports[s.sport]} style={styles.vignette} resizeMode="cover" />
            <View style={styles.flex}>
              <Text style={styles.quandPote} numberOfLines={1}>
                {quand(s.debut)}
              </Text>
              <Text style={styles.ligneTitre} numberOfLines={1}>
                {s.titre} · {s.lieu}
              </Text>
              <Text style={styles.aide} numberOfLines={1}>
                {pote?.prenom ?? 'Un pote'} {s.organise ? 'organise' : 'y va'}
                {s.jYSuis ? ' · tu y vas aussi' : s.inscrits >= s.joueurs ? ' · complet' : ` · ${accorder(s.joueurs - s.inscrits, 'place', 'places')}`}
              </Text>
            </View>
            <IconeChevronSecondaire />
          </Pressable>
        );
      })}
    </View>
  );
}

function IconeChevronSecondaire() {
  const c = useCouleurs();
  return <IconeChevron couleur={c.texteSecondaire} taille={20} />;
}

/** « Ton dernier Catch » : la dernière session jouée, avec qui, et de quoi la relancer d'un toucher */
function BlocDernierCatch({ derniere, etat, moi }: { derniere: Trace | undefined; etat: string; moi: string }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const [prenoms, setPrenoms] = useState<string[]>([]);
  const idDerniere = derniere?.id;

  useEffect(() => {
    if (!idDerniere) return;
    let actif = true;
    lireArrivees(idDerniere).then((lues) => {
      if (actif) setPrenoms((lues ?? []).filter((a) => a.joueurId !== moi).map((a) => a.prenom));
    });
    return () => {
      actif = false;
    };
  }, [idDerniere, moi]);

  const modele = derniere ? modeleDepuisTrace(derniere) : null;
  const avec = texteAvec(prenoms);

  function relancer() {
    if (!modele) return;
    vibrer.selection();
    router.navigate({ pathname: '/creer', params: { modele: JSON.stringify(modele) } });
  }

  return (
    <View style={styles.bloc}>
      <Text style={styles.titreBloc}>Ton dernier Catch</Text>
      {!derniere ? (
        etat === 'chargement' ? (
          <Chargement />
        ) : (
          <View style={styles.vide}>
            <Text style={styles.titreVide}>{etat === 'erreur' ? 'Pas de réseau' : 'Ton premier Catch t’attend'}</Text>
            {etat === 'erreur' && <Text style={styles.aideCentree}>Ton dernier Catch s’affichera dès que ça revient.</Text>}
            {etat !== 'erreur' && <Bouton titre="Voir la carte" onPress={() => router.navigate('/')} />}
          </View>
        )
      ) : (
        <View style={styles.dernier} accessible accessibilityLabel={`${derniere.titre}, ${dateAvecJour(derniere.debut)}, ${derniere.lieu}${avec ? `, ${avec}` : ''}`}>
          <View style={styles.photoDernier}>
            <Image source={ImagesSports[derniere.sport]} style={styles.photoDernierImage} resizeMode="cover" />
            <View style={styles.dateDernier}>
              <Text style={styles.dateDernierTexte} maxFontSizeMultiplier={1.3}>
                {dateAvecJour(derniere.debut)}
              </Text>
            </View>
          </View>
          <View style={styles.basDernier}>
            <Text style={styles.titreDernier} numberOfLines={2}>
              {derniere.titre} · {derniere.lieu}
            </Text>
            {prenoms.length > 0 && (
              <View style={styles.avecLigne}>
                <View style={styles.avecRonds}>
                  {prenoms.slice(0, 3).map((p, i) => (
                    <View
                      key={`${p}${i}`}
                      style={[
                        styles.avecRond,
                        { backgroundColor: [c.avatar1, c.avatar2, c.avatar3, c.avatar4][i % 4] },
                        i > 0 && styles.avecRondColle,
                      ]}>
                      <Text style={styles.avecRondTexte} maxFontSizeMultiplier={1}>
                        {deuxLettres(p)}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.aide} numberOfLines={1}>
                  {avec}
                </Text>
              </View>
            )}
            {modele && <Bouton titre="Relancer cette session" onPress={relancer} style={styles.relancer} />}
          </View>
        </View>
      )}
    </View>
  );
}

/** Les trois pages du profil : ce qui se passe, les potes, le journal */
type Onglet = 'ce-soir' | 'potes' | 'journal';
const ONGLETS: { cle: Onglet; titre: string }[] = [
  { cle: 'ce-soir', titre: 'Ce soir' },
  { cle: 'potes', titre: 'Potes' },
  { cle: 'journal', titre: 'Journal' },
];

function SelecteurOnglets({ onglet, onChoix }: { onglet: Onglet; onChoix: (o: Onglet) => void }) {
  const styles = useStyles(creerStyles);
  return (
    <View style={styles.onglets} accessibilityRole="tablist">
      {ONGLETS.map((o) => {
        const actif = o.cle === onglet;
        return (
          <Pressable
            key={o.cle}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            onPress={() => {
              if (actif) return;
              vibrer.selection();
              onChoix(o.cle);
            }}
            style={[styles.onglet, actif && styles.ongletActif]}>
            <Text style={[styles.ongletTexte, actif && styles.ongletTexteActif]} maxFontSizeMultiplier={1.3}>
              {o.titre}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** « Ce soir » : ta prochaine session, et les potes qui sont dispo */
function BlocCeSoir({ prochaine, donnees }: { prochaine: Trace | undefined; donnees: ReturnType<typeof usePotes> }) {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const dispos = donnees.potes.filter((p) => p.dispo);
  const [maintenant] = useState(() => Date.now());
  const direct = !!prochaine && prochaine.debut.getTime() <= maintenant;
  return (
    <>
      <View style={styles.bloc}>
        <Text style={styles.titreBloc}>Ta prochaine session</Text>
        {!prochaine ? (
          <View style={styles.vide}>
            <Text style={styles.titreVide}>Rien de prévu</Text>
            <Bouton titre="Voir la carte" onPress={() => router.navigate('/')} />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/session/[id]', params: { id: prochaine.id } })}
            style={({ pressed }) => [styles.ligneSession, pressed && styles.presse]}>
            <Image source={ImagesSports[prochaine.sport]} style={styles.vignette} resizeMode="cover" />
            <View style={styles.flex}>
              <Text style={[styles.quandPote, direct && { color: c.rouge }]} numberOfLines={1}>
                {direct ? 'En direct' : quand(prochaine.debut)}
              </Text>
              <Text style={styles.ligneTitre} numberOfLines={1}>
                {prochaine.titre} · {prochaine.lieu}
              </Text>
              {prochaine.organise && <Text style={styles.aide}>Tu organises</Text>}
            </View>
            <IconeChevronSecondaire />
          </Pressable>
        )}
      </View>
      {dispos.length > 0 && (
        <View style={styles.bloc}>
          <Text style={styles.titreBloc}>Dispos ce soir</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ronds}>
            {dispos.map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`${p.prenom}, dispo ce soir. Voir son profil`}
                onPress={() => ouvrirJoueur(p.id, p.prenom)}
                style={styles.rondAvecNom}>
                <RondPote prenom={p.prenom} index={donnees.potes.indexOf(p)} dispo photo={p.photo} />
                <Text style={styles.nomRond} numberOfLines={1}>
                  {p.prenom}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </>
  );
}

/** « Journal » : les sessions jouées, la dernière avec de quoi la relancer */
function BlocJournal({ jouees, etat, moi }: { jouees: Trace[]; etat: string; moi: string }) {
  const styles = useStyles(creerStyles);
  const autres = jouees.slice(1, 9);
  return (
    <>
      <BlocDernierCatch derniere={jouees[0]} etat={etat} moi={moi} />
      {autres.length > 0 && (
        <View style={styles.bloc}>
          <Text style={styles.titreBloc}>Avant</Text>
          {autres.map((t) => (
            <View key={t.id} style={styles.ligneSession} accessible accessibilityLabel={`${t.titre}, ${dateAvecJour(t.debut)}, ${t.lieu}`}>
              <Image source={ImagesSports[t.sport]} style={styles.vignette} resizeMode="cover" />
              <View style={styles.flex}>
                <Text style={styles.ligneTitre} numberOfLines={1}>
                  {t.titre}
                </Text>
                <Text style={styles.aide} numberOfLines={1}>
                  {dateAvecJour(t.debut)} · {t.lieu}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

/** Appui long sur un pote : lui écrire, signaler sa photo, le signaler */
function optionsPote(p: Pote) {
  optionsJoueur(p);
}

function ProfilConnecte({ compte }: { compte: Compte }) {
  const styles = useStyles(creerStyles);
  const progres = useSharedValue(0);
  const distance = useSharedValue(100);
  const { top } = useSafeAreaInsets();
  const [hauteurCarte, setHauteurCarte] = useState(220);
  const { traces, etat } = useHistorique();
  const potes = usePotes();
  const { sports: mesSports } = useMesSports();
  const { jouees, aVenir } = separerTraces(traces);
  const [onglet, setOnglet] = useState<Onglet>('ce-soir');
  const sports = sportsDuProfil(traces, mesSports);

  // La carte rétrécit exactement de ce qu'on fait défiler : le contenu reste collé dessous
  useEffect(() => {
    distance.set(Math.max(hauteurCarte - (top + HAUTEUR_REPLIEE), 60));
  }, [hauteurCarte, top, distance]);
  const defiler = useAnimatedScrollHandler((e) => {
    progres.set(Math.min(1, Math.max(0, e.contentOffset.y / distance.get())));
  });

  async function dispo() {
    vibrer.selection();
    const ok = await potes.basculerDispo();
    if (!ok) prevenir('Pas de réseau', 'Ta dispo n’a pas changé.');
  }

  return (
    <View style={[styles.fond, StyleSheet.absoluteFill]}>
      <Animated.ScrollView
        onScroll={defiler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contenu, { paddingTop: hauteurCarte + 16 }]}>
        <SelecteurOnglets onglet={onglet} onChoix={setOnglet} />
        {onglet === 'ce-soir' && (
          <>
            <QuestionRejouer key={potes.question?.sessionId ?? 'aucune'} donnees={potes} />
            <BlocCeSoir prochaine={aVenir[0]} donnees={potes} />
          </>
        )}
        {onglet === 'potes' && <BlocPotes donnees={potes} />}
        {onglet === 'journal' && <BlocJournal jouees={jouees} etat={etat} moi={compte.id} />}
      </Animated.ScrollView>
      <CarteJoueur
        compte={compte}
        sports={sports}
        dispo={potes.dispo}
        onDispo={dispo}
        progres={progres}
        onMesure={setHauteurCarte}
      />
    </View>
  );
}

/** Sans compte : le rond vide, « Me connecter », et le menu (réglages, aide) */
function ProfilInvite() {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  return (
    <Ecran titre="Profil" defile action={<BoutonMenu />}>
      <View style={styles.invite}>
        <View style={styles.rondVide}>
          <IconeProfil couleur={c.texteSecondaire} taille={36} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.ligneTitre}>Ton profil</Text>
          <Text style={styles.aide}>Tes potes, tes Catchs et tes sports.</Text>
        </View>
      </View>
      <Aide>Connecte-toi pour catcher des sessions et retrouver celles qui t’attendent.</Aide>
      <View>
        <Bouton titre="Me connecter" onPress={() => router.push('/connexion')} />
      </View>
    </Ecran>
  );
}

export default function Profil() {
  const { compte, pret } = useCompte();
  if (!pret) return <Ecran titre="Profil" />;
  if (!compte) return <ProfilInvite />;
  return <ProfilConnecte compte={compte} />;
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    fond: { backgroundColor: c.fond },
    flex: { flex: 1, gap: 2 },
    presse: { opacity: 0.85 },
    contenu: {
      paddingHorizontal: Espaces.marge,
      paddingBottom: RESERVE_BAS + BarreNavigation.margeBas + 24,
      gap: 22,
    },
    aide: { ...Polices.texte, fontSize: Tailles.aide, lineHeight: 18, color: c.texteSecondaire },
    aideCentree: { ...Polices.texte, fontSize: Tailles.aide, lineHeight: 18, color: c.texteSecondaire, textAlign: 'center' },

    // La carte de joueur, orange comme l'en-tête d'une session
    carteJoueur: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      paddingHorizontal: Espaces.marge,
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
      // Couleur unie, plus de dégradé (audit du 27 novembre)
      backgroundColor: c.creerFin,
      boxShadow: c.ombreFlottante,
    },
    sousIdentite: { paddingTop: 12, gap: 12 },
    identite: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    identiteTextes: { flex: 1, gap: 2 },
    prenom: { fontFamily: Polices.titre, fontSize: Tailles.titreSession, color: c.surCreer },
    verifie: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    verifieTexte: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.surCreer },
    joue: { ...Polices.texteDemi, fontSize: Tailles.courant, color: c.surCreer },
    menu: {
      width: Espaces.cibleTactile,
      height: Espaces.cibleTactile,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: Rayons.pilule,
      backgroundColor: c.voileSurCreer,
    },
    monRond: {
      flex: 1,
      borderRadius: Rayons.pilule,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surCreer,
    },
    monRondPhoto: { overflow: 'hidden', backgroundColor: c.beige },
    photo: { width: '100%', height: '100%' },
    rondAvecPhoto: { position: 'relative', flex: 1 },
    badgePhoto: {
      position: 'absolute',
      right: -4,
      bottom: -4,
      width: 26,
      height: 26,
      borderRadius: Rayons.pilule,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.encre,
      borderWidth: 2,
      borderColor: c.surCreer,
    },
    monRondLettre: { fontFamily: Polices.titre, fontSize: Tailles.titreEcran, color: c.creerFin },
    interrupteur: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: Espaces.cibleTactile,
      paddingLeft: 16,
      paddingRight: 8,
      borderRadius: Rayons.pilule,
      backgroundColor: c.voileSurCreer,
    },
    interrupteurActif: { backgroundColor: c.surCreer },
    interrupteurTexte: { ...Polices.texteDemi, fontSize: Tailles.petit, color: c.surCreer },
    interrupteurTexteActif: { color: c.creerFin },
    glissiere: { width: 46, height: 28, borderRadius: Rayons.pilule, padding: 3, backgroundColor: c.voileSurCreer },
    glissiereActive: { backgroundColor: c.rouge },
    bouleGlissiere: { width: 22, height: 22, borderRadius: 11, backgroundColor: c.surCreer, boxShadow: c.ombrePetite },
    bouleGlissiereActive: { transform: [{ translateX: 18 }] },
    dispoMini: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Rayons.pilule, backgroundColor: c.surCreer },
    dispoMiniTexte: { ...Polices.texteDemi, fontSize: Tailles.pastille, color: c.creerFin },

    // Les trois pages
    onglets: { flexDirection: 'row', padding: 3, gap: 3, borderRadius: 14, backgroundColor: c.beige },
    onglet: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
    ongletActif: { backgroundColor: c.carte, boxShadow: c.ombrePetite },
    ongletTexte: { ...Polices.texteDemi, fontSize: Tailles.petit, color: c.texteSecondaire },
    ongletTexteActif: { color: c.encre },

    // Les blocs
    bloc: { gap: 10 },
    titreBloc: { ...Polices.texteDemi, fontSize: Tailles.sousTitre, color: c.encre },
    carte: {
      padding: 14,
      gap: 12,
      borderRadius: 18,
      backgroundColor: c.carte,
      borderWidth: 1,
      borderColor: c.trait,
      boxShadow: c.ombrePetite,
    },
    vide: {
      alignItems: 'center',
      gap: 8,
      padding: 16,
      borderRadius: 18,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.trait,
    },
    titreVide: { fontFamily: Polices.titre, fontSize: Tailles.texte, color: c.encre, textAlign: 'center' },
    ligneTitre: { ...Polices.texteDemi, fontSize: Tailles.courant, color: c.encre },

    // Tu rejouerais avec qui ?
    titreQuestion: { fontFamily: Polices.titre, fontSize: Tailles.texte, color: c.encre },
    choixJoueurs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choixJoueur: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: Espaces.cibleTactile - 6,
      paddingLeft: 4,
      paddingRight: 12,
      borderRadius: Rayons.pilule,
      borderWidth: 1.5,
      borderColor: c.trait,
      backgroundColor: c.fond,
    },
    choixJoueurCoche: { backgroundColor: c.encre, borderColor: c.encre },
    choixJoueurTexte: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.encre },
    choixJoueurTexteCoche: { color: c.surEncre },
    miniRond: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    miniRondTexte: { ...Polices.texteDemi, fontSize: Tailles.pastille, color: c.surAvatar },
    boutonGauche: { alignSelf: 'flex-start' },

    // Potes
    ronds: { gap: 14, paddingVertical: 6, paddingHorizontal: 2 },
    rondAvecNom: { width: 64, alignItems: 'center', gap: 4 },
    nomRond: { ...Polices.texteDemi, fontSize: Tailles.pastille, color: c.encre },
    anneauPote: { padding: 3, borderRadius: Rayons.pilule, borderWidth: 2.5, borderColor: 'transparent' },
    anneauDispo: { borderColor: c.rouge },
    rondPote: {
      width: 52,
      height: 52,
      borderRadius: Rayons.pilule,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rondPoteTexte: { fontFamily: Polices.titre, fontSize: Tailles.accent, color: c.surAvatar },
    ligneSession: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingRight: 12,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: c.carte,
      borderWidth: 1,
      borderColor: c.trait,
    },
    vignette: { width: 72, height: 72, backgroundColor: c.fondPhoto },
    quandPote: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.rougeTexte },

    // Ton dernier Catch
    dernier: {
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: c.carte,
      borderWidth: 1,
      borderColor: c.trait,
      boxShadow: c.ombrePetite,
    },
    photoDernier: { height: 110, backgroundColor: c.fondPhoto },
    photoDernierImage: { width: '100%', height: '100%' },
    dateDernier: {
      position: 'absolute',
      left: 12,
      top: 10,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Rayons.pilule,
      backgroundColor: c.fond,
    },
    dateDernierTexte: { ...Polices.texteDemi, fontSize: Tailles.petit, color: c.encre },
    basDernier: { padding: 14, gap: 12 },
    titreDernier: { fontFamily: Polices.titre, fontSize: Tailles.texte, color: c.encre },
    avecLigne: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avecRonds: { flexDirection: 'row' },
    avecRond: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: c.carte,
    },
    avecRondColle: { marginLeft: -8 },
    avecRondTexte: { ...Polices.texteDemi, fontSize: Tailles.pastille, color: c.surAvatar },
    relancer: { alignSelf: 'flex-start' },

    // Sans compte
    invite: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
    rondVide: {
      width: 72,
      height: 72,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.beige,
    },
  });
