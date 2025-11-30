import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db-client';
import { calculateTopicStats } from '@/lib/utils';
import { getQuestionById } from '@/lib/session-engine';
import type { DashboardData, TopicStats, DBSessionResponse, SessionMode } from '@/lib/types';

export async function GET(request: NextRequest) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        // Get user ID
        const userId = session.id;

        // Get total sessions
        const sessionCountResult = await query<{ count: string }>(
            'SELECT COUNT(*) as count FROM user_sessions WHERE user_id = $1',
            [userId]
        );
        const totalSessions = parseInt(sessionCountResult[0]?.count || '0');

        if (totalSessions === 0) {
            return NextResponse.json({
                totalSessions: 0,
                overallAccuracy: 0,
                avgResponseTime: 0,
                topicStats: [],
                recentSessions: [],
                weaknesses: [],
            } as DashboardData);
        }

        // Get all responses for the user
        const responses = await query<DBSessionResponse>(`
      SELECT sr.*
      FROM session_responses sr
      JOIN user_sessions us ON sr.session_id = us.id
      WHERE us.user_id = $1
    `, [userId]);

        // Calculate overall accuracy and avg time
        const totalResponses = responses.length;
        const correctResponses = responses.filter((r) => r.is_correct).length;
        const overallAccuracy = totalResponses > 0 ? correctResponses / totalResponses : 0;

        const totalTime = responses.reduce((sum, r) => sum + r.time_spent_seconds, 0);
        const avgResponseTime = totalResponses > 0 ? totalTime / totalResponses : 0;

        // Calculate topic stats
        const questions = responses.map((r) => getQuestionById(r.question_id)).filter(Boolean);
        const statsMap = calculateTopicStats(
            responses.map((r) => ({
                questionId: r.question_id,
                userAnswer: r.user_answer,
                isCorrect: r.is_correct,
                wasSkipped: r.was_skipped,
                timeSpentSeconds: r.time_spent_seconds,
            })),
            questions as any[]
        );

        const topicStats = Array.from(statsMap.values());

        // Get weaknesses (bottom 3 by accuracy)
        const weaknesses = topicStats
            .sort((a, b) => a.accuracy - b.accuracy)
            .slice(0, 3);

        // Get recent sessions (last 10)
        const recentSessions = await query<{
            id: string;
            started_at: Date;
            mode: SessionMode;
            accuracy: number;
        }>(`
      SELECT 
        us.id,
        us.started_at,
        us.mode,
        CAST(SUM(CASE WHEN sr.is_correct THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) as accuracy
      FROM user_sessions us
      LEFT JOIN session_responses sr ON sr.session_id = us.id
      WHERE us.user_id = $1
      GROUP BY us.id, us.started_at, us.mode
      ORDER BY us.started_at DESC
      LIMIT 20
    `, [userId]);

        const dashboardData: DashboardData = {
            totalSessions,
            overallAccuracy,
            avgResponseTime,
            topicStats,
            recentSessions: recentSessions.map((s) => ({
                id: s.id,
                date: new Date(s.started_at).toLocaleDateString(),
                timestamp: new Date(s.started_at).getTime(),
                mode: s.mode,
                accuracy: s.accuracy || 0,
            })).reverse(),
            weaknesses,
        };

        return NextResponse.json(dashboardData);
    } catch (error) {
        console.error('Dashboard API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
