import { appConfig } from '../config/app';
import { MockAuth } from './mock/MockAuth';
import { MockBackend } from './mock/MockBackend';
import { RosbridgeClient } from './sim/RosbridgeClient';
import { SimBackend } from './sim/SimBackend';
import { SwitchingBackend } from './SwitchingBackend';
import type { Services } from './types';

/**
 * Chooses service implementations. Screens and stores never import a concrete one.
 *
 * The demo backend and the rosbridge gateway (Gazebo simulation or the real robot)
 * sit behind one switch, so the source can change while the app runs.
 * Sign-in stays on the demo service until Supabase Auth is added.
 */
function createServices(): Services & { mock: MockBackend; source: SwitchingBackend } {
  const mock = new MockBackend();
  const sim = new SimBackend(new RosbridgeClient(appConfig.rosbridgeUrl));
  const source = new SwitchingBackend(mock, sim, appConfig.dataSource);
  return { monitoring: source, robot: source, video: source, auth: new MockAuth(), mock, source };
}

export const services = createServices();
export type { Services } from './types';
