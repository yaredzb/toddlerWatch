import { router } from 'expo-router';
import { View } from 'react-native';
import { Avatar, EmptyState, ListGroup, Screen, ScreenHeader, SectionHeader, useTheme } from '../../design';
import { sortNewestFirst } from '../../domain/events';
import { AlertListItem, AlertListItemSkeleton } from '../../features/alerts/components/AlertListItem';
import { CameraView } from '../../features/monitoring/components/CameraView';
import { MonitoringToggle } from '../../features/monitoring/components/MonitoringToggle';
import { StatusHero, StatusHeroSkeleton } from '../../features/monitoring/components/StatusHero';
import { VitalsStrip } from '../../features/monitoring/components/VitalsStrip';
import { useSupervision } from '../../hooks/useSupervision';
import { useSession } from '../../state/session';

const RECENT_LIMIT = 3;

export default function HomeScreen() {
  const theme = useTheme();
  const { snapshot, status, stale, now, canCommand } = useSupervision();
  const caregiver = useSession((s) => s.session);
  const recent = snapshot ? sortNewestFirst(snapshot.events).slice(0, RECENT_LIMIT) : [];
  const openAlert = (id: string) => router.push({ pathname: '/alert/[id]', params: { id } });

  return (
    <Screen edgeTop>
      <ScreenHeader
        eyebrow={new Date(now).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
        title={snapshot ? `${snapshot.child.name}'s ${snapshot.room.toLowerCase()}` : 'Playroom'}
        trailing={
          <Avatar
            name={caregiver?.name ?? 'Caregiver'}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Account and settings"
          />
        }
      />

      {snapshot ? <StatusHero status={status} snapshot={snapshot} now={now} onOpenAlert={openAlert} /> : <StatusHeroSkeleton />}

      <View style={{ gap: theme.space.md }}>
        <CameraView snapshot={snapshot} stale={stale} now={now} onPress={() => router.navigate('/live')} />
        <VitalsStrip snapshot={snapshot} stale={stale} onPress={() => router.navigate('/robot')} />
      </View>

      <View>
        <SectionHeader title="Recent activity" actionLabel={recent.length ? 'See all' : undefined} onAction={() => router.navigate('/activity')} />
        {!snapshot ? (
          <ListGroup>
            <AlertListItemSkeleton />
            <AlertListItemSkeleton isLast />
          </ListGroup>
        ) : recent.length ? (
          <ListGroup>
            {recent.map((event, i) => (
              <AlertListItem
                key={event.id}
                event={event}
                now={now}
                relative
                isLast={i === recent.length - 1}
                onPress={() => openAlert(event.id)}
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState icon="bell-check-outline" title="No activity yet" message="Alerts and robot events will appear here." />
        )}
      </View>

      <MonitoringToggle snapshot={snapshot} canCommand={canCommand} />
    </Screen>
  );
}
