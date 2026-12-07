import { appConfig } from '../config/app';
import { MockAuth } from './mock/MockAuth';
import { MockBackend } from './mock/MockBackend';
import type { Services } from './types';

/**
 * Chooses service implementations. To go live, add Supabase / gateway
 * implementations of the interfaces in ./types and return them here.
 * Screens and stores never import a concrete implementation.
 */
function createServices(): Services & { mock?: MockBackend } {
  switch (appConfig.dataSource) {
    case 'mock':
    default: {
      const backend = new MockBackend();
      return { monitoring: backend, robot: backend, auth: new MockAuth(), mock: backend };
    }
  }
}

export const services = createServices();
export type { Services } from './types';
