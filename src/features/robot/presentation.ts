import type { IconName, Tone } from '../../design';
import type { RobotActivity, RobotState } from '../../domain/types';

export const activityLabel: Record<RobotActivity, string> = {
  patrolling: 'Patrolling',
  following: 'Following',
  idle: 'Idle',
  manual: 'Manual control',
  returning: 'Returning',
  stopped: 'Stopped',
};

export function batteryTone(level: number): Tone {
  if (level <= 0.15) return 'danger';
  if (level <= 0.3) return 'caution';
  return 'ok';
}

export function batteryIcon(battery: RobotState['battery']): IconName {
  if (battery.charging) return 'battery-charging';
  const step = Math.max(1, Math.min(10, Math.round(battery.level * 10))) * 10;
  return step === 100 ? 'battery' : (`battery-${step}` as IconName);
}

export const signalLabel: Record<RobotState['signal'], string> = {
  strong: 'Strong',
  fair: 'Fair',
  weak: 'Weak',
};

export function signalIcon(signal: RobotState['signal']): IconName {
  return signal === 'strong' ? 'wifi-strength-4' : signal === 'fair' ? 'wifi-strength-2' : 'wifi-strength-1';
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
