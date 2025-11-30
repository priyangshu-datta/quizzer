# Local Development Setup Guide

This guide helps you run the app locally with a PostgreSQL database instead of CockroachDB.

## Quick Start

### 1. Start the Local Database

```bash
# Start PostgreSQL in Docker
docker-compose up -d

# Check if it's running
docker-compose ps
```

The database will automatically:
- Create the `quizzer_dev` database
- Run the initialization script from `lib/init-db.sql`
- Create the test user (admin/password)

### 2. Configure Environment Variables

The `.env` file should contain:

```env
DATABASE_URL=postgresql://quizzer:quizzer_dev_pass@localhost:5432/quizzer_dev
AUTH_SECRET=4fJhcPLWz2zeVP7S6xhzCuwb2EWlLRP4NZtkme+1Mvw=
NEXT_PUBLIC_APP_NAME=StudyApp
NEXTAUTH_URL=http://localhost:3000
```

### 3. Restart the Dev Server

```bash
# Stop current server (Ctrl+C)
pnpm dev
```

### 4. Access the App

- **URL**: http://localhost:3000
- **Test Account**: 
  - Username: `admin`
  - Password: `password`

## Database Management

### View Database Logs
```bash
docker-compose logs -f postgres
```

### Connect to Database
```bash
docker-compose exec postgres psql -U quizzer -d quizzer_dev
```

### Stop Database
```bash
docker-compose down
```

### Reset Database (Delete All Data)
```bash
docker-compose down -v
docker-compose up -d
```

## Troubleshooting

### Port 5432 Already in Use
If you have PostgreSQL installed locally:
```bash
# Stop local PostgreSQL
sudo systemctl stop postgresql

# Or change the port in docker-compose.yml:
# ports:
#   - "5433:5432"
# And update DATABASE_URL to use port 5433
```

### Database Connection Error
```bash
# Check if container is running
docker-compose ps

# Restart container
docker-compose restart

# View logs
docker-compose logs postgres
```

### Tables Not Created
```bash
# Recreate the database
docker-compose down -v
docker-compose up -d
```

## What's Different from CockroachDB?

The app uses PostgreSQL-compatible SQL, so everything works the same:
- Same schema
- Same queries
- Same features

When you're ready for production, just:
1. Set up CockroachDB
2. Update `DATABASE_URL` in `.env`
3. Run `lib/init-db.sql` on CockroachDB

No code changes needed!
