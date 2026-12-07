import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { layout, palettes, radius, space, typeScale, type ColorScheme, type Palette } from './tokens';

export type Theme = {
  scheme: ColorScheme;
  color: Palette;
  space: typeof space;
  radius: typeof radius;
  type: typeof typeScale;
  layout: typeof layout;
};

function buildTheme(scheme: ColorScheme): Theme {
  return { scheme, color: palettes[scheme], space, radius, type: typeScale, layout };
}

const ThemeContext = createContext<Theme>(buildTheme('light'));

export function ThemeProvider({ children, scheme }: PropsWithChildren<{ scheme?: ColorScheme }>) {
  const system = useColorScheme();
  const resolved: ColorScheme = scheme ?? (system === 'dark' ? 'dark' : 'light');
  const theme = useMemo(() => buildTheme(resolved), [resolved]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * Creates a themed StyleSheet hook.
 * Usage: `const useStyles = makeStyles((t) => ({ root: { backgroundColor: t.color.surface } }));`
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(factory: (theme: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
  };
}
