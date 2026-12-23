import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import api from '@/lib/api';
import { AuthState, User, LoginCredentials, RegisterCredentials } from '@/types';
import { authLogger } from '@/lib/logger';

// The shared client reloads /login on any 401, which would wipe a wrong-password message and send
// /register to /login on a stale token. Auth calls handle their own 401s, so they skip it.
const authClient = axios.create({ baseURL: api.defaults.baseURL, timeout: api.defaults.timeout });

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// Async thunks
export const login = createAsyncThunk(
  'auth/login',
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      authLogger.info(`Login attempt for: ${credentials.email}`);
      const response = await authClient.post('/auth/login', credentials);
      const { user, token } = response.data.data;
      
      // Store in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      authLogger.info(`Login successful for: ${credentials.email}`);
      return { user, token };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      authLogger.warn(`Login failed for: ${credentials.email}`);
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  }
);

export const register = createAsyncThunk(
  'auth/register',
  async (credentials: RegisterCredentials, { rejectWithValue }) => {
    try {
      authLogger.info(`Registration attempt for: ${credentials.email}`);
      const response = await authClient.post('/auth/register', credentials);
      const { user, token } = response.data.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      authLogger.info(`Registration successful for: ${credentials.email}`);
      return { user, token };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      authLogger.warn(`Registration failed for: ${credentials.email}`);
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async () => {
    authLogger.info('User logging out');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return null;
  }
);

export const checkAuth = createAsyncThunk(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
      authLogger.debug('No stored token found');
      return rejectWithValue('No token found');
    }
    
    try {
      // Verify token is still valid
      authLogger.debug('Verifying stored token');
      const response = await authClient.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      authLogger.info('Token verified successfully');
      return { user: response.data.data.user, token };
    } catch (error) {
      // Only a 401 means the session is bad. If the server is down or restarting, stay signed in:
      // the API checks the token on every request anyway
      if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        authLogger.warn('Could not verify the token, keeping the stored session');
        return { user: JSON.parse(userStr) as User, token };
      }
      authLogger.warn('Token rejected, clearing stored auth');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return rejectWithValue('Token expired');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Register
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
      })
      // Check Auth
      .addCase(checkAuth.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
      });
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
