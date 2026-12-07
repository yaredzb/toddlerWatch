import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * App-level configuration. Values can be overridden with EXPO_PUBLIC_* env vars
 * (for example in a .env file at the project root).
 */

/**
 * - demo: built-in demo scenarios only
 * - simulation: the ToddlerWatch gateway over rosbridge (Gazebo or the real robot)
 * - auto: start in demo and switch to the gateway as soon as it sends data
 */
export type DataSourceMode = 'demo' | 'simulation' | 'auto';

const ROSBRIDGE_PORT = 9090;

function parseMode(value: string | undefined): DataSourceMode | undefined {
  return value === 'demo' || value === 'simulation' || value === 'auto' ? value : undefined;
}

/**
 * Where rosbridge is expected when no URL is configured: the computer that serves
 * the app in development (the Expo dev server or the web page), which is usually
 * the same computer that runs the simulation.
 */
function defaultRosbridgeUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `ws://${window.location.hostname}:${ROSBRIDGE_PORT}`;
  }
  const hostUri = (Constants.expoConfig as { hostUri?: string } | null)?.hostUri;
  const host = hostUri?.split(':')[0];
  return `ws://${host || 'localhost'}:${ROSBRIDGE_PORT}`;
}

export const appConfig = {
  dataSource: parseMode(process.env.EXPO_PUBLIC_DATA_SOURCE) ?? (process.env.NODE_ENV === 'test' ? 'demo' : 'auto'),
  rosbridgeUrl: process.env.EXPO_PUBLIC_ROSBRIDGE_URL || defaultRosbridgeUrl(),
  /** Show the developer menu (scenario switcher, data source). On in development builds only. */
  devTools: __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === 'true',
  version: '1.0.0',
} as const;
