import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, ListGroup, ListRow, Screen, SectionHeader, SegmentedControl, Switch, Text, useTheme } from '../design';
import { appConfig } from '../config/app';
import { connectionLabel, sourceLabel } from '../features/dev/dataSourceCopy';
import { useScenario } from '../features/dev/useScenario';
import { useDataSource } from '../state/dataSource';
import { findScenario } from '../mocks/scenarios';
import { usePreferences } from '../state/preferences';
import { useSession } from '../state/session';
import { confirmAction } from '../utils/confirm';

export default function SettingsScreen() {
  const theme = useTheme();
  const session = useSession((s) => s.session);
  const consentAt = useSession((s) => s.consentAt);
  const notifications = useSession((s) => s.notifications);
  const setNotifications = useSession((s) => s.setNotifications);
  const withdrawConsent = useSession((s) => s.withdrawConsent);
  const signOut = useSession((s) => s.signOut);
  const scenario = useScenario((s) => s.current);
  const source = useDataSource();
  const appearance = usePreferences((s) => s.appearance);
  const setAppearance = usePreferences((s) => s.setAppearance);

  return (
    <Screen gap={theme.space.xxl}>
      <Card>
        <View style={styles.account}>
          <Avatar name={session?.name ?? 'Caregiver'} size={52} />
          <View style={styles.flex}>
            <Text variant="headline">{session?.name ?? 'Caregiver'}</Text>
            <Text variant="callout" color="muted">
              {session?.email}
            </Text>
          </View>
        </View>
      </Card>

      <View>
        <SectionHeader title="Notifications" />
        <ListGroup>
          <ListRow
            icon="bell-outline"
            title="Safety alerts"
            subtitle="Hazards, risky actions and tracking loss"
            isLast
            trailing={
              <Switch
                value={notifications === 'allowed'}
                onValueChange={(on) => setNotifications(on ? 'allowed' : 'denied')}
                accessibilityLabel="Safety alerts"
              />
            }
          />
        </ListGroup>
      </View>

      <View>
        <SectionHeader title="Appearance" />
        <SegmentedControl
          accessibilityLabel="Appearance"
          value={appearance}
          onChange={setAppearance}
          options={[
            { value: 'system', label: 'System', icon: 'cellphone' },
            { value: 'light', label: 'Light', icon: 'white-balance-sunny' },
            { value: 'dark', label: 'Dark', icon: 'weather-night' },
          ]}
        />
      </View>

      <View>
        <SectionHeader title="Privacy" />
        <ListGroup>
          <ListRow
            icon="shield-account-outline"
            title="Monitoring consent"
            value={consentAt ? `Given ${new Date(consentAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}` : 'Not given'}
          />
          <ListRow
            icon="home-outline"
            title="Live video"
            subtitle="Streams on your home network only. Never recorded in the cloud."
          />
          <ListRow
            icon="shield-off-outline"
            title="Withdraw consent"
            subtitle="Stops monitoring and returns you to setup"
            isLast
            onPress={() =>
              confirmAction(
                'Withdraw consent?',
                'Monitoring stops and you will need to agree again before using ToddlerWatch.',
                'Withdraw',
                withdrawConsent,
              )
            }
          />
        </ListGroup>
      </View>

      {appConfig.devTools && (
        <View>
          <SectionHeader title="Developer" />
          <ListGroup>
            <ListRow
              icon="lan-connect"
              title="Data source"
              value={source.mode === 'demo' ? 'Demo' : `${sourceLabel(source.active)} · ${connectionLabel(source.mode, source.connection).label}`}
              onPress={() => router.push('/data-source')}
            />
            <ListRow icon="flask-outline" title="Demo scenario" value={findScenario(scenario).name} isLast onPress={() => router.push('/dev')} />
          </ListGroup>
        </View>
      )}

      <View style={{ gap: theme.space.md }}>
        <Button
          label="Sign out"
          variant="secondary"
          icon="logout"
          onPress={() => confirmAction('Sign out?', 'Monitoring stops on this phone until you sign in again.', 'Sign out', () => void signOut())}
        />
        <Text variant="caption" color="subtle" align="center">
          ToddlerWatch {appConfig.version} · Assists supervision. Does not replace it.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1, gap: 2 },
});
