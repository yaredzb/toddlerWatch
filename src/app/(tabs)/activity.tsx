import { router } from 'expo-router';
import { View } from 'react-native';
import { EmptyState, ListGroup, Screen, ScreenHeader, SectionHeader, StatusPill, useTheme } from '../../design';
import { groupByDay, unacknowledgedCount } from '../../domain/events';
import { AlertListItem, AlertListItemSkeleton } from '../../features/alerts/components/AlertListItem';
import { useSupervision } from '../../hooks/useSupervision';
import { formatDayLabel } from '../../utils/time';

export default function ActivityScreen() {
  const theme = useTheme();
  const { snapshot, now } = useSupervision();
  const groups = snapshot ? groupByDay(snapshot.events) : [];
  const unread = snapshot ? unacknowledgedCount(snapshot.events) : 0;

  return (
    <Screen edgeTop gap={theme.space.xxl}>
      <View style={{ gap: theme.space.sm }}>
        <ScreenHeader title="Activity" eyebrow="Alerts and events" />
        {snapshot && (
          <StatusPill
            tone={unread ? 'accent' : 'neutral'}
            icon={unread ? 'bell-ring-outline' : 'bell-check-outline'}
            label={unread ? `${unread} to review` : 'All reviewed'}
          />
        )}
      </View>

      {!snapshot && (
        <ListGroup>
          <AlertListItemSkeleton />
          <AlertListItemSkeleton />
          <AlertListItemSkeleton isLast />
        </ListGroup>
      )}

      {snapshot && groups.length === 0 && (
        <EmptyState
          icon="bell-check-outline"
          title="No activity yet"
          message="Hazards, tracking changes and robot events will be listed here with snapshots."
        />
      )}

      {groups.map((group) => (
        <View key={group.dayStart}>
          <SectionHeader title={formatDayLabel(group.dayStart, now)} />
          <ListGroup>
            {group.events.map((event, i) => (
              <AlertListItem
                key={event.id}
                event={event}
                now={now}
                isLast={i === group.events.length - 1}
                onPress={() => router.push({ pathname: '/alert/[id]', params: { id: event.id } })}
              />
            ))}
          </ListGroup>
        </View>
      ))}
    </Screen>
  );
}
