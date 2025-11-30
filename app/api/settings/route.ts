import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query, queryOne } from '@/lib/db-client';
import type { UserSettings } from '@/lib/types';

export async function GET(request: NextRequest) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const userId = session.id;

        const settings = await queryOne<any>(
            'SELECT * FROM user_settings WHERE user_id = $1',
            [userId]
        );

        if (!settings) {
            // Return defaults if no settings exist
            return NextResponse.json({
                userId,
                timeLimitLevel1: 30,
                timeLimitLevel2: 20,
                timeLimitLevel3: 10,
                coolingPeriodPractice: 0,
                coolingPeriodExam: 15,
            });
        }

        // Map snake_case to camelCase
        const mappedSettings: UserSettings = {
            userId: settings.user_id,
            timeLimitLevel1: settings.time_limit_level_1,
            timeLimitLevel2: settings.time_limit_level_2,
            timeLimitLevel3: settings.time_limit_level_3,
            coolingPeriodPractice: settings.cooling_period_practice,
            coolingPeriodExam: settings.cooling_period_exam,
        };

        return NextResponse.json(mappedSettings);
    } catch (error) {
        console.error('Get settings API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const userId = session.id;
        const body = await request.json();

        // Upsert settings
        await query(`
      INSERT INTO user_settings (user_id, time_limit_level_1, time_limit_level_2, time_limit_level_3, cooling_period_practice, cooling_period_exam)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (user_id)
      DO UPDATE SET
        time_limit_level_1 = $2,
        time_limit_level_2 = $3,
        time_limit_level_3 = $4,
        cooling_period_practice = $5,
        cooling_period_exam = $6
    `, [
            userId,
            body.timeLimitLevel1,
            body.timeLimitLevel2,
            body.timeLimitLevel3,
            body.coolingPeriodPractice,
            body.coolingPeriodExam,
        ]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Update settings API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
