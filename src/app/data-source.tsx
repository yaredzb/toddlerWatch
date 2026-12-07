import { useState } from 'react';
import { View } from 'react-native';
import { Button, ListGroup, ListRow, Screen, SectionHeader, SegmentedControl, StatusPill, Text, TextField, useTheme } from '../design';
import type { DataSourceMode } from '../config/app';
import { connectionLabel, sourceLabel } from '../features/dev/dataSourceCopy';
import { useDataSource } from '../state/dataSource';

const MODE_HELP: Record<DataSourceMode, string> = {
  auto: 'Shows demo data until the simulation sends data, then switches to it. It does not switch back on its own.',
  simulation: 'Always uses the gateway over rosbridge. Shows a lost connection when it is not running.',
  demo: 'Uses the built-in demo scenarios. Nothing connects to the simulation.',
};

export default function DataSourceScreen() {
  const theme = useTheme();
  const { mode, active, connection, url, setMode, setUrl } = useDataSource();
  const [draft, setDraft] = useState(url);
  const status = connectionLabel(mode, connection);

  return (
    <Screen gap={theme.space.xxl}>
      <View style={{ gap: theme.space.md }}>
        <SegmentedControl<DataSourceMode>
          accessibilityLabel="Data source"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'simulation', label: 'Simulation' },
            { value: 'demo', label: 'Demo' },
          ]}
        />
        <Text variant="callout" color="muted">
          {MODE_HELP[mode]}
        </Text>
      </View>

      <ListGroup>
        <ListRow title="Showing" value={sourceLabel(active)} />
        <ListRow title="Gateway" isLast trailing={<StatusPill dot label={status.label} tone={status.tone} />} />
      </ListGroup>

      <View style={{ gap: theme.space.md }}>
        <SectionHeader title="Rosbridge address" />
        <TextField
          label="WebSocket URL"
          value={draft}
          onChangeText={setDraft}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="ws://192.168.1.20:9090"
          onSubmitEditing={() => setUrl(draft)}
        />
        <Button label="Use this address" variant="secondary" disabled={draft.trim() === url || !draft.trim()} onPress={() => setUrl(draft)} />
        <Text variant="caption" color="subtle">
          The computer running rosbridge (port 9090 by default). The phone must be on the same network. See docs/SIMULATION.md.
        </Text>
      </View>
    </Screen>
  );
}
