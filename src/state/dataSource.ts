import { create } from 'zustand';
import type { DataSourceMode } from '../config/app';
import { services } from '../services';
import type { SourceState } from '../services/SwitchingBackend';

type DataSourceStore = SourceState & {
  setMode: (mode: DataSourceMode) => void;
  setUrl: (url: string) => void;
};

/** Which backend feeds the app (demo or simulation gateway) and how the connection is doing. */
export const useDataSource = create<DataSourceStore>(() => ({
  ...services.source.current,
  setMode: (mode) => services.source.setMode(mode),
  setUrl: (url) => services.source.setUrl(url.trim()),
}));

services.source.onState((state) => useDataSource.setState(state));
