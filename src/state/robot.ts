import { create } from 'zustand';
import type { CommandResult, RobotCommand } from '../domain/types';
import { services } from '../services';

export type StopState = 'idle' | 'pending' | 'confirmed' | 'failed' | 'unconfirmed';

type RobotStore = {
  /** The non-movement command currently awaiting acknowledgment. */
  pending: RobotCommand['type'] | null;
  stopState: StopState;
  send: (command: Exclude<RobotCommand, { type: 'emergency_stop' }>) => Promise<CommandResult>;
  emergencyStop: () => Promise<CommandResult>;
  resetStop: () => void;
};

export const useRobot = create<RobotStore>((set, get) => ({
  pending: null,
  stopState: 'idle',

  async send(command) {
    const tracked = command.type !== 'move';
    if (tracked) {
      if (get().pending) return { status: 'failed', reason: 'Another command is in progress.' };
      set({ pending: command.type, stopState: 'idle' });
    }
    try {
      return await services.robot.send(command);
    } catch {
      return { status: 'failed', reason: 'Could not reach the robot.' };
    } finally {
      if (tracked) set({ pending: null });
    }
  },

  /** Always attempted, even when the connection looks stale. */
  async emergencyStop() {
    if (get().stopState === 'pending') return { status: 'unconfirmed' };
    set({ stopState: 'pending' });
    let result: CommandResult;
    try {
      result = await services.robot.send({ type: 'emergency_stop' });
    } catch {
      result = { status: 'failed', reason: 'Could not reach the robot.' };
    }
    set({ stopState: result.status });
    return result;
  },

  resetStop: () => set({ stopState: 'idle' }),
}));

services.source.onBeforeSwitch(() => useRobot.getState().resetStop());
