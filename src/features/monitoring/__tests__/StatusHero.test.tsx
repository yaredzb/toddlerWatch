import { fireEvent, screen } from '@testing-library/react-native';
import { deriveSupervision } from '../../../domain/supervision';
import { scenarios } from '../../../mocks/scenarios';
import { StatusHero } from '../components/StatusHero';
import { renderWithTheme } from '../../../test/render';
import { TEST_NOW, scenarioSnapshot } from '../../../test/fixtures';

function renderHero(id: Parameters<typeof scenarioSnapshot>[0], onOpenAlert = jest.fn()) {
  const snapshot = scenarioSnapshot(id);
  const status = deriveSupervision(snapshot, TEST_NOW);
  renderWithTheme(<StatusHero status={status} snapshot={snapshot} now={TEST_NOW} onOpenAlert={onOpenAlert} />);
  return { onOpenAlert, snapshot };
}

describe('StatusHero', () => {
  it('asks the caregiver to act when a hazard is open', () => {
    const { onOpenAlert } = renderHero('alert');
    expect(screen.getByText('Needs attention')).toBeOnTheScreen();
    expect(screen.getByText('Check on Mia now')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Review alert' }));
    expect(onOpenAlert).toHaveBeenCalledWith('evt-cleaner');
  });

  it('says what it can see when watching, with no action button', () => {
    renderHero('watching');
    expect(screen.getByText('Watching')).toBeOnTheScreen();
    expect(screen.getByText('Mia is in view')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Review alert' })).toBeNull();
  });

  it('warns that monitoring is unavailable when data is old', () => {
    renderHero('disconnected');
    expect(screen.getByText('Unavailable')).toBeOnTheScreen();
    expect(screen.getByText('Monitoring unavailable')).toBeOnTheScreen();
    expect(screen.getByText(/Alerts will not reach you/)).toBeOnTheScreen();
  });

  it('shows how old the data is', () => {
    renderHero('disconnected');
    expect(screen.getByText('Updated 3 min ago')).toBeOnTheScreen();
  });

  it.each(scenarios.map((s) => s.id))('never tells the caregiver the child is safe (%s)', (id) => {
    renderHero(id);
    expect(screen.queryByText(/\bsafe\b/i)).toBeNull();
  });
});
