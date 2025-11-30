import { z } from 'zod';

// Question types
export const QuestionSchema = z.object({
    id: z.string(),
    type: z.enum(['mcq', 'blank']),
    subject: z.string(),
    topic: z.string(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    question: z.string(),
    options: z.array(z.string()).optional(),
    answer: z.union([z.string(), z.number()]),
});

export type Question = z.infer<typeof QuestionSchema>;

// Session types
export type SessionMode = 'practice' | 'exam';

export interface SessionScope {
    subjects: string[];
    topics: string[];
    levels: number[];
}

export interface SessionResponse {
    questionId: string;
    userAnswer: string | null;
    isCorrect: boolean;
    wasSkipped: boolean;
    timeSpentSeconds: number;
}

export interface SessionState {
    id: string;
    mode: SessionMode;
    scope: SessionScope;
    questions: Question[];
    currentQuestionIndex: number;
    responses: SessionResponse[];
    startedAt: Date;
    endedAt?: Date;
}

// User settings types
export interface UserSettings {
    userId: string;
    timeLimitLevel1: number;
    timeLimitLevel2: number;
    timeLimitLevel3: number;
    coolingPeriodPractice: number; // in seconds
    coolingPeriodExam: number; // in seconds
}

// Analytics types
export interface TopicStats {
    subject: string;
    topic: string;
    attempted: number;
    correct: number;
    accuracy: number;
    avgTimeSpent: number;
    expectedTime: number;
    speedRatio: number;
    strength: 'Strong' | 'Slow but Accurate' | 'Fast but Inaccurate' | 'Weak';
}

export interface DashboardData {
    totalSessions: number;
    overallAccuracy: number;
    avgResponseTime: number;
    topicStats: TopicStats[];
    recentSessions: {
        id: string;
        date: string;
        timestamp: number;
        mode: SessionMode;
        accuracy: number;
    }[];
    weaknesses: TopicStats[];
}

// Database types
export interface User {
    id: string;
    username: string;
    passwordHash: string;
    createdAt: Date;
}

export interface UserSession {
    id: string;
    userId: string;
    mode: SessionMode;
    scopeDescription: SessionScope;
    startedAt: Date;
    endedAt?: Date;
}

export interface DBSessionResponse {
    id: string;
    session_id: string;
    question_id: string;
    user_answer: string | null;
    is_correct: boolean;
    was_skipped: boolean;
    time_spent_seconds: number;
    answered_at: Date;
}

// IndexedDB types
export interface IDBSession {
    id: string;
    mode: SessionMode;
    scope: SessionScope;
    questions: Question[];
    responses: SessionResponse[];
    startedAt: string;
    endedAt?: string;
    synced: boolean;
}
