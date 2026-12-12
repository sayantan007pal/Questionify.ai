import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { codingQuestionsAPI } from '@/lib/api';
import { CodeExecutionResult, CodingQuestion } from '@/types';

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

/**
 * Helper to merge incoming coding questions with existing state.
 * Only updates questions that have actually changed (based on updatedAt).
 * Preserves object references for unchanged questions to optimize React re-renders.
 */
const mergeCodingQuestionsHelper = (
  existingQuestions: CodingQuestion[],
  incomingQuestions: CodingQuestion[]
): { merged: CodingQuestion[]; changedIds: string[] } => {
  const existingMap = new Map(existingQuestions.map(q => [q.id, q]));
  const changedIds: string[] = [];
  
  // Build the merged list
  const merged: CodingQuestion[] = [];
  const seenIds = new Set<string>();
  
  // Process incoming questions
  incomingQuestions.forEach(incoming => {
    seenIds.add(incoming.id);
    const existing = existingMap.get(incoming.id);
    
    if (!existing) {
      // New question - add it
      merged.push(incoming);
      changedIds.push(incoming.id);
    } else if (existing.updatedAt !== incoming.updatedAt || existing.status !== incoming.status) {
      // Question was updated - use the new version
      merged.push(incoming);
      changedIds.push(incoming.id);
    } else {
      // Question unchanged - preserve existing reference for React optimization
      merged.push(existing);
    }
  });
  
  // Sort by order to maintain consistent ordering
  merged.sort((a, b) => a.order - b.order);
  
  return { merged, changedIds };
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

/**
 * Incremental fetch for polling - merges with existing questions instead of replacing.
 * This prevents UI disruption when viewing already-generated questions.
 */
export const fetchCodingQuestionsIncremental = createAsyncThunk(
  'codingQuestions/fetchIncremental',
  async (generationId: string, { rejectWithValue, getState }) => {
    try {
      const response = await codingQuestionsAPI.getByGeneration(generationId);
      const questions = response.data?.data?.questions ?? response.data?.questions ?? [];
      const incomingQuestions = Array.isArray(questions) ? questions : [];
      
      // Get existing questions from state for merge
      const state = getState() as { codingQuestions: CodingQuestionsState };
      const existingQuestions = state.codingQuestions.questions;
      
      const { merged, changedIds } = mergeCodingQuestionsHelper(existingQuestions, incomingQuestions);
      
      return { questions: merged, changedIds };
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
      // The API answers { result, language, questionId }; callers want the run itself.
      return (response.data.data?.result ?? response.data.data) as CodeExecutionResult;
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
      })
      // Incremental fetch (polling) - merges without replacing entire array
      .addCase(fetchCodingQuestionsIncremental.fulfilled, (state, action) => {
        // Only update if there are actual changes
        if (action.payload.changedIds.length > 0 || 
            state.questions.length !== action.payload.questions.length) {
          state.questions = action.payload.questions;
        }
      })
      .addCase(fetchCodingQuestionsIncremental.rejected, (state) => {
        // Don't set error for polling failures - prevents UI disruption
        state.error = null;
      });
  },
});

export const { clearError, setSelectedQuestion, clearQuestions } = codingQuestionsSlice.actions;
export default codingQuestionsSlice.reducer;
