import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query, queryOne } from '@/lib/db-client';
import { getQuestionById } from '@/lib/session-engine';
import type { DBSessionResponse, IDBSession, SessionMode, SessionScope } from '@/lib/types';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getSession();
    const { id } = await params;

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const userId = session.id;

        // Get session metadata
        const sessionData = await queryOne<{
            id: string;
            mode: SessionMode;
            scope_description: string;
            started_at: Date;
            ended_at: Date;
        }>(
            'SELECT * FROM user_sessions WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (!sessionData) {
            return NextResponse.json({ error: 'Session not found' }, { status: 404 });
        }

        // Get responses
        const responses = await query<DBSessionResponse>(
            'SELECT * FROM session_responses WHERE session_id = $1 ORDER BY answered_at ASC',
            [id]
        );

        // Reconstruct session object similar to IDBSession for the summary view
        // Note: We might not have the full question object in DB if we only stored IDs,
        // but our getQuestionById helper uses the static questions list.
        const fullResponses = responses.map(r => ({
            questionId: r.question_id,
            userAnswer: r.user_answer,
            isCorrect: r.is_correct,
            wasSkipped: r.was_skipped,
            timeSpentSeconds: r.time_spent_seconds,
        }));

        const questions = fullResponses
            .map(r => getQuestionById(r.questionId))
            .filter(Boolean) as any[];

        const historySession: IDBSession = {
            id: sessionData.id,
            mode: sessionData.mode,
            scope: JSON.parse(sessionData.scope_description) as SessionScope,
            questions: questions,
            responses: fullResponses,
            startedAt: new Date(sessionData.started_at).toISOString(),
            endedAt: sessionData.ended_at ? new Date(sessionData.ended_at).toISOString() : undefined,
            synced: true,
        };

        return NextResponse.json(historySession);
    } catch (error) {
        console.error('History API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
