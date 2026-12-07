import { create } from 'zustand';
import type { MonitoringSnapshot, MonitoringState } from '../domain/types';
import { services } from '../services';

export type RequestState = 'pending' | 'failed' | 'unconfirmed';

type MonitoringStore = {
  snapshot: MonitoringSnapshot | null;
  error: string | null;
  /** Per-event acknowledgment requests still in flight or failed. */
  acknowledgements: Record<string, RequestState | undefined>;
  monitoringRequest: RequestState | null;
  connect: () => () => void;
  acknowledge: (eventId: string) => Promise<boolean>;
  setMonitoring: (state: MonitoringState) => Promise<boolean>;
  reset: () => void;
};

export const useMonitoring = create<MonitoringStore>((set, get) => ({
  snapshot: null,
  error: null,
  acknowledgements: {},
  monitoringRequest: null,

  connect() {
    return services.monitoring.subscribe(
      (snapshot) => set({ snapshot, error: null }),
      (error) => set({ error: error.message }),
    );
  },

  async acknowledge(eventId) {
    if (get().acknowledgements[eventId] === 'pending') return false;
    set((s) => ({ acknowledgements: { ...s.acknowledgements, [eventId]: 'pending' } }));
    const result = await services.monitoring.acknowledge(eventId);
    set((s) => ({
      acknowledgements: {
        ...s.acknowledgements,
        [eventId]: result.status === 'confirmed' ? undefined : result.status,
      },
    }));
    return result.status === 'confirmed';
  },

  async setMonitoring(state) {
    if (get().monitoringRequest === 'pending') return false;
    set({ monitoringRequest: 'pending' });
    const result = await services.monitoring.setMonitoring(state);
    set({ monitoringRequest: result.status === 'confirmed' ? null : result.status });
    return result.status === 'confirmed';
  },

  reset: () => set({ snapshot: null, error: null, acknowledgements: {}, monitoringRequest: null }),
}));

// A new source starts from nothing: no carried-over snapshot or pending requests.
services.source.onBeforeSwitch(() => useMonitoring.getState().reset());
