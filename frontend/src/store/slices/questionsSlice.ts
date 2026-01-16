import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { questionsAPI } from '@/lib/api';
import { Question, QuestionsState } from '@/types';
import { storeLogger } from '@/lib/logger';

const questionsLogger = storeLogger.child('Questions');

const initialState: QuestionsState = {
  questions: [],
  selectedQuestion: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const fetchQuestions = createAsyncThunk(
  'questions/fetchAll',
  async (generationId: string, { rejectWithValue }) => {
    try {
      questionsLogger.debug(`Fetching questions for generation: ${generationId}`);
      const response = await questionsAPI.getByGeneration(generationId);
      const questions = response.data.data.questions as Question[];
      questionsLogger.info(`Fetched ${questions.length} questions for generation: ${generationId}`);
      return questions;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to fetch questions for ${generationId}:`, err.response?.data?.message);
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch questions');
    }
  }
);

export const updateQuestion = createAsyncThunk(
  'questions/update',
  async ({ id, data }: { id: string; data: Partial<Question> }, { rejectWithValue }) => {
    try {
      questionsLogger.info(`Updating question: ${id}`);
      const response = await questionsAPI.update(id, data);
      return response.data.data.question as Question;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to update question ${id}:`, err.response?.data?.message);
      return rejectWithValue(err.response?.data?.message || 'Failed to update question');
    }
  }
);

export const regenerateQuestion = createAsyncThunk(
  'questions/regenerate',
  async ({ id, feedback }: { id: string; feedback?: string }, { rejectWithValue }) => {
    try {
      questionsLogger.info(`Regenerating question: ${id}`);
      const response = await questionsAPI.regenerate(id, feedback);
      questionsLogger.info(`Question regenerated successfully: ${id}`);
      return response.data.data.question as Question;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to regenerate question ${id}:`, err.response?.data?.message);
      return rejectWithValue(err.response?.data?.message || 'Failed to regenerate question');
    }
  }
);

export const deleteQuestion = createAsyncThunk(
  'questions/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      questionsLogger.info(`Deleting question: ${id}`);
      await questionsAPI.delete(id);
      return id;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to delete question ${id}:`, err.response?.data?.message);
      return rejectWithValue(err.response?.data?.message || 'Failed to delete question');
    }
  }
);

const questionsSlice = createSlice({
  name: 'questions',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setSelectedQuestion: (state, action: PayloadAction<Question | null>) => {
      state.selectedQuestion = action.payload;
    },
    clearQuestions: (state) => {
      state.questions = [];
      state.selectedQuestion = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all
      .addCase(fetchQuestions.pending, (state) => {
        // Only show loading state on initial fetch
        if (state.questions.length === 0) {
          state.isLoading = true;
        }
        state.error = null;
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.questions = action.payload;
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Update
      .addCase(updateQuestion.fulfilled, (state, action) => {
        const index = state.questions.findIndex(q => q.id === action.payload.id);
        if (index !== -1) {
          state.questions[index] = action.payload;
        }
        if (state.selectedQuestion?.id === action.payload.id) {
          state.selectedQuestion = action.payload;
        }
      })
      // Regenerate
      .addCase(regenerateQuestion.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(regenerateQuestion.fulfilled, (state, action) => {
        state.isLoading = false;
        const index = state.questions.findIndex(q => q.id === action.payload.id);
        if (index !== -1) {
          state.questions[index] = action.payload;
        }
      })
      .addCase(regenerateQuestion.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Delete
      .addCase(deleteQuestion.fulfilled, (state, action) => {
        state.questions = state.questions.filter(q => q.id !== action.payload);
        if (state.selectedQuestion?.id === action.payload) {
          state.selectedQuestion = null;
        }
      });
  },
});

export const { clearError, setSelectedQuestion, clearQuestions } = questionsSlice.actions;
export { fetchQuestions as fetchQuestionsByGeneration };
export default questionsSlice.reducer;
