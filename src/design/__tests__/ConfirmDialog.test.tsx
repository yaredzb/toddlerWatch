import { act, fireEvent, screen } from '@testing-library/react-native';
import { ConfirmHost, useConfirm } from '../components/ConfirmDialog';
import { confirmAction } from '../../utils/confirm';
import { renderWithTheme } from '../../test/render';

describe('ConfirmDialog', () => {
  afterEach(() => act(() => useConfirm.getState().dismiss()));

  it('renders nothing until something asks for confirmation', () => {
    renderWithTheme(<ConfirmHost />);
    expect(screen.queryByText('Pause monitoring?')).toBeNull();
  });

  it('shows the in-app dialog instead of a browser or system pop-up', () => {
    renderWithTheme(<ConfirmHost />);
    act(() => confirmAction('Pause monitoring?', 'No new alerts until you resume.', 'Pause', jest.fn(), 'primary'));
    expect(screen.getByText('Pause monitoring?')).toBeOnTheScreen();
    expect(screen.getByText('No new alerts until you resume.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('cancel closes the dialog without running the action', () => {
    const onConfirm = jest.fn();
    renderWithTheme(<ConfirmHost />);
    act(() => confirmAction('Sign out?', 'Monitoring stops on this phone.', 'Sign out', onConfirm));
    // The backdrop is also labelled Cancel; the visible button is the last one.
    const cancels = screen.getAllByRole('button', { name: 'Cancel' });
    fireEvent.press(cancels[cancels.length - 1]);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByText('Sign out?')).toBeNull();
  });

  it('tapping the backdrop also cancels', () => {
    const onConfirm = jest.fn();
    renderWithTheme(<ConfirmHost />);
    act(() => confirmAction('Sign out?', 'Monitoring stops on this phone.', 'Sign out', onConfirm));
    fireEvent.press(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByText('Sign out?')).toBeNull();
  });

  it('confirm closes the dialog and runs the action once', () => {
    const onConfirm = jest.fn();
    renderWithTheme(<ConfirmHost />);
    act(() => confirmAction('Withdraw consent?', 'You will need to agree again.', 'Withdraw', onConfirm));
    fireEvent.press(screen.getByRole('button', { name: 'Withdraw' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Withdraw consent?')).toBeNull();
  });
});
