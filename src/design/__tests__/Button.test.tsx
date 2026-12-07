import { fireEvent, screen } from '@testing-library/react-native';
import { Button } from '../components/Button';
import { renderWithTheme } from '../../test/render';

describe('Button', () => {
  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    renderWithTheme(<Button label="Save snapshot" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Save snapshot' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores taps while disabled and reports the state', () => {
    const onPress = jest.fn();
    renderWithTheme(<Button label="Save snapshot" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Save snapshot' });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('ignores taps while loading and reports busy', () => {
    const onPress = jest.fn();
    renderWithTheme(<Button label="Save snapshot" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Save snapshot' });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
  });
});
