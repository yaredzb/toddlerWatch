import {
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
  AtkinsonHyperlegibleNext_700Bold,
  useFonts,
} from '@expo-google-fonts/atkinson-hyperlegible-next';
import { ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MonitoringConnection } from '../navigation/MonitoringConnection';
import { RootNavigator } from '../navigation/RootNavigator';
import { useNavigationTheme } from '../navigation/navigationTheme';
import { ConfirmHost, ThemeProvider, ToastHost, useTheme } from '../design';
import { usePreferences } from '../state/preferences';

void SplashScreen.preventAutoHideAsync();

function Shell() {
  const theme = useTheme();
  const navigationTheme = useNavigationTheme();
  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <MonitoringConnection />
      <RootNavigator />
      <ToastHost />
      <ConfirmHost />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    AtkinsonHyperlegibleNext_400Regular,
    AtkinsonHyperlegibleNext_500Medium,
    AtkinsonHyperlegibleNext_600SemiBold,
    AtkinsonHyperlegibleNext_700Bold,
  });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  const appearance = usePreferences((s) => s.appearance);

  // If fonts fail, continue with system fonts rather than blocking the app.
  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider scheme={appearance === 'system' ? undefined : appearance}>
        <Shell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
