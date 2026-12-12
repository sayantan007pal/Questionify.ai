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
  generations: CodingGeneration[];
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null;
}

const initialState: CodingGenerationState = {
  currentGeneration: null,
  generations: [],
  isLoading: false,
  error: null,
  pagination: null,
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

export const fetchCodingGenerations = createAsyncThunk(
  'codingGeneration/fetchAll',
  async ({ page = 1, limit = 10 }: { page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await codingGenerationsAPI.getList(page, limit);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch coding generations');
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
    updateCodingProgress: (state, action: PayloadAction<{ status: string; progress: number; questionStats?: any }>) => {
      if (state.currentGeneration) {
        state.currentGeneration.status = action.payload.status;
        state.currentGeneration.progress = action.payload.progress;
        if (action.payload.questionStats) {
          state.currentGeneration.questionStats = action.payload.questionStats;
        }
      }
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
        state.generations.unshift(action.payload);
      })
      .addCase(createCodingGeneration.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch all
      .addCase(fetchCodingGenerations.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCodingGenerations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.generations = action.payload.data || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(fetchCodingGenerations.rejected, (state, action) => {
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

export const { clearError, setCurrentCodingGeneration, updateCodingProgress } = codingGenerationSlice.actions;
export default codingGenerationSlice.reducer;
