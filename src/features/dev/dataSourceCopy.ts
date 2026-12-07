import type { DataSourceMode } from '../../config/app';
import type { Tone } from '../../design';
import type { ConnectionState } from '../../services/sim/RosbridgeClient';
import type { ActiveSource } from '../../services/SwitchingBackend';

export function sourceLabel(active: ActiveSource): string {
  return active === 'simulation' ? 'Simulation' : 'Demo data';
}

export function connectionLabel(mode: DataSourceMode, connection: ConnectionState): { label: string; tone: Tone } {
  if (mode === 'demo') return { label: 'Off', tone: 'neutral' };
  switch (connection) {
    case 'connected':
      return { label: 'Connected', tone: 'ok' };
    case 'unreachable':
      return { label: 'Not reachable', tone: 'caution' };
    default:
      return { label: 'Connecting', tone: 'neutral' };
  }
}
