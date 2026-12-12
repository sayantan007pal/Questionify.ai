import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import generationReducer from './slices/generationSlice';
import questionsReducer from './slices/questionsSlice';
import codingGenerationReducer from './slices/codingGenerationSlice';
import codingQuestionsReducer from './slices/codingQuestionsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    generation: generationReducer,
    questions: questionsReducer,
    codingGeneration: codingGenerationReducer,
    codingQuestions: codingQuestionsReducer,
  },
  devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
