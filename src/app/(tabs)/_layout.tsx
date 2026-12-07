import { Tabs } from 'expo-router';
import { Icon, fontFamily, useTheme, type IconName } from '../../design';
import { unacknowledgedCount } from '../../domain/events';
import { useMonitoring } from '../../state/monitoring';

function tabIcon(outline: IconName, filled: IconName) {
  function TabIcon({ color, focused }: { color: string; focused: boolean }) {
    return <Icon name={focused ? filled : outline} size={24} color={color} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const theme = useTheme();
  const unread = useMonitoring((s) => (s.snapshot ? unacknowledgedCount(s.snapshot.events) : 0));

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.color.accent,
        tabBarInactiveTintColor: theme.color.inkMuted,
        tabBarLabelStyle: { fontFamily: fontFamily.semibold, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: theme.color.surface,
          borderTopColor: theme.color.border,
        },
        tabBarBadgeStyle: { fontFamily: fontFamily.semibold, fontSize: 11, backgroundColor: theme.color.danger, color: '#FFFFFF' },
        sceneStyle: { backgroundColor: theme.color.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-variant-outline', 'home-variant') }} />
      <Tabs.Screen name="live" options={{ title: 'Live', tabBarIcon: tabIcon('video-outline', 'video') }} />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: tabIcon('bell-outline', 'bell'),
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarAccessibilityLabel: unread > 0 ? `Activity, ${unread} need review` : 'Activity',
        }}
      />
      <Tabs.Screen name="robot" options={{ title: 'Robot', tabBarIcon: tabIcon('robot-outline', 'robot') }} />
    </Tabs>
  );
}
