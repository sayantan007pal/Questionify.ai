/**
 * RTK Query Base API Slice
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';

const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const baseQuery = fetchBaseQuery({
  baseUrl,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    // Get token from auth state
    const token = (getState() as RootState).auth.accessToken;
    
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    
    return headers;
  },
});

// Base query with re-authentication
const baseQueryWithReauth = async (args: unknown, api: unknown, extraOptions: unknown) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let result = await baseQuery(args as any, api as any, extraOptions as any);

  // If unauthorized, try to refresh token
  if (result.error && result.error.status === 401) {
    // TODO: Implement token refresh logic
    // const refreshResult = await baseQuery('/auth/refresh', api, extraOptions);
    // if (refreshResult.data) {
    //   // Store new token and retry original query
    // }
  }

  return result;
};

/**
 * Base API slice for RTK Query
 * All feature APIs should inject endpoints into this
 */
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Question', 'Interview', 'Evaluation', 'Rubric'],
  endpoints: () => ({}),
});
