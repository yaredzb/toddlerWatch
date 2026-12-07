import { act, fireEvent, screen } from '@testing-library/react-native';
import { DirectionPad } from '../components/DirectionPad';
import { renderWithTheme } from '../../../test/render';

describe('DirectionPad', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('moves only while the button is held', () => {
    const onMove = jest.fn();
    renderWithTheme(<DirectionPad disabled={false} onMove={onMove} />);
    const forward = screen.getByRole('button', { name: 'Forward' });
    fireEvent(forward, 'pressIn');
    expect(onMove).toHaveBeenLastCalledWith('forward');
    act(() => jest.advanceTimersByTime(1000));
    const whileHeld = onMove.mock.calls.length;
    expect(whileHeld).toBeGreaterThan(1);
    fireEvent(forward, 'pressOut');
    act(() => jest.advanceTimersByTime(2000));
    expect(onMove).toHaveBeenCalledTimes(whileHeld);
  });

  it('sends nothing while controls are unavailable', () => {
    const onMove = jest.fn();
    renderWithTheme(<DirectionPad disabled onMove={onMove} />);
    const left = screen.getByRole('button', { name: 'Left' });
    expect(left).toBeDisabled();
    fireEvent(left, 'pressIn');
    act(() => jest.advanceTimersByTime(1000));
    expect(onMove).not.toHaveBeenCalled();
  });
});
