import { describe, expect, it } from '@jest/globals';
import { validateAuth } from './authValidation';

const filled = { name: 'Ada', email: 'ada@example.com', password: 'longenough', confirmPassword: 'longenough' };

describe('validateAuth', () => {
  it('sign in needs email and password only', () => {
    expect(validateAuth('login', { ...filled, name: '', confirmPassword: '' })).toBeNull();
    expect(validateAuth('login', { ...filled, email: '' })).toBe('Please fill in all fields');
    expect(validateAuth('login', { ...filled, password: '' })).toBe('Please fill in all fields');
  });

  it('sign in does not apply the sign-up password rules', () => {
    expect(validateAuth('login', { ...filled, password: 'short', confirmPassword: '' })).toBeNull();
  });

  it('sign up needs a name, matching passwords and 8+ characters', () => {
    expect(validateAuth('register', filled)).toBeNull();
    expect(validateAuth('register', { ...filled, name: '' })).toBe('Please fill in all fields');
    expect(validateAuth('register', { ...filled, email: '' })).toBe('Please fill in all fields');
    expect(validateAuth('register', { ...filled, password: '' })).toBe('Please fill in all fields');
    expect(validateAuth('register', { ...filled, name: 'J' })).toBe('Name must be at least 2 characters');
    expect(validateAuth('register', { ...filled, name: '   ' })).toBe('Name must be at least 2 characters');
    expect(validateAuth('register', { ...filled, confirmPassword: '' })).toBe('Passwords do not match');
    expect(validateAuth('register', { ...filled, confirmPassword: 'different1' })).toBe('Passwords do not match');
    expect(validateAuth('register', { ...filled, password: 'short', confirmPassword: 'short' })).toBe('Password must be at least 8 characters');
  });

  it('sign up reports the first problem, in the old order', () => {
    expect(validateAuth('register', { ...filled, password: 'short', confirmPassword: 'other' })).toBe('Passwords do not match');
    expect(validateAuth('register', { ...filled, name: '', password: 'short', confirmPassword: 'other' })).toBe('Please fill in all fields');
  });
});
