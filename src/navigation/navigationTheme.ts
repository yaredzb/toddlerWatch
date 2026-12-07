import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from '@react-navigation/native';
import { useMemo } from 'react';
import { fontFamily, useTheme } from '../design';

/** Maps design tokens onto React Navigation so headers and tab bars match the app. */
export function useNavigationTheme(): NavigationTheme {
  const theme = useTheme();
  return useMemo(() => {
    const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: theme.scheme === 'dark',
      colors: {
        ...base.colors,
        primary: theme.color.accent,
        background: theme.color.background,
        card: theme.color.background,
        text: theme.color.ink,
        border: theme.color.border,
        notification: theme.color.danger,
      },
      fonts: {
        regular: { fontFamily: fontFamily.regular, fontWeight: '400' },
        medium: { fontFamily: fontFamily.medium, fontWeight: '500' },
        bold: { fontFamily: fontFamily.semibold, fontWeight: '600' },
        heavy: { fontFamily: fontFamily.bold, fontWeight: '700' },
      },
    };
  }, [theme]);
}
