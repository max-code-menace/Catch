import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { BoutonCreer, FondBarre, Onglet, useStyleBarre } from '@/components/barre-navigation';
import { IconeCalendrier, IconeCarte, IconeMessages } from '@/components/icones';
import { IconeProfilPhoto } from '@/components/rond-photo';
import { useMessages } from '@/lib/messages';
import { useStyles, type Palette } from '@/lib/theme';

export default function Onglets() {
  const styles = useStyles(creerStyles);
  const styleBarre = useStyleBarre();
  const { nonLus } = useMessages();

  return (
    <Tabs style={styles.racine}>
      <TabSlot />
      <FondBarre />
      {/* Ordre dans la barre : Carte · Mes sessions · « + » (Créer) · Messages · Profil */}
      <TabList style={styleBarre}>
        <TabTrigger name="index" href="/" asChild>
          <Onglet titre="Carte" Icone={IconeCarte} />
        </TabTrigger>
        <TabTrigger name="mes-sessions" href="/mes-sessions" asChild>
          <Onglet titre="Mes sessions" Icone={IconeCalendrier} />
        </TabTrigger>
        <TabTrigger name="creer" href="/creer" asChild>
          <BoutonCreer />
        </TabTrigger>
        <TabTrigger name="messages" href="/messages" asChild>
          <Onglet titre="Messages" Icone={IconeMessages} pastille={nonLus} />
        </TabTrigger>
        <TabTrigger name="profil" href="/profil" asChild>
          <Onglet titre="Profil" Icone={IconeProfilPhoto} />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    racine: { flex: 1, backgroundColor: c.fond },
  });
