# Adaptive Study App - Setup Guide

## Prerequisites

- **Node.js** 18+ and **pnpm** installed
- **CockroachDB** Serverless account (free tier available at [cockroachlabs.cloud](https://cockroachlabs.cloud))

## Setup Steps

### 1. Database Setup

1. Create a CockroachDB Serverless cluster
2. Get your connection string
3. Run the database initialization script:
   ```bash
   # Connect to your database and run:
   cat lib/init-db.sql | cockroach sql --url "YOUR_CONNECTION_STRING"
   ```

### 2. Environment Configuration

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your values:
   ```env
   DATABASE_URL=your_cockroachdb_connection_string
   AUTH_SECRET=$(openssl rand -base64 32)
   NEXT_PUBLIC_APP_NAME=StudyApp
   NEXTAUTH_URL=http://localhost:3000
   ```

### 3. Install Dependencies

```bash
pnpm install
```

### 4. Run Development Server

```bash
pnpm dev
```

The app should now be running at [http://localhost:3000](http://localhost:3000)

## Test Account

- **Username**: `admin`
- **Password**: `password`

## Features

- ✅ **Authentication** - Secure login with NextAuth.js
- ✅ **Question Engine** - MCQ and fill-in-the-blank questions
- ✅ **Practice & Exam Modes** - Different feedback styles
- ✅ **Timer** - Auto-skip on timeout based on difficulty
- ✅ **Analytics Dashboard** - Nivo charts for performance tracking
- ✅ **Offline Support** - IndexedDB for local persistence
- ✅ **PWA** - Install as mobile app
- ✅ **Custom Settings** - Adjustable time limits per level

## Project Structure

```
/app                    - Next.js app router pages
  /api                  - API routes
  /auth/login           - Login page
  /dashboard            - Analytics dashboard
  /practice             - Practice flow (setup, session, summary)
  /settings             - User settings
/components             - Reusable UI components
/data                   - Static question dataset
/lib                    - Core logic (db, auth, session engine, utils)
/public                 - Static assets and PWA icons
```

## Deployment

### Vercel Deployment

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

The app will automatically configure serverless functions and PWA support.

## Troubleshooting

**Database connection issues**: Make sure your DATABASE_URL includes `?sslmode=verify-full` for CockroachDB

**Auth not working**: Verify AUTH_SECRET is set and NEXTAUTH_URL matches your domain

**PWA not installing**: PWA is disabled in development mode. Build and serve production bundle to test PWA features.

## Next Steps

- Add more questions to `data/questions.json`
- Customize time limits in settings
- Explore analytics dashboard after completing sessions
- Install as PWA on mobile device

Enjoy learning! 📚
