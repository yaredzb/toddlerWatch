import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Icon, Text, TextField, useTheme } from '../../design';
import { appConfig } from '../../config/app';
import { OnboardingStep } from '../../features/onboarding/components/OnboardingStep';
import { PhotoPanel } from '../../features/onboarding/components/PhotoPanel';
import { mockImages } from '../../mocks/fixtures';
import { useSession } from '../../state/session';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInScreen() {
  const theme = useTheme();
  const signIn = useSession((s) => s.signIn);
  const signingIn = useSession((s) => s.signingIn);
  const serverError = useSession((s) => s.signInError);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const emailError = submitted && !EMAIL.test(email.trim()) ? 'Enter a valid email address.' : undefined;
  const passwordError = submitted && password.length === 0 ? 'Enter your password.' : undefined;

  async function onSubmit() {
    setSubmitted(true);
    if (!EMAIL.test(email.trim()) || password.length === 0) return;
    if (await signIn(email, password)) router.push('/consent');
  }

  return (
    <OnboardingStep
      step={1}
      totalSteps={3}
      title="Sign in"
      description="Use the caregiver account linked to your robot."
      visualMinHeight={110}
      visual={
        <PhotoPanel source={mockImages.onboardingHero} position="bottom">
          <View style={[styles.chip, { backgroundColor: theme.color.surface, borderRadius: theme.radius.pill }]}>
            <Icon name="robot-outline" size={16} color={theme.color.accent} />
            <Text variant="caption">JetHexa · Playroom</Text>
          </View>
        </PhotoPanel>
      }
      footer={
        <>
          <Button label="Sign in" loading={signingIn} onPress={onSubmit} />
          {appConfig.dataSource === 'mock' && (
            <Text variant="caption" color="subtle" align="center">
              Demo: any email with a password of 6+ characters.
            </Text>
          )}
        </>
      }
    >
      {serverError && <Banner live tone="danger" icon="alert-circle-outline" title="Couldn't sign in" message={serverError} />}

      <View style={{ gap: theme.space.lg }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={emailError}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          placeholder="name@example.com"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          error={passwordError}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  chip: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6 },
});
