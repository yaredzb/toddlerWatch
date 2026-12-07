import { fireEvent, screen } from '@testing-library/react-native';
import { Checkbox } from '../components/Checkbox';
import { renderWithTheme } from '../../test/render';

describe('Checkbox', () => {
  it('exposes its checked state and toggles on tap', () => {
    const onChange = jest.fn();
    renderWithTheme(<Checkbox checked={false} onChange={onChange} label="I understand and agree" />);
    const box = screen.getByRole('checkbox', { name: 'I understand and agree' });
    expect(box).not.toBeChecked();
    fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
