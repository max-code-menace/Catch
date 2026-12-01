import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker/400Regular';
import { SedgwickAveDisplay_400Regular } from '@expo-google-fonts/sedgwick-ave-display/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { CalqueEffets } from '@/components/calque-effets';
import { GestionNotifications } from '@/components/gestion-notifications';
import { ToastAnnulation } from '@/components/toast-annulation';
import { FournisseurCompte } from '@/lib/compte';
import { FournisseurMesSports } from '@/lib/mes-sports';
import { FournisseurPhoto } from '@/lib/photo';
import { FournisseurMessages } from '@/lib/messages';
import { FournisseurSessions } from '@/lib/sessions';
import { FournisseurTheme, useStyles, useTheme, type Palette } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

function Navigation() {
  const styles = useStyles(creerStyles);
  const { c, theme } = useTheme();

  // Le fond derrière les écrans suit le thème (évite un flash blanc en sombre)
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.fond).catch(() => {});
  }, [c.fond]);

  return (
    <>
      <StatusBar style={theme === 'sombre' ? 'light' : 'dark'} />
      <FournisseurCompte>
        <FournisseurSessions>
         <FournisseurMessages>
         <FournisseurMesSports>
         <FournisseurPhoto>
          {/* Les onglets en dessous ; le détail et la confirmation passent par-dessus, sans la barre */}
          <Stack screenOptions={{ headerShown: false, contentStyle: styles.racine }}>
            <Stack.Screen name="(onglets)" />
            <Stack.Screen name="session/[id]" />
            <Stack.Screen name="modifier/[id]" />
            <Stack.Screen name="connexion" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
            <Stack.Screen name="connexion-google" options={{ animation: 'none' }} />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="messages/[id]" />
            <Stack.Screen name="prive/[id]" />
            <Stack.Screen name="signaler" options={{ presentation: 'modal' }} />
            <Stack.Screen name="bloques" />
            <Stack.Screen name="supprimer-compte" />
            <Stack.Screen name="confidentialite" />
            <Stack.Screen name="conditions" />
            <Stack.Screen name="securite" />
            <Stack.Screen name="mes-sports" />
            <Stack.Screen name="reglages" />
            <Stack.Screen name="rejouer" />
            <Stack.Screen
              name="catchee/[id]"
              options={{ animation: 'fade', gestureEnabled: false }}
            />
          </Stack>
          <ToastAnnulation />
          <CalqueEffets />
          <GestionNotifications />
         </FournisseurPhoto>
         </FournisseurMesSports>
         </FournisseurMessages>
        </FournisseurSessions>
      </FournisseurCompte>
    </>
  );
}

export default function Racine() {
  const [chargees, erreur] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    SedgwickAveDisplay_400Regular,
    PermanentMarker_400Regular,
  });

  useEffect(() => {
    if (chargees || erreur) SplashScreen.hideAsync();
  }, [chargees, erreur]);

  if (!chargees && !erreur) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <FournisseurTheme>
        <Navigation />
      </FournisseurTheme>
    </GestureHandlerRootView>
  );
}

const creerStyles = (c: Palette) =>
  StyleSheet.create({
    racine: { flex: 1, backgroundColor: c.fond },
  });
