import { Stack } from 'expo-router';
import { appConfig } from '../config/app';
import { useTheme } from '../design';
import { selectOnboarded, useSession } from '../state/session';

export function RootNavigator() {
  const onboarded = useSession(selectOnboarded);
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: theme.type.headline.fontFamily, fontSize: 17 },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: theme.color.background },
      }}
    >
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
        <Stack.Screen name="alert/[id]" options={{ title: 'Alert' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Protected guard={appConfig.devTools}>
          <Stack.Screen name="dev" options={{ title: 'Demo scenarios', presentation: 'modal' }} />
          <Stack.Screen name="data-source" options={{ title: 'Data source' }} />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}
