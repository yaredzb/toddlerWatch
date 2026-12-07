/**
 * App-level configuration. Values can be overridden with EXPO_PUBLIC_* env vars.
 */
export type DataSource = 'mock';

export const appConfig = {
  dataSource: (process.env.EXPO_PUBLIC_DATA_SOURCE as DataSource | undefined) ?? 'mock',
  /** Show the developer menu (scenario switcher). On in development builds only. */
  devTools: __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === 'true',
  version: '1.0.0',
} as const;
