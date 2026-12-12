export type AuthMode = 'login' | 'register';

export interface AuthFields {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/** The first problem with the sign-in or sign-up form, or null. The old pages' rules and wording, plus the server's 2-character name rule. */
export function validateAuth(mode: AuthMode, { name, email, password, confirmPassword }: AuthFields): string | null {
  if (!email || !password || (mode === 'register' && !name)) return 'Please fill in all fields';
  if (mode === 'login') return null;
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (password !== confirmPassword) return 'Passwords do not match';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
}
