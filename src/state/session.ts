import { create } from 'zustand';
import type { CaregiverSession } from '../domain/types';
import { services } from '../services';

export type NotificationChoice = 'undecided' | 'allowed' | 'denied';

type SessionState = {
  session: CaregiverSession | null;
  consentAt: number | null;
  notifications: NotificationChoice;
  signingIn: boolean;
  signInError: string | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  acceptConsent: () => void;
  withdrawConsent: () => void;
  setNotifications: (choice: NotificationChoice) => void;
};

/**
 * Caregiver session and onboarding choices.
 * Kept in memory for now; persist with Supabase Auth + secure storage when integrated.
 */
export const useSession = create<SessionState>((set) => ({
  session: null,
  consentAt: null,
  notifications: 'undecided',
  signingIn: false,
  signInError: null,

  async signIn(email, password) {
    set({ signingIn: true, signInError: null });
    try {
      const session = await services.auth.signIn(email, password);
      set({ session, signingIn: false });
      return true;
    } catch (error) {
      set({ signingIn: false, signInError: error instanceof Error ? error.message : 'Sign-in failed. Try again.' });
      return false;
    }
  },

  async signOut() {
    await services.auth.signOut();
    set({ session: null, consentAt: null, notifications: 'undecided', signInError: null });
  },

  acceptConsent: () => set({ consentAt: Date.now() }),
  withdrawConsent: () => set({ consentAt: null, notifications: 'undecided' }),
  setNotifications: (notifications) => set({ notifications }),
}));

/** True once sign-in, consent and the notification choice are complete. */
export function selectOnboarded(s: SessionState): boolean {
  return Boolean(s.session && s.consentAt && s.notifications !== 'undecided');
}
