import { act, fireEvent, screen } from '@testing-library/react-native';
import { ConfirmHost, useConfirm } from '../../../design';
import { useMonitoring } from '../../../state/monitoring';
import { MonitoringToggle } from '../components/MonitoringToggle';
import { renderWithTheme } from '../../../test/render';
import { scenarioSnapshot } from '../../../test/fixtures';

const initial = useMonitoring.getState();

function renderToggle(id: 'watching' | 'paused', setMonitoring = jest.fn().mockResolvedValue(true)) {
  useMonitoring.setState({ setMonitoring });
  renderWithTheme(
    <>
      <MonitoringToggle snapshot={scenarioSnapshot(id)} canCommand />
      <ConfirmHost />
    </>,
  );
  return setMonitoring;
}

describe('MonitoringToggle', () => {
  afterEach(() =>
    act(() => {
      useMonitoring.setState(initial, true);
      useConfirm.getState().dismiss();
    }),
  );

  it('asks before pausing, because alerts stop', async () => {
    const setMonitoring = renderToggle('watching');
    fireEvent.press(screen.getByRole('button', { name: 'Pause monitoring' }));
    expect(setMonitoring).not.toHaveBeenCalled();
    expect(screen.getByText('Pause monitoring?')).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Pause' })));
    expect(setMonitoring).toHaveBeenCalledWith('paused');
  });

  it('resumes straight away, since resuming adds protection', async () => {
    const setMonitoring = renderToggle('paused');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Resume monitoring' })));
    expect(setMonitoring).toHaveBeenCalledWith('active');
    expect(screen.queryByText('Pause monitoring?')).toBeNull();
  });
});
