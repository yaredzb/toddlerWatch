import { useConfirm, type ConfirmRequest } from '../design';

/** Asks before an action that changes what the caregiver is protected by. Uses the in-app dialog on every platform. */
export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  tone: ConfirmRequest['tone'] = 'danger',
): void {
  useConfirm.getState().ask({ title, message, confirmLabel, onConfirm, tone });
}
