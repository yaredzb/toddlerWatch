import { create } from 'zustand';
import { defaultScenarioId, type ScenarioId } from '../../mocks/scenarios';
import { services } from '../../services';
import { useMonitoring } from '../../state/monitoring';
import { useRobot } from '../../state/robot';

type ScenarioStore = {
  current: ScenarioId;
  select: (id: ScenarioId) => void;
};

/** Development only: switches the demo backend between scenarios. Picking one also switches the app to demo data. */
export const useScenario = create<ScenarioStore>((set) => ({
  current: services.mock.scenarioId ?? defaultScenarioId,
  select(id) {
    services.source.setMode('demo');
    useMonitoring.setState({ snapshot: null, acknowledgements: {}, monitoringRequest: null });
    useRobot.getState().resetStop();
    services.mock.setScenario(id);
    set({ current: id });
  },
}));
