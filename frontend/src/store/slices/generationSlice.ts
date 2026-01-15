import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { generationsAPI, conversationsAPI } from '@/lib/api';
import { Generation, GenerationState, Requirements, Conversation } from '@/types';

interface ExtendedGenerationState extends GenerationState {
  conversation: Conversation | null;
}

const initialState: ExtendedGenerationState = {
  currentGeneration: null,
  generations: [],
  conversation: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const createGeneration = createAsyncThunk(
  'generation/create',
  async (data: { sourceContent: string; requirements: Partial<Requirements> }, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.create(data);
      return response.data.data.generation as Generation;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to create generation');
    }
  }
);

export const fetchGenerations = createAsyncThunk(
  'generation/fetchAll',
  async ({ page = 1, limit = 10 }: { page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.getAll(page, limit);
      return response.data.data as Generation[];
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch generations');
    }
  }
);

export const fetchGeneration = createAsyncThunk(
  'generation/fetchOne',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.getById(id);
      return response.data.data.generation as Generation;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch generation');
    }
  }
);

export const updateRequirements = createAsyncThunk(
  'generation/updateRequirements',
  async ({ id, requirements }: { id: string; requirements: Partial<Requirements> }, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.updateRequirements(id, requirements);
      return response.data.data.generation as Generation;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to update requirements');
    }
  }
);

export const startGeneration = createAsyncThunk(
  'generation/start',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.start(id);
      return response.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to start generation');
    }
  }
);

export const pollProgress = createAsyncThunk(
  'generation/pollProgress',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.getProgress(id);
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch progress');
    }
  }
);

export const fetchConversation = createAsyncThunk(
  'generation/fetchConversation',
  async (generationId: string, { rejectWithValue }) => {
    try {
      const response = await conversationsAPI.get(generationId);
      return response.data.data.conversation as Conversation;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch conversation');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'generation/sendMessage',
  async ({ generationId, message }: { generationId: string; message: string }, { rejectWithValue }) => {
    try {
      const response = await conversationsAPI.sendMessage(generationId, message);
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to send message');
    }
  }
);

const generationSlice = createSlice({
  name: 'generation',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentGeneration: (state, action: PayloadAction<Generation | null>) => {
      state.currentGeneration = action.payload;
    },
    updateProgress: (state, action: PayloadAction<{ status: string; progress: number }>) => {
      if (state.currentGeneration) {
        state.currentGeneration.status = action.payload.status as Generation['status'];
        state.currentGeneration.progress = action.payload.progress;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Create
      .addCase(createGeneration.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createGeneration.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentGeneration = action.payload;
        state.generations.unshift(action.payload);
      })
      .addCase(createGeneration.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch all
      .addCase(fetchGenerations.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchGenerations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.generations = action.payload;
      })
      .addCase(fetchGenerations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch one
      .addCase(fetchGeneration.fulfilled, (state, action) => {
        state.currentGeneration = action.payload;
      })
      // Update requirements
      .addCase(updateRequirements.fulfilled, (state, action) => {
        state.currentGeneration = action.payload;
      })
      // Poll progress
      .addCase(pollProgress.fulfilled, (state, action) => {
        if (state.currentGeneration) {
          state.currentGeneration.status = action.payload.status;
          state.currentGeneration.progress = action.payload.progress;
        }
      })
      // Fetch conversation
      .addCase(fetchConversation.fulfilled, (state, action) => {
        state.conversation = action.payload;
      })
      // Send message
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.conversation = action.payload.conversation;
      });
  },
});

export const { clearError, setCurrentGeneration, updateProgress } = generationSlice.actions;
export default generationSlice.reducer;
