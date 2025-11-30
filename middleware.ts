import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
    const cookieStore = await cookies();
    const session = cookieStore.get('session');
    const { pathname } = request.nextUrl;

    const isAuthPage = pathname.startsWith('/auth');
    const isHome = pathname === '/';

    // Allow public files
    if (pathname.startsWith('/_next') || pathname.startsWith('/api/')) {
        return NextResponse.next();
    }

    // If at home page
    if (isHome) {
        if (session) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
        }
        return NextResponse.next();
    }

    //If no session and trying to access protected page, redirect to login
    if (!session && !isAuthPage) {
        return NextResponse.redirect(new URL('/auth/login', request.url));
    }

    // If has session and trying to access auth pages, redirect to dashboard
    if (session && isAuthPage) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|json)$).*)'],
};
