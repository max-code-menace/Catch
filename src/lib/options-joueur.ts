// Le menu « ⋯ » d'un joueur (sur sa fiche ou en appui long sur un pote) : lui écrire, signaler sa photo, le signaler.
import { router } from 'expo-router';

import { choisir } from '@/lib/alerte';
import { ecrireA } from '@/lib/ecrire-prive';
import { vibrer } from '@/lib/haptics';

export function optionsJoueur(j: { id: string; prenom: string; photo: string | null }) {
  vibrer.selection();
  const signalerCible = (cible: 'photo' | 'joueur') =>
    router.push({
      pathname: '/signaler',
      params: {
        cible,
        id: j.id,
        nom: cible === 'photo' ? `La photo de profil de ${j.prenom}` : j.prenom,
        auteur: j.id,
        prenom: j.prenom,
      },
    });
  choisir({
    titre: j.prenom,
    options: [
      { texte: `Écrire à ${j.prenom}`, onPress: () => ecrireA({ autreId: j.id, prenom: j.prenom, connecte: true }) },
      ...(j.photo ? [{ texte: 'Signaler sa photo', destructif: true, onPress: () => signalerCible('photo') }] : []),
      { texte: `Signaler ${j.prenom}`, destructif: !j.photo, onPress: () => signalerCible('joueur') },
    ],
  });
}

/** Ouvre la fiche d'un joueur */
export function ouvrirJoueur(id: string, prenom: string) {
  vibrer.selection();
  router.push({ pathname: '/joueur/[id]', params: { id, prenom } });
}
