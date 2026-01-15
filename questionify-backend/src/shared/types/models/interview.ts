/**
 * Interview-related type definitions
 */

export enum InterviewStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  ABORTED = 'aborted',
  NO_SHOW = 'no_show',
}

export enum InterviewType {
  TECHNICAL = 'technical',
  BEHAVIORAL = 'behavioral',
  SYSTEM_DESIGN = 'system_design',
  CODING = 'coding',
  MIXED = 'mixed',
}

export interface IInterviewQuestion {
  questionId: string;
  order: number;
  startedAt?: Date;
  completedAt?: Date;
  candidateAnswer?: string;
  timeSpent?: number; // in seconds
}

export interface IInterview {
  id: string;
  candidateId: string;
  interviewerId?: string;
  type: InterviewType;
  status: InterviewStatus;
  title: string;
  description?: string;
  questions: IInterviewQuestion[];
  scheduledAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  duration?: number; // in minutes
  evaluationId?: string;
  notes?: string;
  recordingUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInterviewCreate {
  candidateId: string;
  interviewerId?: string;
  type: InterviewType;
  title: string;
  description?: string;
  questionIds: string[];
  scheduledAt: Date;
  duration?: number;
}

export interface IInterviewUpdate {
  status?: InterviewStatus;
  notes?: string;
  scheduledAt?: Date;
}

export interface IInterviewWithDetails extends IInterview {
  candidateName: string;
  candidateEmail: string;
  interviewerName?: string;
}
