import type { IconName, Tone } from '../../design';
import type { CareEvent, Severity } from '../../domain/types';
import type { OverlayTone } from './components/DetectionOverlay';

export function severityTone(severity: Severity): Tone {
  switch (severity) {
    case 'high':
      return 'danger';
    case 'medium':
      return 'caution';
    default:
      return 'neutral';
  }
}

export function eventIcon(event: CareEvent): IconName {
  switch (event.category) {
    case 'hazard':
      return 'alert-outline';
    case 'risky_action':
      return 'human-child';
    case 'tracking':
      return 'eye-off-outline';
    case 'robot':
      return 'robot-outline';
    case 'snapshot':
      return 'camera-outline';
  }
}

/** Colour of hazard boxes drawn on snapshots. */
export function severityOverlay(severity: Severity): OverlayTone {
  return severity === 'high' ? 'danger' : severity === 'medium' ? 'caution' : 'neutral';
}
