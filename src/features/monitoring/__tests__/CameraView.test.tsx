import { fireEvent, screen } from '@testing-library/react-native';
import { isStale } from '../../../domain/supervision';
import { CameraView } from '../components/CameraView';
import { renderWithTheme } from '../../../test/render';
import { TEST_NOW, scenarioSnapshot } from '../../../test/fixtures';

function renderCamera(id: Parameters<typeof scenarioSnapshot>[0], onPress?: () => void) {
  const snapshot = scenarioSnapshot(id);
  renderWithTheme(<CameraView snapshot={snapshot} stale={isStale(snapshot, TEST_NOW)} now={TEST_NOW} onPress={onPress} />);
}

describe('CameraView', () => {
  it('labels a fresh feed as live', () => {
    renderCamera('watching');
    expect(screen.getByLabelText('Playroom camera, Live')).toBeOnTheScreen();
  });

  it('labels an old frame with its age instead of live', () => {
    renderCamera('disconnected');
    expect(screen.getByText('Last frame 3 min ago')).toBeOnTheScreen();
    expect(screen.queryByText('Live')).toBeNull();
  });

  it('says plainly when the camera is down', () => {
    renderCamera('camera_unavailable');
    expect(screen.getByText('Camera unavailable')).toBeOnTheScreen();
    expect(screen.getByText('No signal')).toBeOnTheScreen();
  });

  it('marks a paused feed', () => {
    renderCamera('paused');
    expect(screen.getByText('Paused')).toBeOnTheScreen();
  });

  it('opens the live view from the Home preview', () => {
    const onPress = jest.fn();
    renderCamera('watching', onPress);
    fireEvent.press(screen.getByRole('button', { name: 'Playroom camera, Live. Opens live view' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('shows a placeholder while connecting', () => {
    renderWithTheme(<CameraView snapshot={null} stale={false} now={TEST_NOW} />);
    expect(screen.queryByText('Live')).toBeNull();
  });
});
