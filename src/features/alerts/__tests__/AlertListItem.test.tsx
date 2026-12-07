import { fireEvent, screen } from '@testing-library/react-native';
import { AlertListItem } from '../components/AlertListItem';
import { renderWithTheme } from '../../../test/render';
import { TEST_NOW, scenarioSnapshot } from '../../../test/fixtures';

const events = scenarioSnapshot('alert').events;
const hazard = events.find((e) => e.id === 'evt-cleaner')!;

describe('AlertListItem', () => {
  it('states the risk level in words, not only colour', () => {
    renderWithTheme(<AlertListItem event={hazard} now={TEST_NOW} onPress={jest.fn()} relative />);
    expect(screen.getByText('Cleaning spray within reach')).toBeOnTheScreen();
    expect(screen.getByText(/High risk/)).toBeOnTheScreen();
  });

  it('tells screen readers when an alert still needs review', () => {
    renderWithTheme(<AlertListItem event={hazard} now={TEST_NOW} onPress={jest.fn()} relative />);
    expect(screen.getByRole('button', { name: /^Needs review\. High risk\. Cleaning spray within reach/ })).toBeOnTheScreen();
  });

  it('opens the alert on tap', () => {
    const onPress = jest.fn();
    renderWithTheme(<AlertListItem event={hazard} now={TEST_NOW} onPress={onPress} />);
    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalled();
  });

  it('drops the review marker once acknowledged', () => {
    renderWithTheme(<AlertListItem event={{ ...hazard, acknowledgedAt: TEST_NOW }} now={TEST_NOW} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: /^High risk\./ })).toBeOnTheScreen();
  });
});
