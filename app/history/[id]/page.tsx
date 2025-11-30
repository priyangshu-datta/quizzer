'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import { calculateSessionSummary, getQuestionById } from '@/lib/session-engine';
import type { IDBSession } from '@/lib/types';
import { Suspense } from 'react';

function HistoryContent() {
    const router = useRouter();
    const params = useParams();
    const sessionId = params.id as string;
    const [session, setSession] = useState<IDBSession | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function loadSession() {
            try {
                const response = await fetch(`/api/history/${sessionId}`);
                if (!response.ok) {
                    throw new Error('Session not found');
                }
                const data = await response.json();
                setSession(data);
            } catch (err) {
                setError('Failed to load session details');
                console.error(err);
            } finally {
                setLoading(false);
            }
        }

        if (sessionId) {
            loadSession();
        }
    }, [sessionId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        );
    }

    if (error || !session) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <p className="text-red-400">{error || 'Session not found'}</p>
                <Button onClick={() => router.push('/dashboard')} variant="outline">
                    Back to Dashboard
                </Button>
            </div>
        );
    }

    const summary = calculateSessionSummary({
        id: session.id,
        mode: session.mode,
        scope: session.scope,
        questions: session.questions,
        currentQuestionIndex: session.questions.length,
        responses: session.responses,
        startedAt: new Date(session.startedAt),
        endedAt: session.endedAt ? new Date(session.endedAt) : undefined,
    });

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <Button onClick={() => router.push('/dashboard')} variant="outline" className="text-sm">
                    ← Back to Dashboard
                </Button>
                <div className="text-sm text-slate-400">
                    {new Date(session.startedAt).toLocaleString()}
                </div>
            </div>

            <Card className="text-center space-y-4">
                <h1 className="text-3xl font-bold gradient-text">Session Details</h1>
                <p className="text-slate-400">
                    {session.mode === 'practice' ? 'Practice' : 'Exam'} Mode
                </p>
            </Card>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="text-center">
                    <p className="text-sm text-slate-400">Questions</p>
                    <p className="text-2xl font-bold text-primary-400">{summary.totalQuestions}</p>
                </Card>
                <Card className="text-center">
                    <p className="text-sm text-slate-400">Correct</p>
                    <p className="text-2xl font-bold text-green-400">{summary.correctAnswers}</p>
                </Card>
                <Card className="text-center">
                    <p className="text-sm text-slate-400">Accuracy</p>
                    <p className="text-2xl font-bold text-accent-400">
                        {summary.accuracy.toFixed(1)}%
                    </p>
                </Card>
                <Card className="text-center">
                    <p className="text-sm text-slate-400">Avg Time</p>
                    <p className="text-2xl font-bold text-primary-400">
                        {summary.avgTime.toFixed(1)}s
                    </p>
                </Card>
            </div>

            {/* Question Review */}
            <Card>
                <h2 className="text-xl font-bold mb-4 gradient-text">Question Review</h2>
                <div className="space-y-3">
                    {session.responses.map((response, index) => {
                        const question = getQuestionById(response.questionId);
                        if (!question) return null;

                        return (
                            <div
                                key={index}
                                className={`p-4 rounded-lg border-2 ${response.isCorrect
                                    ? 'bg-green-500/5 border-green-500/30'
                                    : 'bg-red-500/5 border-red-500/30'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <p className="font-medium">
                                        {index + 1}. {question.question}
                                    </p>
                                    <span className={response.isCorrect ? 'text-green-400' : 'text-red-400'}>
                                        {response.isCorrect ? '✓' : '✗'}
                                    </span>
                                </div>
                                <div className="text-sm space-y-1">
                                    <p className="text-slate-400">
                                        Your answer:{' '}
                                        {response.wasSkipped ? (
                                            <span className="text-amber-400">Skipped</span>
                                        ) : (
                                            <span>{response.userAnswer || 'No answer'}</span>
                                        )}
                                    </p>
                                    {!response.isCorrect && (
                                        <p className="text-slate-400">
                                            Correct answer: <span className="text-white">{question.answer}</span>
                                        </p>
                                    )}
                                    <p className="text-slate-500">Time: {response.timeSpentSeconds}s</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Card>
        </div>
    );
}

export default function HistoryPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        }>
            <HistoryContent />
        </Suspense>
    );
}
