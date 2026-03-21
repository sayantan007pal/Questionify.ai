import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { codingQuestionsAPI } from '@/lib/api';
import { CodingQuestion } from '@/types';

interface CodingQuestionsState {
  questions: CodingQuestion[];
  selectedQuestion: CodingQuestion | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: CodingQuestionsState = {
  questions: [],
  selectedQuestion: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const fetchCodingQuestions = createAsyncThunk(
  'codingQuestions/fetchByGeneration',
  async (generationId: string, { rejectWithValue }) => {
    try {
      const response = await codingQuestionsAPI.getByGeneration(generationId);
      // API returns { success, data: { questions, total, approved, pending } }
      const questions = response.data?.data?.questions ?? response.data?.questions ?? [];
      return Array.isArray(questions) ? questions : [];
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch coding questions');
    }
  }
);

export const fetchCodingQuestion = createAsyncThunk(
  'codingQuestions/fetchOne',
  async (questionId: string, { rejectWithValue }) => {
    try {
      const response = await codingQuestionsAPI.getQuestion(questionId);
      // API returns { success, data: { question } }
      return response.data.data?.question as CodingQuestion;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch coding question');
    }
  }
);

export const executeCode = createAsyncThunk(
  'codingQuestions/execute',
  async (
    { questionId, language, customCode }: { questionId: string; language: string; customCode?: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await codingQuestionsAPI.execute(questionId, language, customCode);
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to execute code');
    }
  }
);

export const executeAllTests = createAsyncThunk(
  'codingQuestions/executeAll',
  async (questionId: string, { rejectWithValue }) => {
    try {
      const response = await codingQuestionsAPI.executeAll(questionId);
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to execute all tests');
    }
  }
);

const codingQuestionsSlice = createSlice({
  name: 'codingQuestions',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setSelectedQuestion: (state, action) => {
      state.selectedQuestion = action.payload;
    },
    clearQuestions: (state) => {
      state.questions = [];
      state.selectedQuestion = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch questions by generation
      .addCase(fetchCodingQuestions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCodingQuestions.fulfilled, (state, action) => {
        state.isLoading = false;
        // Ensure we always store an array
        state.questions = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchCodingQuestions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch single question
      .addCase(fetchCodingQuestion.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCodingQuestion.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedQuestion = action.payload;
      })
      .addCase(fetchCodingQuestion.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, setSelectedQuestion, clearQuestions } = codingQuestionsSlice.actions;
export default codingQuestionsSlice.reducer;
