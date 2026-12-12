import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { codingGenerationsAPI } from '@/lib/api';
import { JDRequirements } from '@/types';

export interface CodingGeneration {
  id: string;
  /** Set by the status endpoint; tells which run the polled fields belong to. */
  generationId?: string;
  userId: string;
  questionCategory: 'coding';
  status: string;
  progress: number;
  errorMessage?: string;
  jdText?: string;
  jdRequirements: JDRequirements;
  hasGeneratedQuestions?: boolean;  // True when at least 1 question is past generating state
  questionStats?: {
    total: number;
    approved: number;
    reviewing: number;
    executing: number;
    rejected: number;
    regenerating: number;
    generating: number;
    pending: number;
  };
  tracking?: {
    requestId: string;
    status: string;
    totalQuestions: number;
    approvedQuestions: number;
    stages: {
      clarification: { status: string };
      research: { status: string };
      generation: { status: string; totalExpected?: number; generated?: number };
      review: { status: string; approved?: number; rejected?: number };
    };
  };
  createdAt: string;
  updatedAt: string;
}

interface CodingGenerationState {
  currentGeneration: CodingGeneration | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: CodingGenerationState = {
  currentGeneration: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const createCodingGeneration = createAsyncThunk(
  'codingGeneration/create',
  async (data: { jdText?: string; jdRequirements: JDRequirements }, { rejectWithValue }) => {
    try {
      const response = await codingGenerationsAPI.create(data);
      // Backend returns { data: { generation: {...}, requestId } }
      return response.data.data.generation as CodingGeneration;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create coding generation');
    }
  }
);

export const fetchCodingGenerationStatus = createAsyncThunk(
  'codingGeneration/fetchStatus',
  async (generationId: string, { rejectWithValue }) => {
    try {
      const response = await codingGenerationsAPI.getStatus(generationId);
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch status');
    }
  }
);

const codingGenerationSlice = createSlice({
  name: 'codingGeneration',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentCodingGeneration: (state, action: PayloadAction<CodingGeneration | null>) => {
      state.currentGeneration = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Create
      .addCase(createCodingGeneration.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createCodingGeneration.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentGeneration = action.payload;
      })
      .addCase(createCodingGeneration.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch status
      .addCase(fetchCodingGenerationStatus.fulfilled, (state, action) => {
        // Also on a fresh page load, when nothing was stored yet. Never mix two runs' fields.
        const prev = state.currentGeneration;
        const same = prev && (prev.id === action.payload.generationId || prev.generationId === action.payload.generationId);
        state.currentGeneration = { ...(same ? prev : {}), ...action.payload } as CodingGeneration;
      });
  },
});

export const { clearError, setCurrentCodingGeneration } = codingGenerationSlice.actions;
export default codingGenerationSlice.reducer;
