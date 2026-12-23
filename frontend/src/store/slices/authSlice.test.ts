import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import axios, { AxiosError, type AxiosResponse } from 'axios';
import auth, { checkAuth } from './authSlice';

const user = { id: 'u1', email: 'a@example.com', name: 'A' };

/** Opens the app with a stored session while /auth/me fails; no status means the server is unreachable. */
async function openAppWhenServerAnswers(status?: number) {
  localStorage.setItem('token', 't1');
  localStorage.setItem('user', JSON.stringify(user));
  const response = status ? ({ status } as AxiosResponse) : undefined;
  jest.spyOn(axios.Axios.prototype, 'request').mockRejectedValue(new AxiosError('failed', undefined, undefined, undefined, response));
  const store = configureStore({ reducer: { auth } });
  await store.dispatch(checkAuth());
  return store.getState().auth;
}

describe('checking the stored session', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([undefined, 502, 503])('stays signed in when the server is down (%s)', async (status) => {
    expect(await openAppWhenServerAnswers(status)).toMatchObject({ isAuthenticated: true, user, token: 't1' });
    expect(localStorage.getItem('token')).toBe('t1');
  });

  it('signs out when the server rejects the token', async () => {
    expect(await openAppWhenServerAnswers(401)).toMatchObject({ isAuthenticated: false });
    expect(localStorage.getItem('token')).toBeNull();
  });
});
