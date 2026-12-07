import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement, PropsWithChildren } from 'react';
import { ThemeProvider } from '../design';
import type { ColorScheme } from '../design';

/** Renders inside the app theme, the way every screen is mounted. */
export function renderWithTheme(ui: ReactElement, options: RenderOptions & { scheme?: ColorScheme } = {}) {
  const { scheme = 'light', ...rest } = options;
  const Wrapper = ({ children }: PropsWithChildren) => <ThemeProvider scheme={scheme}>{children}</ThemeProvider>;
  return render(ui, { wrapper: Wrapper, ...rest });
}
