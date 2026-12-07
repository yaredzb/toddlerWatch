import { act, fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useToast } from '../design';
import { services } from '../services';
import { useMonitoring } from '../state/monitoring';
import type { ScenarioId } from '../mocks/scenarios';
import { renderWithTheme } from '../test/render';
import { TEST_NOW, scenarioSnapshot } from '../test/fixtures';
import LiveScreen from '../app/(tabs)/live';
import AlertDetailScreen from '../app/alert/[id]';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

const initialMonitoring = useMonitoring.getState();

/** Puts a demo scenario into the store, as the live subscription would. */
function load(id: ScenarioId) {
  act(() => useMonitoring.setState({ snapshot: scenarioSnapshot(id) }));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(TEST_NOW);
});

afterEach(() => {
  act(() => {
    useMonitoring.setState(initialMonitoring, true);
    useToast.setState({ current: null });
  });
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('Live screen', () => {
  it('shows the feed, where the child is and the open alert', () => {
    load('alert');
    renderWithTheme(<LiveScreen />);
    expect(screen.getByLabelText('Playroom camera, Live')).toBeOnTheScreen();
    expect(screen.getByText('Latest alert')).toBeOnTheScreen();
    expect(screen.getByText('Cleaning spray within reach')).toBeOnTheScreen();
  });

  it('opens the alert from the latest alert row', () => {
    load('alert');
    renderWithTheme(<LiveScreen />);
    fireEvent.press(screen.getByRole('button', { name: /Cleaning spray within reach/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/alert/[id]', params: { id: 'evt-cleaner' } });
  });

  it('saves a snapshot and says where it went', async () => {
    const capture = jest.spyOn(services.robot, 'captureSnapshot').mockResolvedValue({ status: 'confirmed' });
    load('watching');
    renderWithTheme(<LiveScreen />);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Save snapshot' })));
    expect(capture).toHaveBeenCalledTimes(1);
    expect(useToast.getState().current?.text).toBe('Snapshot saved to Activity');
  });

  it('does not offer to save a snapshot of an old frame', () => {
    load('disconnected');
    renderWithTheme(<LiveScreen />);
    expect(screen.getByRole('button', { name: 'Save snapshot' })).toBeDisabled();
    expect(screen.getByText('This picture is out of date')).toBeOnTheScreen();
  });

  it('keeps Stop available when the connection is lost', () => {
    load('disconnected');
    renderWithTheme(<LiveScreen />);
    expect(screen.getByRole('button', { name: 'Stop robot' })).toBeEnabled();
  });
});

describe('Alert detail screen', () => {
  function open(id: string) {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id });
    renderWithTheme(<AlertDetailScreen />);
  }

  it('explains what was detected and what to do next', () => {
    load('alert');
    open('evt-cleaner');
    expect(screen.getByText('Cleaning spray within reach')).toBeOnTheScreen();
    expect(screen.getByText('Go to the playroom and put the bottle out of reach.')).toBeOnTheScreen();
  });

  it('acknowledges the alert and confirms it to the caregiver', async () => {
    const acknowledge = jest.fn().mockResolvedValue(true);
    load('alert');
    act(() => useMonitoring.setState({ acknowledge }));
    open('evt-cleaner');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: "I'm on it" })));
    expect(acknowledge).toHaveBeenCalledWith('evt-cleaner');
    expect(useToast.getState().current?.text).toBe('Alert acknowledged');
  });

  it('blocks acknowledging while offline and says why', () => {
    load('disconnected');
    open('evt-cleaner');
    expect(screen.getByRole('button', { name: "I'm on it" })).toBeDisabled();
    expect(screen.getByText('Offline')).toBeOnTheScreen();
  });

  it('handles a missing alert without crashing', () => {
    load('alert');
    open('does-not-exist');
    expect(screen.getByText('Alert not found')).toBeOnTheScreen();
  });
});
