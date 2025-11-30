import bcrypt from 'bcryptjs';
import { queryOne } from './db-client';

export async function verifyCredentials(username: string, password: string): Promise<{ id: string; name: string } | null> {
    try {
        const user = await queryOne<any>(
            'SELECT * FROM users WHERE username = $1',
            [username]
        );

        if (!user) {
            return null;
        }

        // Debug: log what we got from the database
        console.log('User from DB:', user);
        console.log('Password hash:', user.password_hash);
        console.log('Password being compared:', password);
        console.log('Password length:', password.length);

        // SQLite returns snake_case column names
        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        console.log('Is valid password:', isValidPassword);

        if (!isValidPassword) {
            return null;
        }

        return {
            id: user.id,
            name: user.username,
        };
    } catch (error) {
        console.error('Credential verification error:', error);
        return null;
    }
}
