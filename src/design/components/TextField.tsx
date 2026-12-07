import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { fontFamily } from '../tokens';
import { useTheme } from '../theme';
import { Text } from './Text';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function TextField({ label, error, style, ...rest }: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? theme.color.danger : focused ? theme.color.accent : theme.color.border;

  return (
    <View style={styles.root}>
      <Text variant="calloutStrong" color="muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.color.inkSubtle}
        selectionColor={theme.color.accent}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            borderRadius: theme.radius.md,
            backgroundColor: theme.color.surface,
            color: theme.color.ink,
            fontFamily: fontFamily.regular,
          },
          style,
        ]}
      />
      {error && (
        <Text variant="callout" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  input: { minHeight: 52, paddingHorizontal: 14, fontSize: 16 },
});
