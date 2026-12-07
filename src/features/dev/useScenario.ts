import { create } from 'zustand';
import { defaultScenarioId, type ScenarioId } from '../../mocks/scenarios';
import { services } from '../../services';
import { useMonitoring } from '../../state/monitoring';
import { useRobot } from '../../state/robot';

type ScenarioStore = {
  current: ScenarioId;
  select: (id: ScenarioId) => void;
};

/** Development only: switches the mock backend between demo scenarios. */
export const useScenario = create<ScenarioStore>((set) => ({
  current: services.mock?.scenarioId ?? defaultScenarioId,
  select(id) {
    if (!services.mock) return;
    useMonitoring.setState({ snapshot: null, acknowledgements: {}, monitoringRequest: null });
    useRobot.getState().resetStop();
    services.mock.setScenario(id);
    set({ current: id });
  },
}));
