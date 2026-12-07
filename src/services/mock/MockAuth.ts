import type { CaregiverSession } from '../../domain/types';
import type { AuthService } from '../types';

export class MockAuth implements AuthService {
  async signIn(email: string, password: string): Promise<CaregiverSession> {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (password.length < 6) throw new Error('Email or password is incorrect.');
    return { userId: 'mock-caregiver', name: 'Caregiver', email: email.trim().toLowerCase() };
  }

  async signOut(): Promise<void> {}
}
