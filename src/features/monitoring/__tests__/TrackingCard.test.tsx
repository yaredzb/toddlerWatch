import { screen } from '@testing-library/react-native';
import { isStale } from '../../../domain/supervision';
import { TrackingCard } from '../components/TrackingCard';
import { renderWithTheme } from '../../../test/render';
import { TEST_NOW, scenarioSnapshot } from '../../../test/fixtures';

function renderCard(id: Parameters<typeof scenarioSnapshot>[0]) {
  const snapshot = scenarioSnapshot(id);
  renderWithTheme(<TrackingCard snapshot={snapshot} stale={isStale(snapshot, TEST_NOW)} now={TEST_NOW} />);
}

describe('TrackingCard', () => {
  it('shows where the child is and how sure the system is', () => {
    renderCard('watching');
    expect(screen.getByText('Mia in view')).toBeOnTheScreen();
    expect(screen.getByText('High · 92%')).toBeOnTheScreen();
  });

  it('says when the child is out of view and for how long', () => {
    renderCard('tracking_lost');
    expect(screen.getByText('Mia is out of view')).toBeOnTheScreen();
    expect(screen.getByText(/Not seen for/)).toBeOnTheScreen();
  });

  it('refuses to show a position it cannot vouch for', () => {
    renderCard('disconnected');
    expect(screen.getByText('Position unknown')).toBeOnTheScreen();
    expect(screen.queryByText('Mia in view')).toBeNull();
  });
});
