import { act, fireEvent, screen } from '@testing-library/react-native';
import { useRobot } from '../../../state/robot';
import { EmergencyStop } from '../components/EmergencyStop';
import { renderWithTheme } from '../../../test/render';

const initial = useRobot.getState();

describe('EmergencyStop', () => {
  afterEach(() => act(() => useRobot.setState(initial, true)));

  it('sends stop when tapped', async () => {
    const emergencyStop = jest.fn().mockResolvedValue({ status: 'confirmed' });
    useRobot.setState({ emergencyStop });
    renderWithTheme(<EmergencyStop />);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Stop robot' })));
    expect(emergencyStop).toHaveBeenCalledTimes(1);
  });

  it('stays enabled even before any connection is known', () => {
    renderWithTheme(<EmergencyStop />);
    expect(screen.getByRole('button', { name: 'Stop robot' })).toBeEnabled();
  });

  it('warns that the robot may still be moving when stop is not confirmed', () => {
    useRobot.setState({ stopState: 'unconfirmed' });
    renderWithTheme(<EmergencyStop />);
    expect(screen.getByText('Stop not confirmed')).toBeOnTheScreen();
    expect(screen.getByText(/It may still be moving/)).toBeOnTheScreen();
  });

  it('reports a rejected stop', () => {
    useRobot.setState({ stopState: 'failed' });
    renderWithTheme(<EmergencyStop />);
    expect(screen.getByText('Stop failed')).toBeOnTheScreen();
  });
});
