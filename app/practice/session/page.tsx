'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import { getSession, saveSession } from '@/lib/idb';
import {
    getCurrentQuestion,
    submitAnswer,
    isSessionComplete,
    getSessionProgress,
    endSession,
    calculateSessionSummary,
    getQuestionTimeLimit,
    canEndSessionEarly,
} from '@/lib/session-engine';
import { formatTime } from '@/lib/utils';
import type { SessionState, Question } from '@/lib/types';

import { Suspense } from 'react';

function SessionContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const sessionId = searchParams.get('id');

    const [session, setSession] = useState<SessionState | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [timeRemaining, setTimeRemaining] = useState(30);
    const [showFeedback, setShowFeedback] = useState(false);
    const [feedbackCorrect, setFeedbackCorrect] = useState(false);
    const [startTime, setStartTime] = useState(Date.now());

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const [settings, setSettings] = useState<{ coolingPeriodPractice: number; coolingPeriodExam: number } | null>(null);

    // Load session and settings
    useEffect(() => {
        async function loadData() {
            if (!sessionId) {
                router.push('/practice/setup');
                return;
            }

            const [loadedSession, settingsRes] = await Promise.all([
                getSession(sessionId),
                fetch('/api/settings').then(res => res.json())
            ]);

            if (!loadedSession) {
                router.push('/practice/setup');
                return;
            }

            setSettings(settingsRes);

            const state: SessionState = {
                id: loadedSession.id,
                mode: loadedSession.mode,
                scope: loadedSession.scope,
                questions: loadedSession.questions,
                currentQuestionIndex: loadedSession.responses.length,
                responses: loadedSession.responses,
                startedAt: new Date(loadedSession.startedAt),
            };

            setSession(state);
            const question = getCurrentQuestion(state);
            setCurrentQuestion(question);

            if (question) {
                const timeLimit = getQuestionTimeLimit(question, state.mode);
                setTimeRemaining(timeLimit);
                setStartTime(Date.now());
            }
        }

        loadData();
    }, [sessionId, router]);

    // Timer
    useEffect(() => {
        if (!currentQuestion || showFeedback) return;

        timerRef.current = setInterval(() => {
            setTimeRemaining((prev) => {
                // In exam mode, we count UP or just don't auto-skip
                if (session?.mode === 'exam') {
                    return prev + 1;
                }

                // In practice mode, we count DOWN and auto-skip
                if (prev <= 1) {
                    handleSkip(true); // Auto-skip on timeout
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [currentQuestion, showFeedback, session?.mode]);

    // Enter key and Arrow keys listener
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (showFeedback) {
                if (e.key === 'Enter' || e.key === 'ArrowRight') {
                    handleNext();
                }
                return;
            }

            if (e.key === 'Enter' && userAnswer) {
                handleSubmit();
            } else if (e.key === 'ArrowRight') {
                handleSkip();
            } else if (e.key === 'ArrowLeft') {
                handlePrevious();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [userAnswer, showFeedback, session, currentQuestion]);

    const handleSubmit = async () => {
        if (!session || !currentQuestion) return;

        const timeSpent = Math.floor((Date.now() - startTime) / 1000);
        const newSession = submitAnswer(session, userAnswer, timeSpent, false);

        // Update session state immediately
        setSession(newSession);

        // Show feedback in practice mode
        if (session.mode === 'practice') {
            const lastResponse = newSession.responses[newSession.responses.length - 1];
            setFeedbackCorrect(lastResponse.isCorrect);
            setShowFeedback(true);

            // Stop timer
            if (timerRef.current) clearInterval(timerRef.current);
        } else {
            // In exam mode, move to next question immediately
            await proceedToNext(newSession);
        }
    };

    const handleSkip = async (autoSkip = false) => {
        if (!session || !currentQuestion) return;

        const timeSpent = Math.floor((Date.now() - startTime) / 1000);
        const newSession = submitAnswer(session, null, timeSpent, true);

        // Update session state immediately
        setSession(newSession);

        if (session.mode === 'practice' && !autoSkip) {
            setFeedbackCorrect(false);
            setShowFeedback(true);
            if (timerRef.current) clearInterval(timerRef.current);
        } else {
            await proceedToNext(newSession);
        }
    };

    const handleNext = async () => {
        if (!session) return;
        setShowFeedback(false);
        await proceedToNext(session);
    };

    const handlePrevious = async () => {
        if (!session || session.currentQuestionIndex <= 0) return;

        const newSession = {
            ...session,
            currentQuestionIndex: session.currentQuestionIndex - 1
        };

        await updateSessionState(newSession);
    };

    const updateSessionState = async (updatedSession: SessionState) => {
        // Save session to IndexedDB
        await saveSession({
            id: updatedSession.id,
            mode: updatedSession.mode,
            scope: updatedSession.scope,
            questions: updatedSession.questions,
            responses: updatedSession.responses,
            startedAt: updatedSession.startedAt.toISOString(),
            synced: false,
        });

        const nextQuestion = getCurrentQuestion(updatedSession);
        setSession(updatedSession);
        setCurrentQuestion(nextQuestion);

        // Load existing answer if any
        if (nextQuestion) {
            const existingResponse = updatedSession.responses.find(r => r.questionId === nextQuestion.id);
            setUserAnswer(existingResponse?.userAnswer || '');

            const timeLimit = getQuestionTimeLimit(nextQuestion, updatedSession.mode);
            setTimeRemaining(timeLimit);
            // Don't reset start time if we are just navigating?
            // Actually for exam mode total timer, start time doesn't matter for the question.
            // For practice mode, we might want to reset or keep?
            // Practice mode doesn't allow going back usually.
            setStartTime(Date.now());
        }
    };

    const handleEndSession = async () => {
        if (!session) return;

        const finalSession = endSession(session);
        await saveSession({
            id: finalSession.id,
            mode: finalSession.mode,
            scope: finalSession.scope,
            questions: finalSession.questions,
            responses: finalSession.responses,
            startedAt: finalSession.startedAt.toISOString(),
            endedAt: finalSession.endedAt?.toISOString(),
            synced: false,
        });

        // Sync to backend
        try {
            await fetch('/api/sync-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: finalSession.mode,
                    scope: finalSession.scope,
                    responses: finalSession.responses,
                    startedAt: finalSession.startedAt.toISOString(),
                    endedAt: finalSession.endedAt?.toISOString(),
                }),
            });
        } catch (error) {
            console.error('Failed to sync session:', error);
        }

        router.push(`/practice/summary?id=${finalSession.id}`);
    };

    const proceedToNext = async (updatedSession: SessionState) => {
        if (isSessionComplete(updatedSession)) {
            // End session and show summary
            const finalSession = endSession(updatedSession);
            await saveSession({
                id: finalSession.id,
                mode: finalSession.mode,
                scope: finalSession.scope,
                questions: finalSession.questions,
                responses: finalSession.responses,
                startedAt: finalSession.startedAt.toISOString(),
                endedAt: finalSession.endedAt?.toISOString(),
                synced: false,
            });

            // Sync to backend
            try {
                await fetch('/api/sync-session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        mode: finalSession.mode,
                        scope: finalSession.scope,
                        responses: finalSession.responses,
                        startedAt: finalSession.startedAt.toISOString(),
                        endedAt: finalSession.endedAt?.toISOString(),
                    }),
                });
            } catch (error) {
                console.error('Failed to sync session:', error);
            }

            router.push(`/practice/summary?id=${finalSession.id}`);
        } else {
            await updateSessionState(updatedSession);
        }
    };

    if (!session || !currentQuestion) {
        if (session && session.questions.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                    <div className="text-xl text-slate-400">No questions found for your selection.</div>
                    <Button onClick={() => router.push('/practice/setup')} variant="primary">
                        Go Back to Setup
                    </Button>
                </div>
            );
        }
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        );
    }

    const progress = getSessionProgress(session);
    const isLastQuestion = progress.current === progress.total - 1;

    // Cooling period check
    const coolingPeriod = session.mode === 'practice'
        ? settings?.coolingPeriodPractice
        : settings?.coolingPeriodExam;

    // Use canEndSessionEarly from engine
    const { canEnd, timeRemainingSeconds } = canEndSessionEarly(session, coolingPeriod || 0);

    // Format remaining time as MM:SS
    const remainingMin = Math.floor(timeRemainingSeconds / 60);
    const remainingSec = timeRemainingSeconds % 60;
    const remainingText = `${remainingMin}:${remainingSec.toString().padStart(2, '0')}`;

    // Timer display logic
    const now = new Date();
    const startedAt = new Date(session.startedAt);
    const elapsedSeconds = (now.getTime() - startedAt.getTime()) / 1000;
    const timerDisplay = session.mode === 'practice'
        ? formatTime(timeRemaining)
        : formatTime(Math.floor(elapsedSeconds)); // Show total elapsed time for exam

    return (
        <div className="max-w-3xl mx-auto space-y-4">
            {/* Progress Bar */}
            <div className="glass-card p-4">
                <div className="flex justify-between text-sm text-slate-300 mb-2">
                    <span>
                        Question {progress.current + 1} of {progress.total}
                    </span>
                    <span className={session.mode === 'practice' && timeRemaining <= 5 ? 'text-red-400 pulse-warning' : ''}>
                        {session.mode === 'exam' ? 'Total Time: ' : ''}{timerDisplay}
                    </span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                        className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress.percentage}%` }}
                    />
                </div>
            </div>

            {/* Question Card */}
            <Card className="space-y-6">
                <div>
                    <div className="text-xs text-slate-400 mb-2">
                        {currentQuestion.subject} › {currentQuestion.topic} › Level {currentQuestion.level}
                    </div>
                    <h2 className="text-2xl font-semibold">{currentQuestion.question}</h2>
                </div>

                {!showFeedback ? (
                    <>
                        {/* Answer Input */}
                        {currentQuestion.type === 'mcq' && currentQuestion.options ? (
                            <div className="space-y-3">
                                {currentQuestion.options.map((option, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setUserAnswer(option)}
                                        className={`w-full text-left p-4 rounded-lg border-2 transition-all ${userAnswer === option
                                            ? 'border-primary-500 bg-primary-500/10'
                                            : 'border-slate-600 hover:border-slate-500'
                                            }`}
                                    >
                                        {option}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div>
                                <input
                                    type="text"
                                    value={userAnswer}
                                    onChange={(e) => setUserAnswer(e.target.value)}
                                    className="input-field"
                                    placeholder="Enter your answer"
                                    autoFocus
                                />
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="space-y-3">
                            <div className="flex gap-3">
                                {session.mode === 'exam' && (
                                    <Button
                                        onClick={handlePrevious}
                                        variant="outline"
                                        className="flex-1"
                                        disabled={session.currentQuestionIndex === 0}
                                    >
                                        Previous
                                    </Button>
                                )}
                                <Button onClick={() => handleSkip()} variant="outline" className="flex-1">
                                    Skip
                                </Button>
                                <Button
                                    onClick={handleSubmit}
                                    disabled={!userAnswer}
                                    variant="primary"
                                    className="flex-1"
                                >
                                    Submit
                                </Button>
                            </div>

                            <Button
                                onClick={handleEndSession}
                                disabled={!canEnd}
                                className={`w-full transition-all duration-300 ${canEnd
                                    ? 'bg-red-500 hover:bg-red-600 text-white border-red-600'
                                    : 'bg-red-900/20 text-red-300/50 border-red-900/30 cursor-not-allowed'}`}
                            >
                                {canEnd
                                    ? 'End Session Early'
                                    : `End Session (Wait ${remainingText})`}
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Feedback */}
                        <div
                            className={`p-4 rounded-lg border-2 ${feedbackCorrect
                                ? 'bg-green-500/10 border-green-500'
                                : 'bg-red-500/10 border-red-500'
                                }`}
                        >
                            <p className="text-lg font-semibold mb-2">
                                {feedbackCorrect ? '✓ Correct!' : '✗ Incorrect'}
                            </p>
                            {!feedbackCorrect && (
                                <p className="text-sm">
                                    Correct answer: <strong>{currentQuestion.answer}</strong>
                                </p>
                            )}
                        </div>

                        <Button onClick={handleNext} variant="primary" className="w-full">
                            {isLastQuestion ? 'Exit' : 'Next Question'}
                        </Button>
                    </>
                )}
            </Card>
        </div>
    );
}

export default function SessionPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        }>
            <SessionContent />
        </Suspense>
    );
}
