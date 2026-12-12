import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api, { questionsAPI } from '@/lib/api';
import { Question, QuestionsState } from '@/types';
import { storeLogger } from '@/lib/logger';

const questionsLogger = storeLogger.child('Questions');

const initialState: QuestionsState = {
  questions: [],
  selectedQuestion: null,
  isLoading: false,
  error: null,
};

/**
 * Helper to merge incoming questions with existing state.
 * Only updates questions that have actually changed (based on updatedAt).
 * Preserves object references for unchanged questions to optimize React re-renders.
 */
const mergeQuestionsHelper = (
  existingQuestions: Question[],
  incomingQuestions: Question[]
): { merged: Question[]; changedIds: string[] } => {
  const existingMap = new Map(existingQuestions.map(q => [q.id, q]));
  const changedIds: string[] = [];
  
  // Build the merged list
  const merged: Question[] = [];
  const seenIds = new Set<string>();
  
  // Process incoming questions
  incomingQuestions.forEach(incoming => {
    seenIds.add(incoming.id);
    const existing = existingMap.get(incoming.id);
    
    if (!existing) {
      // New question - add it
      merged.push(incoming);
      changedIds.push(incoming.id);
    } else if (existing.updatedAt !== incoming.updatedAt) {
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

/**
 * Incremental fetch for polling - merges with existing questions instead of replacing.
 * This prevents UI disruption when viewing already-generated questions.
 */
export const fetchQuestionsIncremental = createAsyncThunk(
  'questions/fetchIncremental',
  async (generationId: string, { rejectWithValue, getState }) => {
    try {
      questionsLogger.debug(`Incremental fetch for generation: ${generationId}`);
      const response = await questionsAPI.getByGeneration(generationId);
      const questions = response.data.data.questions as Question[];
      
      // Get existing questions from state for merge
      const state = getState() as { questions: QuestionsState };
      const existingQuestions = state.questions.questions;
      
      const { merged, changedIds } = mergeQuestionsHelper(existingQuestions, questions);
      
      if (changedIds.length > 0) {
        questionsLogger.debug(`Incremental update: ${changedIds.length} questions changed`);
      }
      
      return { questions: merged, changedIds };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to fetch questions incrementally:`, err.response?.data?.message);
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

export const bulkRegenerateQuestions = createAsyncThunk(
  'questions/bulkRegenerate',
  async ({ generationId, questionIds }: { generationId: string; questionIds: string[] }, { rejectWithValue }) => {
    try {
      questionsLogger.info(`Regenerating ${questionIds.length} questions of generation: ${generationId}`);
      // The backend rewrites the questions one LLM call at a time before it answers: allow a minute each.
      const response = await api.post(`/questions/generation/${generationId}/regenerate`, { questionIds }, { timeout: questionIds.length * 60000 });
      return response.data.data.questions as Question[];
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      questionsLogger.error(`Failed to regenerate questions of ${generationId}:`, err.response?.data?.message);
      return rejectWithValue(err.response?.data?.message || 'Failed to regenerate questions');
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
      // Fetch all (initial load)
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
      // Incremental fetch (polling) - merges without replacing entire array
      .addCase(fetchQuestionsIncremental.fulfilled, (state, action) => {
        // Only update if there are actual changes
        if (action.payload.changedIds.length > 0 || 
            state.questions.length !== action.payload.questions.length) {
          state.questions = action.payload.questions;
        }
      })
      .addCase(fetchQuestionsIncremental.rejected, (state, action) => {
        // Don't set error for polling failures - just log it
        // This prevents error states from disrupting the UI during transient issues
        state.error = null;
      })
      // Update
      .addCase(updateQuestion.fulfilled, (state, action) => {
        const index = state.questions.findIndex(q => q.id === action.payload.id);
        if (index !== -1) {
          // PUT /questions/:id returns generationId populated, which serialises to "[object Object]": keep ours.
          state.questions[index] = { ...action.payload, generationId: state.questions[index].generationId };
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
      // Bulk regenerate
      .addCase(bulkRegenerateQuestions.fulfilled, (state, action) => {
        action.payload.forEach((q) => {
          const index = state.questions.findIndex((x) => x.id === q.id);
          if (index !== -1) state.questions[index] = q;
        });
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
