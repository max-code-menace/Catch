// La fiche d'un autre joueur : ce qu'on en voit dépend de la relation (croisé en session, ou pote).
// Tout est décidé par la fonction `fiche_joueur` de la base (migration 20261202000000_fiche_joueur.sql) :
// l'app n'affiche que ce qu'elle reçoit.
import { useCallback, useEffect, useState } from 'react';

import type { Sport } from '@/donnees/pictos';
import { supabase } from '@/lib/supabase';

export type FicheJoueur = {
  relation: 'pote' | 'croise';
  prenom: string;
  photo: string | null;
  /** Dispo ce soir (seulement visible entre potes) */
  dispo: boolean;
  /** Pote depuis quand */
  depuis: Date | null;
  sports: Sport[];
  /** Les sessions jouées ensemble, les plus récentes d'abord */
  ensemble: { id: string; sport: Sport; titre: string; lieu: string; debut: Date }[];
  communs: { id: string; prenom: string }[];
  /** Sa prochaine session des 7 jours (potes seulement) */
  prochain: {
    sessionId: string;
    sport: Sport;
    titre: string;
    lieu: string;
    debut: Date;
    fin: Date;
    organise: boolean;
    joueurs: number;
    inscrits: number;
    jYSuis: boolean;
  } | null;
};

type Brute = {
  relation: 'pote' | 'croise';
  prenom: string;
  photo: string | null;
  dispo: boolean;
  depuis: string | null;
  sports: Sport[];
  ensemble: { id: string; sport: Sport; titre: string; lieu: string; debut: string }[];
  communs: { id: string; prenom: string }[];
  prochain: {
    session_id: string;
    sport: Sport;
    titre: string;
    lieu: string;
    debut: string;
    fin: string;
    organise: boolean;
    joueurs: number;
    inscrits: number;
    j_y_suis: boolean;
  } | null;
};

/** `absente` : pas de lien avec cette personne, ou blocage : la base ne montre rien. `erreur` : pas de réseau. */
export async function lireFiche(id: string): Promise<FicheJoueur | 'absente' | 'erreur'> {
  if (!supabase) return 'erreur';
  try {
    const { data, error } = await supabase.rpc('fiche_joueur', { p_id: id });
    if (error) return 'erreur';
    const b = data as Brute | null;
    if (!b) return 'absente';
    return {
      relation: b.relation,
      prenom: b.prenom || 'Joueur',
      photo: b.photo ?? null,
      dispo: !!b.dispo,
      depuis: b.depuis ? new Date(b.depuis) : null,
      sports: b.sports ?? [],
      ensemble: (b.ensemble ?? []).map((e) => ({ ...e, debut: new Date(e.debut) })),
      communs: (b.communs ?? []).map((p) => ({ id: p.id, prenom: p.prenom || 'Pote' })),
      prochain: b.prochain
        ? {
            sessionId: b.prochain.session_id,
            sport: b.prochain.sport,
            titre: b.prochain.titre,
            lieu: b.prochain.lieu,
            debut: new Date(b.prochain.debut),
            fin: new Date(b.prochain.fin),
            organise: b.prochain.organise,
            joueurs: b.prochain.joueurs,
            inscrits: b.prochain.inscrits,
            jYSuis: b.prochain.j_y_suis,
          }
        : null,
    };
  } catch {
    return 'erreur';
  }
}

export function useFicheJoueur(id: string | undefined) {
  const [etat, setEtat] = useState<{ id: string; fiche: FicheJoueur | 'absente' | 'erreur' } | null>(null);
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    if (!id) return;
    let actif = true;
    lireFiche(id).then((fiche) => actif && setEtat({ id, fiche }));
    return () => {
      actif = false;
    };
  }, [id, essai]);
  const relire = useCallback(() => setEssai((n) => n + 1), []);
  const lue = etat && etat.id === id ? etat.fiche : null;
  return { fiche: lue, chargement: lue === null, relire };
}
