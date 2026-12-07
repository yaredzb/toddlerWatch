import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
};

export function EmptyState({ icon, title, message }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={[styles.root, { paddingVertical: theme.space.xxxl, gap: theme.space.sm }]}>
      <View style={[styles.icon, { backgroundColor: theme.color.sunken, borderRadius: theme.radius.lg }]}>
        <Icon name={icon} size={26} color={theme.color.inkMuted} />
      </View>
      <Text variant="headline" align="center">
        {title}
      </Text>
      {message && (
        <Text variant="callout" color="muted" align="center" style={styles.message}>
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  icon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  message: { maxWidth: 300 },
});
