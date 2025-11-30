import { Question, SessionState, SessionResponse, SessionMode, SessionScope } from './types';
import { shuffleArray, checkAnswer, getExpectedTime } from './utils';
import { generateQuestions } from './question-generators';

// Load and validate questions
const allQuestions: Question[] = generateQuestions();

/**
 * Filter questions based on session scope
 */
export function filterQuestions(scope: SessionScope): Question[] {
    return allQuestions.filter((q) => {
        const subjectMatch = scope.subjects.length === 0 || scope.subjects.includes(q.subject);
        const topicMatch = scope.topics.length === 0 || scope.topics.includes(q.topic);
        const levelMatch = !scope.levels || scope.levels.length === 0 || scope.levels.includes(q.level as number);
        return subjectMatch && topicMatch && levelMatch;
    });
}

/**
 * Get all unique subjects from questions
 */
export function getAllSubjects(): string[] {
    const subjects = new Set(allQuestions.map((q) => q.subject));
    return Array.from(subjects).sort();
}

/**
 * Get all topics for a given subject
 */
export function getTopicsForSubject(subject: string): string[] {
    const topics = new Set(
        allQuestions.filter((q) => q.subject === subject).map((q) => q.topic)
    );
    return Array.from(topics).sort();
}

/**
 * Get all unique topics across all subjects
 */
export function getAllTopics(): string[] {
    const topics = new Set(allQuestions.map((q) => q.topic));
    return Array.from(topics).sort();
}

/**
 * Create a new session state
 */
export function createSession(
    mode: SessionMode,
    scope: SessionScope,
    settings?: {
        timeLimitLevel1?: number;
        timeLimitLevel2?: number;
        timeLimitLevel3?: number;
    }
): SessionState {
    const filteredQuestions = filterQuestions(scope);
    const shuffledQuestions = shuffleArray(filteredQuestions);

    return {
        id: crypto.randomUUID(),
        mode,
        scope,
        questions: shuffledQuestions,
        currentQuestionIndex: 0,
        responses: [],
        startedAt: new Date(),
    };
}

/**
 * Get the current question in a session
 */
export function getCurrentQuestion(session: SessionState): Question | null {
    if (session.currentQuestionIndex >= session.questions.length) {
        return null;
    }
    return session.questions[session.currentQuestionIndex];
}

/**
 * Submit an answer for the current question
 */
export function submitAnswer(
    session: SessionState,
    userAnswer: string | null,
    timeSpentSeconds: number,
    wasSkipped: boolean = false
): SessionState {
    const currentQuestion = getCurrentQuestion(session);

    if (!currentQuestion) {
        return session;
    }

    const isCorrect = wasSkipped ? false : checkAnswer(userAnswer || '', currentQuestion);

    const response: SessionResponse = {
        questionId: currentQuestion.id,
        userAnswer,
        isCorrect,
        wasSkipped,
        timeSpentSeconds,
    };

    // Check if we are updating an existing response
    const existingResponseIndex = session.responses.findIndex(r => r.questionId === currentQuestion.id);
    let newResponses = [...session.responses];

    if (existingResponseIndex >= 0) {
        newResponses[existingResponseIndex] = response;
    } else {
        newResponses.push(response);
    }

    // Determine next index: stay on current if just updating, or move forward if it's a new answer
    // Actually, submitAnswer usually implies moving forward, but for exam mode "Previous" button logic,
    // we might want to just save.
    // However, the original logic was to move to next.
    // Let's keep the logic simple: submitAnswer just updates the response list.
    // The caller (UI) decides whether to move index.
    // WAIT: The original logic auto-incremented index.
    // To support "Previous" button which might just save current state before moving back,
    // or "Submit" which moves next, we should decouple index movement or handle it smartly.

    // For now, let's keep the original behavior of incrementing index for new answers,
    // but for existing answers (updates), we might still want to increment?
    // If I go back to Q2 and submit, I probably want to go to Q3.
    // So incrementing is fine, UNLESS we are at the last question.

    // But wait, if I go back to Q2, currentQuestionIndex is 1.
    // If I submit, index becomes 2 (Q3). This is correct.

    return {
        ...session,
        currentQuestionIndex: session.currentQuestionIndex + 1,
        responses: newResponses,
    };
}

/**
 * Move to previous question
 */
export function moveToPreviousQuestion(session: SessionState): SessionState {
    if (session.currentQuestionIndex > 0) {
        return {
            ...session,
            currentQuestionIndex: session.currentQuestionIndex - 1,
        };
    }
    return session;
}

/**
 * Move to next question without submitting (if already answered)
 */
export function moveToNextQuestion(session: SessionState): SessionState {
    if (session.currentQuestionIndex < session.questions.length) {
        return {
            ...session,
            currentQuestionIndex: session.currentQuestionIndex + 1,
        };
    }
    return session;
}

/**
 * End the session
 */
export function endSession(session: SessionState): SessionState {
    return {
        ...session,
        endedAt: new Date(),
    };
}

/**
 * Check if session is complete
 */
export function isSessionComplete(session: SessionState): boolean {
    return session.currentQuestionIndex >= session.questions.length;
}

/**
 * Get session progress
 */
export function getSessionProgress(session: SessionState): {
    current: number;
    total: number;
    percentage: number;
} {
    const total = session.questions.length;
    const current = Math.min(session.currentQuestionIndex, total);
    const percentage = total > 0 ? (current / total) * 100 : 0;

    return { current, total, percentage };
}

/**
 * Calculate session summary statistics
 */
export function calculateSessionSummary(session: SessionState) {
    const totalQuestions = session.responses.length;
    const correctAnswers = session.responses.filter((r) => r.isCorrect).length;
    const skippedQuestions = session.responses.filter((r) => r.wasSkipped).length;
    const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

    const totalTime = session.responses.reduce((sum, r) => sum + r.timeSpentSeconds, 0);
    const avgTime = totalQuestions > 0 ? totalTime / totalQuestions : 0;

    return {
        totalQuestions,
        correctAnswers,
        incorrectAnswers: totalQuestions - correctAnswers - skippedQuestions,
        skippedQuestions,
        accuracy,
        totalTime,
        avgTime,
    };
}

/**
 * Get time limit for current question
 */
/**
 * Get time limit for current question
 */
export function getQuestionTimeLimit(
    question: Question,
    mode: SessionMode,
    settings?: {
        timeLimitLevel1?: number;
        timeLimitLevel2?: number;
        timeLimitLevel3?: number;
    }
): number {
    if (mode === 'exam') {
        return 0; // No per-question timer in exam mode
    }
    return getExpectedTime(question.level, settings);
}

/**
 * Check if session can be ended early based on cooling period
 */
export function canEndSessionEarly(
    session: SessionState,
    coolingPeriodSeconds: number
): { canEnd: boolean; timeRemainingSeconds: number } {
    if (coolingPeriodSeconds <= 0) {
        return { canEnd: true, timeRemainingSeconds: 0 };
    }

    const now = new Date();
    const startedAt = new Date(session.startedAt);
    const elapsedSeconds = (now.getTime() - startedAt.getTime()) / 1000;

    if (elapsedSeconds >= coolingPeriodSeconds) {
        return { canEnd: true, timeRemainingSeconds: 0 };
    }

    return {
        canEnd: false,
        timeRemainingSeconds: Math.ceil(coolingPeriodSeconds - elapsedSeconds),
    };
}

/**
 * Find question by ID
 */
export function getQuestionById(id: string): Question | undefined {
    return allQuestions.find((q) => q.id === id);
}
