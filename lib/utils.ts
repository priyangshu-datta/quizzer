import { Question, SessionResponse, TopicStats } from './types';

/**
 * Normalize user answer for blank questions
 * - Numbers: convert to number for comparison
 * - Phrases: lowercase, trim, normalize whitespace
 */
export function normalizeAnswer(
    answer: string,
    correctAnswer: string | number
): string | number {
    if (typeof correctAnswer === 'number') {
        // Try to parse as number
        const num = parseFloat(answer.trim());
        return isNaN(num) ? answer : num;
    }

    // Normalize phrase
    return answer.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Check if user answer is correct
 */
export function checkAnswer(
    userAnswer: string,
    question: Question
): boolean {
    if (!userAnswer || userAnswer.trim() === '') {
        return false;
    }

    const normalized = normalizeAnswer(userAnswer, question.answer);

    if (typeof question.answer === 'number') {
        return normalized === question.answer;
    }

    const normalizedCorrect =
        typeof question.answer === 'string'
            ? question.answer.trim().toLowerCase().replace(/\s+/g, ' ')
            : String(question.answer);

    return String(normalized) === normalizedCorrect;
}

/**
 * Calculate expected time for a question based on level
 */
export function getExpectedTime(level: 1 | 2 | 3, settings?: {
    timeLimitLevel1?: number;
    timeLimitLevel2?: number;
    timeLimitLevel3?: number;
}): number {
    const defaults = {
        1: settings?.timeLimitLevel1 ?? 30,
        2: settings?.timeLimitLevel2 ?? 20,
        3: settings?.timeLimitLevel3 ?? 10,
    };
    return defaults[level];
}

/**
 * Calculate strength verdict based on accuracy and speed
 * Accuracy threshold: 75%
 * Speed threshold: 70% of time limit
 */
export function calculateStrength(
    accuracy: number,
    speedRatio: number
): TopicStats['strength'] {
    const highAccuracy = accuracy >= 0.75;
    const fastSpeed = speedRatio <= 0.7;

    if (highAccuracy && fastSpeed) {
        return 'Strong';
    } else if (highAccuracy && !fastSpeed) {
        return 'Slow but Accurate';
    } else if (!highAccuracy && fastSpeed) {
        return 'Fast but Inaccurate';
    } else {
        return 'Weak';
    }
}

/**
 * Get suggestion based on strength
 */
export function getSuggestion(strength: TopicStats['strength']): string {
    const suggestions = {
        Strong:
            "You've mastered this! Try higher difficulty or explore new topics.",
        'Slow but Accurate':
            "You're mostly correct but slow. Practice under pressure with harder levels.",
        'Fast but Inaccurate':
            "You're rushing. Slow down and focus on understanding. Try easier levels.",
        Weak: 'This is a weak area. Practice easy-level questions repeatedly until confident.',
    };
    return suggestions[strength];
}

/**
 * Shuffle array using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Format time in MM:SS format
 */
export function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Calculate topic statistics from responses
 */
export function calculateTopicStats(
    responses: SessionResponse[],
    questions: Question[]
): Map<string, TopicStats> {
    const statsMap = new Map<string, TopicStats>();

    responses.forEach((response) => {
        const question = questions.find((q) => q.id === response.questionId);
        if (!question) return;

        const key = `${question.subject}|${question.topic}`;

        if (!statsMap.has(key)) {
            statsMap.set(key, {
                subject: question.subject,
                topic: question.topic,
                attempted: 0,
                correct: 0,
                accuracy: 0,
                avgTimeSpent: 0,
                expectedTime: getExpectedTime(question.level),
                speedRatio: 0,
                strength: 'Weak',
            });
        }

        const stats = statsMap.get(key)!;
        stats.attempted++;
        if (response.isCorrect) {
            stats.correct++;
        }
        stats.avgTimeSpent =
            (stats.avgTimeSpent * (stats.attempted - 1) + response.timeSpentSeconds) /
            stats.attempted;
    });

    // Calculate final metrics
    statsMap.forEach((stats) => {
        stats.accuracy = stats.attempted > 0 ? stats.correct / stats.attempted : 0;
        stats.speedRatio = stats.expectedTime > 0 ? stats.avgTimeSpent / stats.expectedTime : 1;
        stats.strength = calculateStrength(stats.accuracy, stats.speedRatio);
    });

    return statsMap;
}

/**
 * Class name helper (simple implementation)
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
    return classes.filter(Boolean).join(' ');
}
