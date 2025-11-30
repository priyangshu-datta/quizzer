import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db-client';
import type { SessionResponse } from '@/lib/types';

interface SyncSessionBody {
    mode: 'practice' | 'exam';
    scope: {
        subjects: string[];
        topics: string[];
    };
    responses: SessionResponse[];
    startedAt: string;
    endedAt: string;
}

export async function POST(request: NextRequest) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body: SyncSessionBody = await request.json();
        const userId = session.id;

        // Insert session metadata
        const sessionResult = await query<{ id: string }>(`
      INSERT INTO user_sessions (user_id, mode, scope_description, started_at, ended_at)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [
            userId,
            body.mode,
            JSON.stringify(body.scope), // Ensure this is a string
            new Date(body.startedAt).toISOString(),
            new Date(body.endedAt).toISOString(),
        ]);

        const sessionId = sessionResult[0].id;

        // Insert all responses
        for (const response of body.responses) {
            await query(`
        INSERT INTO session_responses (
          session_id, question_id, user_answer, is_correct, was_skipped, time_spent_seconds
        )
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
                sessionId,
                response.questionId,
                response.userAnswer,
                response.isCorrect,
                response.wasSkipped,
                response.timeSpentSeconds,
            ]);
        }

        return NextResponse.json({ success: true, sessionId });
    } catch (error) {
        console.error('Sync session API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
