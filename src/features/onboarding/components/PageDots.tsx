import { View } from 'react-native';
import { useTheme } from '../../../design';

export function PageDots({ count, index }: { count: number; index: number }) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`Page ${index + 1} of ${count}`}
      style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === index ? 22 : 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: i === index ? theme.color.accent : theme.color.borderStrong,
          }}
        />
      ))}
    </View>
  );
}
