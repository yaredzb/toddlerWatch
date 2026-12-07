import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Checkbox, Icon, Text, useTheme, type IconName } from '../../design';
import { OnboardingStep } from '../../features/onboarding/components/OnboardingStep';
import { PhotoPanel } from '../../features/onboarding/components/PhotoPanel';
import { mockImages } from '../../mocks/fixtures';
import { useSession } from '../../state/session';

const POINTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'home-outline',
    title: 'Live video stays at home',
    body: 'Streams over your home network. Never recorded in the cloud.',
  },
  {
    icon: 'image-outline',
    title: 'Alert snapshots are saved',
    body: 'One snapshot per alert is kept in your account for review.',
  },
  {
    icon: 'account-eye-outline',
    title: 'You stay in charge',
    body: 'Detection can be wrong or miss things. Keep supervising directly.',
  },
];

export default function ConsentScreen() {
  const theme = useTheme();
  const session = useSession((s) => s.session);
  const acceptConsent = useSession((s) => s.acceptConsent);
  const signOut = useSession((s) => s.signOut);
  const [agreed, setAgreed] = useState(false);

  if (!session) return <Redirect href="/sign-in" />;

  return (
    <OnboardingStep
      step={2}
      totalSteps={3}
      title="Your child's privacy"
      visualMinHeight={120}
      visual={
        <PhotoPanel source={mockImages.livePlaying}>
          <View style={[styles.badge, { backgroundColor: theme.color.surface, borderRadius: theme.radius.md }]}>
            <Icon name="shield-home-outline" size={22} color={theme.color.accent} />
            <View style={styles.flex}>
              <Text variant="calloutStrong">Private by design</Text>
              <Text variant="caption" color="muted">
                Video never leaves your home network
              </Text>
            </View>
          </View>
        </PhotoPanel>
      }
      footer={
        <>
          <Checkbox checked={agreed} onChange={setAgreed} label="I understand and agree" />
          <Button
            label="Continue"
            disabled={!agreed}
            onPress={() => {
              acceptConsent();
              router.push('/notifications');
            }}
          />
          <Button
            label="Not now"
            variant="ghost"
            onPress={async () => {
              await signOut();
              router.dismissTo('/');
            }}
          />
        </>
      }
    >
      <View style={{ gap: theme.space.lg }}>
        {POINTS.map((point) => (
          <View key={point.title} style={styles.point}>
            <View style={styles.icon}>
              <Icon name={point.icon} size={22} color={theme.color.accent} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{point.title}</Text>
              <Text variant="callout" color="muted">
                {point.body}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: 14 },
  icon: { paddingTop: 1 },
  flex: { flex: 1, gap: 2 },
  badge: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
});
