// Fiche d'un autre joueur (2 décembre 2026, maquette https://claude.ai/artifact/PsAqgZwT4MUHyWj98kTKLD) :
// une carte sombre (pour ne pas la confondre avec la sienne, en orange), ce qu'on a joué ensemble, les potes
// en commun, sa prochaine session. Ce qu'on voit dépend de la relation : la base décide, l'écran affiche.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Bouton } from '@/components/bouton';
import { Chargement } from '@/components/chargement';
import { EcranSecondaire } from '@/components/ecran-secondaire';
import { IconeChevron } from '@/components/icones';
import { Espaces, Polices, Rayons, Tailles } from '@/constants/theme';
import { ImagesSports } from '@/donnees/images-sports';
import { ficheSport } from '@/donnees/sports';
import { useCompte } from '@/lib/compte';
import { ecrireA } from '@/lib/ecrire-prive';
import { teinte } from '@/lib/fil-messages';
import { quand } from '@/lib/formats';
import { useFicheJoueur } from '@/lib/joueur';
import { optionsJoueur, ouvrirJoueur } from '@/lib/options-joueur';
import { accorder, dateAvecJour, initiale, phraseRelation } from '@/lib/profil';
import { useCouleurs, useStyles, type Palette } from '@/lib/theme';

function nomSport(s: Parameters<typeof ficheSport>[0]) {
  const f = ficheSport(s);
  return f.nomTuile ?? f.nom;
}

export default function FicheJoueurEcran() {
  const styles = useStyles(creerStyles);
  const c = useCouleurs();
  const { id, prenom: prenomParam } = useLocalSearchParams<{ id: string; prenom?: string }>();
  const { compte } = useCompte();
  const { fiche, chargement, relire } = useFicheJoueur(compte ? id : undefined);
  const teintes = [c.avatar1, c.avatar2, c.avatar3, c.avatar4];
  const titre = typeof fiche === 'object' && fiche ? fiche.prenom : (prenomParam ?? 'Profil');

  if (!compte) {
    return (
      <EcranSecondaire titre={titre}>
        <View style={styles.vide}>
          <Text style={styles.titreVide}>Connecte-toi pour voir ce profil</Text>
          <Bouton titre="Me connecter" onPress={() => router.push('/connexion')} />
        </View>
      </EcranSecondaire>
    );
  }
  if (chargement) {
    return (
      <EcranSecondaire titre={titre}>
        <Chargement />
      </EcranSecondaire>
    );
  }
  if (fiche === 'erreur' || fiche === 'absente' || !fiche) {
    return (
      <EcranSecondaire titre={titre}>
        <View style={styles.vide}>
          <Text style={styles.titreVide}>{fiche === 'absente' ? 'Profil indisponible' : 'Pas de réseau'}</Text>
          <Text style={styles.aideCentree}>
            {fiche === 'absente'
              ? 'Tu ne vois que les joueurs avec qui tu as une session en commun.'
              : 'Le profil ne s’est pas ouvert.'}
          </Text>
          {fiche !== 'absente' && <Bouton titre="Réessayer" onPress={relire} />}
        </View>
      </EcranSecondaire>
    );
  }

  const p = fiche.prochain;
  const lieuxLibres = p ? p.joueurs - p.inscrits : 0;

  return (
    <EcranSecondaire titre={fiche.prenom}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Plus d’options pour ${fiche.prenom}`}
              onPress={() => optionsJoueur({ id, prenom: fiche.prenom, photo: fiche.photo })}
              hitSlop={10}>
              <Text style={styles.points}>⋯</Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.carte}>
        <View style={styles.identite}>
          <View style={[styles.rond, { backgroundColor: teintes[teinte(id)] }, fiche.dispo && styles.rondDispo]}>
            {fiche.photo ? (
              <Image source={{ uri: fiche.photo }} style={styles.photo} accessibilityIgnoresInvertColors />
            ) : (
              <Text style={styles.rondTexte} maxFontSizeMultiplier={1}>
                {initiale(fiche.prenom)}
              </Text>
            )}
          </View>
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={styles.prenom} numberOfLines={1}>
              {fiche.prenom}
            </Text>
            <Text style={styles.relation}>{phraseRelation(fiche.relation, fiche.depuis, fiche.ensemble.length)}</Text>
          </View>
        </View>
        {(fiche.sports.length > 0 || fiche.dispo) && (
          <View style={styles.pastilles}>
            {fiche.sports.map((s) => (
              <View key={s} style={styles.pastille}>
                <Text style={styles.pastilleTexte} maxFontSizeMultiplier={1.3}>
                  {nomSport(s)}
                </Text>
              </View>
            ))}
            {fiche.dispo && (
              <View style={styles.pastille}>
                <View style={styles.pointDispo} />
                <Text style={styles.pastilleTexte} maxFontSizeMultiplier={1.3}>
                  Dispo ce soir
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      <Bouton titre={`Écrire à ${fiche.prenom}`} onPress={() => ecrireA({ autreId: id, prenom: fiche.prenom, connecte: true })} />

      {p && (
        <View style={styles.bloc}>
          <Text style={styles.titreBloc}>À venir</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/session/[id]', params: { id: p.sessionId } })}
            style={({ pressed }) => [styles.ligne, pressed && styles.presse]}>
            <Image source={ImagesSports[p.sport]} style={styles.vignette} resizeMode="cover" />
            <View style={styles.flex}>
              <Text style={styles.quand} numberOfLines={1}>
                {quand(p.debut)}
              </Text>
              <Text style={styles.ligneTitre} numberOfLines={1}>
                {p.titre} · {p.lieu}
              </Text>
              <Text style={styles.aide} numberOfLines={1}>
                {fiche.prenom} {p.organise ? 'organise' : 'y va'}
                {p.jYSuis
                  ? ' · tu y vas aussi'
                  : lieuxLibres <= 0
                    ? ' · complet'
                    : ` · ${accorder(lieuxLibres, 'place', 'places')}`}
              </Text>
            </View>
            <IconeChevron couleur={c.texteSecondaire} taille={20} />
          </Pressable>
        </View>
      )}

      {fiche.ensemble.length > 0 && (
        <View style={styles.bloc}>
          <Text style={styles.titreBloc}>Vos Catchs ensemble</Text>
          {fiche.ensemble.map((e) => (
            <View key={e.id} style={styles.ligne} accessible accessibilityLabel={`${e.titre}, ${dateAvecJour(e.debut)}, ${e.lieu}`}>
              <Image source={ImagesSports[e.sport]} style={styles.vignette} resizeMode="cover" />
              <View style={styles.flex}>
                <Text style={styles.ligneTitre} numberOfLines={1}>
                  {e.titre}
                </Text>
                <Text style={styles.aide} numberOfLines={1}>
                  {dateAvecJour(e.debut)} · {e.lieu}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {fiche.communs.length > 0 && (
        <View style={styles.bloc}>
          <Text style={styles.titreBloc}>Potes en commun</Text>
          <View style={styles.communs}>
            {fiche.communs.map((x) => (
              <Pressable
                key={x.id}
                accessibilityRole="button"
                accessibilityLabel={x.prenom}
                onPress={() => ouvrirJoueur(x.id, x.prenom)}
                style={styles.commun}>
                <View style={[styles.petitRond, { backgroundColor: teintes[teinte(x.id)] }]}>
                  <Text style={styles.petitRondTexte} maxFontSizeMultiplier={1}>
                    {initiale(x.prenom)}
                  </Text>
                </View>
                <Text style={styles.nomCommun} numberOfLines={1}>
                  {x.prenom}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Text style={styles.aideCentree}>
        {fiche.prenom} choisit ce que tu vois.
        {fiche.relation === 'croise' ? ' Entre potes, on voit aussi les sessions à venir.' : ''}
      </Text>
    </EcranSecondaire>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    presse: { opacity: 0.85 },
    points: { ...Polices.texteDemi, fontSize: Tailles.titreEcran, lineHeight: 28, color: c.rouge },
    aide: { ...Polices.texte, fontSize: Tailles.aide, lineHeight: 18, color: c.texteSecondaire },
    aideCentree: { ...Polices.texte, fontSize: Tailles.aide, lineHeight: 18, color: c.texteSecondaire, textAlign: 'center' },
    vide: {
      alignItems: 'center',
      gap: 10,
      padding: 20,
      borderRadius: 18,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.trait,
    },
    titreVide: { fontFamily: Polices.titre, fontSize: Tailles.texte, color: c.encre, textAlign: 'center' },

    carte: { gap: 14, padding: 16, borderRadius: 22, backgroundColor: c.encre },
    identite: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    rond: { width: 64, height: 64, borderRadius: Rayons.pilule, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    rondDispo: { borderWidth: 3, borderColor: c.rouge },
    photo: { width: '100%', height: '100%' },
    rondTexte: { fontFamily: Polices.titre, fontSize: Tailles.titreEcran, color: c.surAvatar },
    prenom: { fontFamily: Polices.titre, fontSize: Tailles.titreSession, color: c.surEncre },
    relation: { ...Polices.texte, fontSize: Tailles.aide, color: c.surEncre, opacity: 0.8 },
    pastilles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    pastille: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Rayons.pilule,
      backgroundColor: c.surEncreDoux,
    },
    pastilleTexte: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.surEncre },
    pointDispo: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.rouge },

    bloc: { gap: 10 },
    titreBloc: { ...Polices.texteDemi, fontSize: Tailles.sousTitre, color: c.encre },
    ligne: {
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
    quand: { ...Polices.texteDemi, fontSize: Tailles.aide, color: c.rougeTexte },
    ligneTitre: { ...Polices.texteDemi, fontSize: Tailles.courant, color: c.encre },

    communs: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
    commun: { width: 64, alignItems: 'center', gap: 4, minHeight: Espaces.cibleTactile },
    petitRond: { width: 48, height: 48, borderRadius: Rayons.pilule, alignItems: 'center', justifyContent: 'center' },
    petitRondTexte: { fontFamily: Polices.titre, fontSize: Tailles.accent, color: c.surAvatar },
    nomCommun: { ...Polices.texteDemi, fontSize: Tailles.pastille, color: c.encre },
  });
