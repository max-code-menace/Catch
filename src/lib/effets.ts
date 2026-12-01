// Les effets qui passent par-dessus tous les écrans (direction street, 1er décembre) :
// la bulle d'invitation qui s'envole et « pas de réseau » barré au marqueur.
// Ils sont dessinés par <CalqueEffets /> dans la racine de l'app ; sans lui (sur le web), on retombe sur un message simple.
import { Platform } from 'react-native';

import { prevenir } from '@/lib/alerte';

export type Effet = { cle: number; type: 'bulle' } | { cle: number; type: 'erreur'; mot: string; texte: string };

let ecouteur: ((effet: Effet) => void) | null = null;
let compteur = 0;

/** Branché par le calque des effets ; renvoie de quoi le débrancher. */
export function brancherEffets(f: (effet: Effet) => void) {
  ecouteur = f;
  return () => {
    if (ecouteur === f) ecouteur = null;
  };
}

/** L'invitation s'envole vers le coin. Renvoie vrai si on l'a vue partir. */
export function bulleInvitation() {
  if (!ecouteur || Platform.OS === 'web') return false;
  ecouteur({ cle: ++compteur, type: 'bulle' });
  return true;
}

/**
 * Pas de réseau : le mot de l'action est barré au marqueur, « pas de réseau » écrit dessous,
 * puis ce qui n'est pas parti (« Ton Catch n'est pas parti. »).
 */
export function pasDeReseau(mot: string, texte: string) {
  if (!ecouteur || Platform.OS === 'web') {
    prevenir('Pas de réseau', texte);
    return;
  }
  ecouteur({ cle: ++compteur, type: 'erreur', mot, texte });
}
