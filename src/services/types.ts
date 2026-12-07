import type { CaregiverSession, CommandResult, MonitoringSnapshot, MonitoringState, RobotCommand } from '../domain/types';

export type Unsubscribe = () => void;

/**
 * Live view of the playroom. Production: Supabase Realtime (events, status)
 * plus the gateway heartbeat. Mock: scenario-driven timers.
 */
export interface MonitoringSource {
  subscribe(listener: (snapshot: MonitoringSnapshot) => void, onError?: (error: Error) => void): Unsubscribe;
  acknowledge(eventId: string): Promise<CommandResult>;
  setMonitoring(state: MonitoringState): Promise<CommandResult>;
}

/**
 * Commands to the robot. Production: the gateway service on the vision PC over the LAN,
 * which relays to ROS and returns an acknowledgment. Never routed through the cloud.
 */
export interface RobotGateway {
  send(command: RobotCommand): Promise<CommandResult>;
  captureSnapshot(): Promise<CommandResult>;
}

/** Caregiver authentication. Production: Supabase Auth. */
export interface AuthService {
  signIn(email: string, password: string): Promise<CaregiverSession>;
  signOut(): Promise<void>;
}

export type Services = {
  monitoring: MonitoringSource;
  robot: RobotGateway;
  auth: AuthService;
};
