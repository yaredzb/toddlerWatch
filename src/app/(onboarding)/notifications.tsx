import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text, toneColors, useTheme, type IconName, type Tone } from '../../design';
import { OnboardingStep } from '../../features/onboarding/components/OnboardingStep';
import { PhotoPanel } from '../../features/onboarding/components/PhotoPanel';
import { useNow } from '../../hooks/useNow';
import { mockImages } from '../../mocks/fixtures';
import { useSession } from '../../state/session';

const SAMPLES: { tone: Tone; icon: IconName; when: string; title: string; body: string }[] = [
  { tone: 'danger', icon: 'alert-outline', when: 'now', title: 'Cleaning spray within reach', body: 'Mia is reaching for a bottle by the shelves.' },
  { tone: 'caution', icon: 'eye-off-outline', when: '12 min ago', title: 'Mia is out of view', body: 'The robot is searching near the window.' },
];

/**
 * Records the caregiver's choice. Requesting the OS permission and registering a
 * push token (expo-notifications) is added with the backend integration.
 */
export default function NotificationsScreen() {
  const theme = useTheme();
  const now = useNow(30_000);
  const session = useSession((s) => s.session);
  const consentAt = useSession((s) => s.consentAt);
  const setNotifications = useSession((s) => s.setNotifications);

  if (!session) return <Redirect href="/sign-in" />;
  if (!consentAt) return <Redirect href="/consent" />;

  return (
    <OnboardingStep
      step={3}
      totalSteps={3}
      title="Hear about hazards right away"
      description="Only safety alerts and robot problems. Change this any time in Settings."
      visualMinHeight={220}
      visual={
        <PhotoPanel source={mockImages.livePlaying}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.color.scrim }]} />
          <View style={styles.lock} accessible accessibilityLabel="Example notifications: Cleaning spray within reach. Mia is out of view.">
            <Text style={styles.clock}>
              {new Date(now).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')}
            </Text>
            <View style={styles.stack}>
              {SAMPLES.map((n) => {
                const tone = toneColors(theme, n.tone);
                return (
                  <View key={n.title} style={[styles.note, { backgroundColor: theme.color.surface, borderRadius: theme.radius.md }]}>
                    <Icon name={n.icon} size={20} color={tone.fg} />
                    <View style={styles.flex}>
                      <View style={styles.noteHead}>
                        <Text variant="caption" color="muted" style={styles.flex}>
                          ToddlerWatch
                        </Text>
                        <Text variant="caption" color="subtle">
                          {n.when}
                        </Text>
                      </View>
                      <Text variant="calloutStrong" numberOfLines={1}>
                        {n.title}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {n.body}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </PhotoPanel>
      }
      footer={
        <>
          <Button label="Allow notifications" icon="bell-outline" onPress={() => setNotifications('allowed')} />
          <Button label="Not now" variant="ghost" onPress={() => setNotifications('denied')} />
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  lock: { flex: 1, justifyContent: 'space-between', padding: 14 },
  clock: { color: '#FFFFFF', fontSize: 44, lineHeight: 52, fontFamily: 'AtkinsonHyperlegibleNext_600SemiBold', textAlign: 'center', marginTop: 8 },
  stack: { gap: 8 },
  note: { flexDirection: 'row', gap: 10, padding: 10, alignItems: 'center' },
  noteHead: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
