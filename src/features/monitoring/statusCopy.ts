import type { IconName, Tone } from '../../design';
import type { SupervisionStatus } from '../../domain/supervision';
import type { MonitoringSnapshot } from '../../domain/types';
import { formatAgo, formatClock, formatDuration } from '../../utils/time';

export type StatusPresentation = {
  tone: Tone;
  icon: IconName;
  /** One or two words for the status line. */
  label: string;
  title: string;
  detail: string;
};

/**
 * Caregiver-facing wording for each supervision state.
 * Wording never claims the child is safe; it says what the system can and cannot see.
 */
export function presentStatus(
  status: SupervisionStatus,
  snapshot: MonitoringSnapshot | null,
  now: number,
): StatusPresentation {
  const name = snapshot?.child.name ?? 'your child';

  switch (status.kind) {
    case 'connecting':
      return {
        tone: 'neutral',
        icon: 'access-point-network',
        label: 'Connecting',
        title: 'Connecting to the playroom',
        detail: 'Waiting for the first update from the robot. Supervise directly until it connects.',
      };
    case 'unavailable':
      return {
        tone: 'caution',
        icon: status.reason === 'robot_offline' ? 'robot-off-outline' : 'access-point-network-off',
        label: 'Unavailable',
        title: status.reason === 'robot_offline' ? 'Robot is offline' : 'Monitoring unavailable',
        detail: `No update since ${formatClock(status.lastHeartbeatAt)} (${formatAgo(status.lastHeartbeatAt, now)}). Alerts will not reach you. Check on ${name} directly.`,
      };
    case 'paused':
      return {
        tone: 'neutral',
        icon: 'pause-circle-outline',
        label: 'Paused',
        title: 'Monitoring paused',
        detail: 'No new alerts while paused. Resume when you step away.',
      };
    case 'attention':
      return {
        tone: status.event.severity === 'high' ? 'danger' : 'caution',
        icon: 'alert-outline',
        label: 'Needs attention',
        title: `Check on ${name} now`,
        detail: `${status.event.title} · ${formatAgo(status.event.occurredAt, now)}`,
      };
    case 'uncertain': {
      const since = formatDuration(now - status.since);
      if (status.reason === 'camera_unavailable') {
        return {
          tone: 'caution',
          icon: 'camera-off-outline',
          label: 'Uncertain',
        title: 'Camera unavailable',
          detail: 'The robot is online but cannot see the room. Hazards may be missed.',
        };
      }
      const where = snapshot?.tracking.location ? ` ${snapshot.tracking.location}.` : '';
      return {
        tone: 'caution',
        icon: 'eye-off-outline',
        label: 'Uncertain',
        title: status.reason === 'searching' ? `Looking for ${name}` : `${name} is out of view`,
        detail: `Not seen for ${since}.${where} The robot is searching.`,
      };
    }
    case 'watching': {
      const where = snapshot?.tracking.location ? ` · ${snapshot.tracking.location}` : '';
      return {
        tone: 'ok',
        icon: 'eye-outline',
        label: 'Watching',
        title: `${name} is in view`,
        detail: `In view for ${formatDuration(now - status.since)}${where}`,
      };
    }
  }
}
