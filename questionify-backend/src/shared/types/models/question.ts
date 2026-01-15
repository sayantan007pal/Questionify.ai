/**
 * Question-related type definitions
 */

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  CODING = 'coding',
  SYSTEM_DESIGN = 'system_design',
  BEHAVIORAL = 'behavioral',
  TECHNICAL = 'technical',
  OPEN_ENDED = 'open_ended',
}

export enum QuestionDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
  EXPERT = 'expert',
}

export enum QuestionCategory {
  DATA_STRUCTURES = 'data_structures',
  ALGORITHMS = 'algorithms',
  SYSTEM_DESIGN = 'system_design',
  DATABASE = 'database',
  NETWORKING = 'networking',
  SECURITY = 'security',
  CLOUD = 'cloud',
  FRONTEND = 'frontend',
  BACKEND = 'backend',
  DEVOPS = 'devops',
  BEHAVIORAL = 'behavioral',
  PRODUCT = 'product',
}

export interface IQuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface IQuestion {
  id: string;
  title: string;
  description: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  category: QuestionCategory;
  tags: string[];
  options?: IQuestionOption[];
  expectedAnswer?: string;
  timeLimit?: number; // in minutes
  points: number;
  rubricId?: string;
  createdBy: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionCreate {
  title: string;
  description: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  category: QuestionCategory;
  tags?: string[];
  options?: Omit<IQuestionOption, 'id'>[];
  expectedAnswer?: string;
  timeLimit?: number;
  points?: number;
  rubricId?: string;
}

export interface IQuestionUpdate extends Partial<IQuestionCreate> {
  isActive?: boolean;
}
