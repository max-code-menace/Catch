import { Platform } from 'react-native';

// Design system de Catch. Référence : docs/design-system.md

// Deux palettes : claire et sombre. Aucune couleur n'est écrite en dur dans un écran,
// tout passe par useCouleurs() ou useStyles() (src/lib/theme.tsx).
export const Palettes = {
  clair: {
    rouge: '#C8361C',
    /** Texte et icônes posés sur le rouge */
    surRouge: '#FFFFFF',
    rougeTexte: '#A12A14',
    rougeDoux: '#FCE6E0',
    rougeBordure: '#E9A58F',
    /** Tranche sous les boutons rouges : le bouton s'y enfonce sous le doigt */
    rougeTranche: '#8F2410',
    orange: '#E35A0C',
    orangeTexte: '#863404',
    orangeDoux: '#FDE6D2',
    /** creerFin : couleur unie de « + Créer », de l'en-tête du détail et de la carte du Profil (plus de dégradé depuis le 27 novembre). creerDebut : reste pour les ronds « Toi » */
    creerDebut: '#F26A1B',
    creerFin: '#D9361A',
    /** Mot tagué sur la peinture orange : lettres blanches, contour encre (mêmes valeurs en sombre) */
    tagTexte: '#FFFFFF',
    tagContour: '#1C1412',
    surCreer: '#FFFFFF',
    /** Fond translucide sur l'orange de la carte de joueur (menu, interrupteur éteint) */
    voileSurCreer: 'rgba(255,255,255,0.22)',
    encre: '#1C1412',
    /** Texte posé sur un fond couleur encre (filtre actif, toast) */
    surEncre: '#FFFFFF',
    surEncreDoux: 'rgba(255, 255, 255, 0.14)',
    texteSecondaire: '#6E625C',
    fond: '#FBF8F5',
    carte: '#FFFFFF',
    trait: '#E8DFD7',
    beige: '#F3EDE8',
    /** Rond blanc derrière les pictos : blanc dans les deux thèmes */
    rondPicto: '#FFFFFF',
    /** Texte sur un rond blanc (pictos, anneaux), clair comme sombre */
    surRond: '#1C1412',
    /** Sur les photos des sports (fond orange dans les deux thèmes) : fond, texte, voile, places libres, sa propre place */
    fondPhoto: '#FC6A26',
    surPhoto: '#FFFFFF',
    voilePhoto: '#3A0E02',
    traitPhoto: 'rgba(255, 255, 255, 0.32)',
    moiPhoto: '#FFD9B0',
    /** Texte orange sur une pastille blanche posée sur une photo */
    orangeSurBlanc: '#863404',
    /** Texte des avatars, posés sur des teintes claires dans les deux thèmes */
    surAvatar: '#1C1412',
    /** Fonds des avatars (initiales des inscrits), utilisés à tour de rôle */
    avatar1: '#F5C3B5',
    avatar2: '#FAD9B8',
    avatar3: '#EFC9A4',
    avatar4: '#E9D5C6',
    /** Reflet clair sur la balle orange */
    refletBalle: 'rgba(255, 255, 255, 0.4)',
    /** Blanc transparent posé sur le rouge (rond « + » de Créer) */
    marqueurSurRouge: 'rgba(255, 255, 255, 0.32)',
    /** Place libre dans une ligne de points (joueur déjà là : encre, toi : rouge) */
    pointVide: '#B9A89B',
    /** Les 4 couleurs du « G » de Google, imposées par Google pour son bouton : identiques dans les deux thèmes */
    googleBleu: '#4285F4',
    googleRouge: '#EA4335',
    googleJaune: '#FBBC05',
    googleVert: '#34A853',
    /** Fond de secours quand il n'y a pas de vraie carte (navigateur) */
    fondCarte: '#EFE9E2',
    /** Fond assombri derrière une feuille ouverte par-dessus la carte */
    voile: 'rgba(28, 20, 18, 0.38)',
    /** Ombres (boxShadow) : petite (pastilles, boutons sur la carte), normale (en-têtes), flottante (barre, fiches), vers le haut (panneaux du bas), forte (toast) */
    ombrePetite: '0 2px 8px rgba(28, 20, 18, 0.14)',
    ombre: '0 4px 16px rgba(28, 20, 18, 0.10)',
    ombreFlottante: '0 8px 24px rgba(28, 20, 18, 0.14)',
    ombreVersHaut: '0 -6px 24px rgba(28, 20, 18, 0.12)',
    ombreForte: '0 8px 24px rgba(28, 20, 18, 0.24)',
  },
  sombre: {
    rouge: '#E8553A',
    surRouge: '#1C1412',
    rougeTexte: '#FFB4A3',
    rougeDoux: '#3A1D16',
    rougeBordure: '#7A3A2A',
    rougeTranche: '#9E3523',
    orange: '#FF8A3D',
    orangeTexte: '#FFC08F',
    orangeDoux: '#3B2410',
    creerDebut: '#FF7A33',
    creerFin: '#E8432A',
    tagTexte: '#FFFFFF',
    tagContour: '#1C1412',
    surCreer: '#FFFFFF',
    /** Fond translucide sur l'orange de la carte de joueur (menu, interrupteur éteint) */
    voileSurCreer: 'rgba(255,255,255,0.22)',
    encre: '#F5EEE9',
    surEncre: '#1C1412',
    surEncreDoux: 'rgba(28, 20, 18, 0.10)',
    texteSecondaire: '#A99C94',
    fond: '#14100E',
    carte: '#211B18',
    trait: '#3A312C',
    beige: '#2A2320',
    rondPicto: '#FFFFFF',
    /** Texte sur un rond blanc (pictos, anneaux), clair comme sombre */
    surRond: '#1C1412',
    /** Sur les photos des sports (fond orange dans les deux thèmes) : fond, texte, voile, places libres, sa propre place */
    fondPhoto: '#FC6A26',
    surPhoto: '#FFFFFF',
    voilePhoto: '#3A0E02',
    traitPhoto: 'rgba(255, 255, 255, 0.32)',
    moiPhoto: '#FFD9B0',
    /** Texte orange sur une pastille blanche posée sur une photo */
    orangeSurBlanc: '#863404',
    surAvatar: '#1C1412',
    // Un peu moins lumineux qu'en clair pour ne pas éblouir sur fond sombre ; le texte foncé reste très lisible
    avatar1: '#E3AE9F',
    avatar2: '#E6C29F',
    avatar3: '#D9B48F',
    avatar4: '#CFBCAD',
    refletBalle: 'rgba(255, 255, 255, 0.4)',
    marqueurSurRouge: 'rgba(255, 255, 255, 0.32)',
    pointVide: '#5E504A',
    googleBleu: '#4285F4',
    googleRouge: '#EA4335',
    googleJaune: '#FBBC05',
    googleVert: '#34A853',
    fondCarte: '#1B1614',
    voile: 'rgba(0, 0, 0, 0.55)',
    // Sur fond sombre, une ombre doit être noire et plus marquée pour se voir
    ombrePetite: '0 2px 8px rgba(0, 0, 0, 0.40)',
    ombre: '0 4px 16px rgba(0, 0, 0, 0.35)',
    ombreFlottante: '0 8px 24px rgba(0, 0, 0, 0.45)',
    ombreVersHaut: '0 -6px 24px rgba(0, 0, 0, 0.40)',
    ombreForte: '0 8px 24px rgba(0, 0, 0, 0.55)',
  },
} as const;

export type Theme = keyof typeof Palettes;
export type Palette = { [K in keyof typeof Palettes.clair]: string };

// Texte courant : la police du téléphone (SF Pro sur iPhone, Roboto sur Android), comme les apps natives
// (audit du 27 novembre : Inter faisait « app générée »). Bricolage reste pour les titres et les chiffres.
const SYSTEME = Platform.select({ android: 'sans-serif', default: 'System' });

// titre et titreDemi : noms des polices chargées dans src/app/_layout.tsx (à écrire `fontFamily: Polices.titre`).
// texte, texteMoyen, texteDemi : police + graisse (à étaler : `...Polices.texte`).
export const Polices = {
  titre: 'BricolageGrotesque_700Bold',
  titreDemi: 'BricolageGrotesque_600SemiBold',
  texte: { fontFamily: SYSTEME, fontWeight: '400' },
  texteMoyen: { fontFamily: SYSTEME, fontWeight: '500' },
  texteDemi: { fontFamily: SYSTEME, fontWeight: '600' },
  /** Lettres peintes à la bombe : seulement pour les moments d'action (« catch ! », « lancé ! ») */
  tag: 'SedgwickAveDisplay_400Regular',
  /** Petits mots écrits au marqueur (« ici ! », « complet », « pas de réseau ») */
  marqueur: 'PermanentMarker_400Regular',
} as const;

// Échelle des tailles de texte. Aucun fontSize écrit en chiffres dans un écran.
export const Tailles = {
  /** Pastilles de compteur, initiales des avatars */
  minuscule: 10,
  /** Libellés de la barre d'onglets */
  micro: 11,
  pastille: 12,
  aide: 13,
  petit: 14,
  courant: 15,
  texte: 16,
  accent: 17,
  titreCarte: 19,
  sousTitre: 20,
  titreMoyen: 22,
  titreSession: 24,
  titreEcran: 28,
  grandNombre: 30,
  titreDetail: 32,
  celebration: 36,
  /** Tampon « TEST » sur l'en-tête d'une session de test */
  tampon: 64,
  /** Mot tagué qui couvre l'écran pendant la peinture (« catch ! ») */
  motTag: 76,
} as const;

export const Espaces = {
  marge: 20,
  cibleTactile: 44,
} as const;

export const Rayons = {
  bouton: 16,
  carte: 20,
  pilule: 999,
} as const;

// Ressorts Reanimated : à passer tels quels à withSpring()
export const Ressorts = {
  snappy: { duration: 250, dampingRatio: 1 },
  standard: { duration: 400, dampingRatio: 1 },
  gesture: { duration: 300, dampingRatio: 0.8 },
  bounce: { duration: 450, dampingRatio: 0.55 },
} as const;

export const Durees = {
  instant: 100,
  fast: 150,
  standard: 250,
  emphasized: 350,
} as const;

// Barre de navigation flottante : sert aussi à réserver la place en bas des écrans
export const BarreNavigation = {
  hauteur: 64,
  margeCotes: 20,
  margeBas: 26,
  /** Bouton « Créer » rond, au milieu de la barre : son diamètre, et ce qui dépasse au-dessus */
  hauteurCreer: 54,
  saillieCreer: 30,
  /** Place du « + » dans la barre, et forme de l'encoche qui le loge */
  emplacementCreer: 56,
  encocheDemiLargeur: 52,
  encocheProfondeur: 28,
} as const;

/** Place à réserver en bas d'un écran à onglets : la barre et ce que le bouton « Créer » dépasse. */
export const RESERVE_BAS = BarreNavigation.hauteur + BarreNavigation.saillieCreer;
