import { NextResponse } from 'next/server';
import { query } from '@/lib/db-client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const signupSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const result = signupSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                { error: result.error.errors[0].message },
                { status: 400 }
            );
        }

        const { username, password } = result.data;

        // Check if user already exists
        const existingUser = await query(
            'SELECT id FROM users WHERE username = $1',
            [username]
        );

        if (existingUser.length > 0) {
            return NextResponse.json(
                { error: 'Username already taken' },
                { status: 409 }
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert new user
        const userResult = await query(
            `INSERT INTO users (username, password_hash)
             VALUES ($1, $2)
             RETURNING id, username`,
            [username, hashedPassword]
        );

        const newUser = userResult[0];

        // Create default settings for the new user
        await query(
            `INSERT INTO user_settings (
                user_id, 
                time_limit_level_1, 
                time_limit_level_2, 
                time_limit_level_3, 
                cooling_period_practice, 
                cooling_period_exam
            ) VALUES ($1, 30, 20, 10, 0, 900)`,
            [newUser.id]
        );

        return NextResponse.json(
            { message: 'User created successfully', user: newUser },
            { status: 201 }
        );

    } catch (error) {
        console.error('Signup error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
