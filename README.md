---

# 📘 **Project Specification: Adaptive Study App (Web + Mobile PWA)**  
**Version**: 1.0  
**Date**: November 26, 2025  
**Author**: AI Assistant (based on user requirements)

---

## 🎯 **1. Vision & Purpose**

A cross-platform, adaptive learning application that enables users to:
- Practice or take timed exams on academic questions
- Focus on specific **subjects** or **topics**
- Receive intelligent feedback based on **accuracy** and **response speed**
- Track long-term progress with rich analytics
- Work seamlessly across devices (via cloud sync) and offline (via local persistence)
- Feel like a native mobile app (PWA)

---

## 🧩 **2. Core Features**

### 2.1 **Authentication**
- **Username + password** login (no email/SMS verification)
- Session persistence via secure HTTP-only cookies (NextAuth.js)
- Passwords stored as **bcrypt hashes** in database
- No social login (OAuth) — credentials-only

### 2.2 **Question Engine**
#### Input Format
- Static dataset: `questions.json` (bundled at build time)
- Immutable question IDs (for consistent tracking across updates)
- Each question includes:
  ```ts
  {
    id: string;
    type: "mcq" | "blank";
    subject: string;       // e.g., "Physics"
    topic: string;         // e.g., "Thermodynamics"
    level: 1 | 2 | 3;      // determines time limit
    question: string;
    options?: string[];    // optional; ignored if type="blank"
    answer: string | number;
  }
  ```

#### Question Types
| Type | Behavior |
|------|--------|
| **MCQ** | User selects one option from list |
| **Blank (Numerical)** | Input must be valid number; compared as number |
| **Blank (Phrase)** | Input normalized: `trim().toLowerCase().replace(/\s+/g, ' ')` |

> 💡 **Smart Parsing**: Even if `options` exist, `type: "blank"` forces fill-in-the-blank UI.

#### Session Rules
- **No repetition** within a session
- Questions **shuffled** per session
- Session = one continuous attempt until user ends or exhausts filtered question pool

### 2.3 **Modes**
| Mode | Behavior |
|------|--------|
| **Practice** | Immediate feedback after each question (correct/incorrect + correct answer) |
| **Exam** | No feedback until session ends; final report shown |

### 2.4 **Time Management**
- Time limit per question based on `level`:
  - Level 1 → **30 seconds**
  - Level 2 → **20 seconds**
  - Level 3 → **10 seconds**
- User can **skip** anytime
- Timer auto-submits as **skipped** on timeout
- Remaining time displayed prominently

### 2.5 **Scope Selection (Granular Filtering)**
User can define session scope via:
- **Multi-subject selection** (checkboxes)
  - "Select All" / "Select None" toggle
- **Per-subject topic expansion**
  - After selecting subjects, user sees topics under each
  - Can check/uncheck individual topics
- Final question pool = union of all selected (subject, topic) pairs

> ✅ **Flexibility**:  
> - Select 1 subject + 2 topics  
> - Select 3 subjects (all topics)  
> - Select entire question bank  

### 2.6 **Response Tracking & Persistence**
#### Real-time Local Storage
- Uses **IndexedDB** (via `idb` library) for structured, async local storage
- Stores:
  - Current session state
  - Unsynced responses
  - User settings (fallback)
- Survives page reloads, offline usage

#### Cloud Sync
- At **session end**, all responses are sent to backend via `POST /api/sync-session`
- Backend saves to **CockroachDB**
- If offline:
  - App queues session for later sync
  - Shows “Sync pending” banner
  - Auto-syncs on next online launch

### 2.7 **Performance Metrics & Feedback**
Two core metrics per (subject, topic):
1. **Accuracy** = `correct / attempted`
2. **Speed** = `avg(time_spent) vs expected_time_limit`

#### Feedback Matrix
| Accuracy | Speed     | Verdict & Suggestion |
|--------|----------|--------------------|
| ✅ **High** (≥75%) | ✅ **Fast** (≤70% of time limit) | **Strong** — “You’ve mastered this! Try higher difficulty.” |
| ✅ **High** | ❌ **Slow** (> time limit) | “You’re mostly correct but slow. Practice under pressure — try hard level.” |
| ❌ **Low** (<75%) | ✅ **Fast** | “You’re rushing. Slow down, focus on understanding — go to easy level.” |
| ❌ **Low** | ❌ **Slow** | “This is a weak area. Practice easy-level questions repeatedly until confident.” |

> Thresholds are **configurable** in future; hardcoded for MVP.

### 2.8 **Dashboard & Analytics**
- **Summary Cards**:
  - Total sessions
  - Overall accuracy
  - Avg response time
- **Per-Subject/Topic Breakdown**:
  - Accuracy % (color-coded)
  - Avg time vs expected
  - Strength label (from matrix above)
- **Charts** (via Recharts):
  - Bar chart: Accuracy by topic
  - Line chart: Performance trend over time (last 10 sessions)
- **Weakness Highlight**: Top 3 topics needing practice

### 2.9 **User Settings**
Accessible via Settings page (or dashboard sidebar):
- Custom time limits per level (overrides defaults)
- Toggle PWA install prompt
- View account info
- Clear local data (with warning)

> Settings saved to **CockroachDB** (`user_settings` table) and synced across devices.

### 2.10 **Progressive Web App (PWA)**
- Installable on Android/iOS
- Works offline (session tracking)
- Native-like experience:
  - Splash screen
  - App icon
  - Full-screen mode
- Implemented via `next-pwa` + custom manifest

---

## 🏗️ **3. Technical Architecture**

### 3.1 **Frontend**
- **Framework**: Next.js 16+ (App Router, React Server Components optional)
- **Styling**: Tailwind CSS + `@headlessui/react` (for accessible checkboxes, modals)
- **State**: React Context + Zustand (for global session state)
- **Local DB**: `idb` (IndexedDB wrapper)
- **Charts**: Recharts (lightweight, SSR-compatible)
- **Validation**: Zod (for settings/schema validation)
- **PWA**: `next-pwa`

### 3.2 **Backend (Vercel Serverless Functions)**
- **Auth**: NextAuth.js v5 (Credentials provider + JWT)
- **API Routes**:
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/questions` → returns static filtered list (for scope preview)
  - `POST /api/sync-session`
  - `GET /api/dashboard`
  - `PUT /api/settings`
- **Database**: CockroachDB Serverless (PostgreSQL wire-compatible)
- **Driver**: `pg` (node-postgres) with connection pooling disabled (serverless-friendly)

### 3.3 **Database Schema (CockroachDB)**

```sql
-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User preferences
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  time_limit_level_1 INT NOT NULL DEFAULT 30,
  time_limit_level_2 INT NOT NULL DEFAULT 20,
  time_limit_level_3 INT NOT NULL DEFAULT 10
);

-- Session metadata
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('practice', 'exam')),
  scope_description JSONB NOT NULL, -- e.g., {"subjects": ["Math"], "topics": ["Algebra"]}
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- Individual responses
CREATE TABLE session_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,        -- matches static JSON id
  user_answer TEXT,
  is_correct BOOLEAN,
  was_skipped BOOLEAN DEFAULT false,
  time_spent_seconds INT NOT NULL,
  answered_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_responses_session ON session_responses(session_id);
CREATE INDEX idx_responses_question ON session_responses(question_id);
```

### 3.4 **Static Data**
- File: `/data/questions.json` (imported as ES module for type safety)
- Never modified at runtime
- Updated only via code deployment

### 3.5 **Offline Strategy**
| Scenario | Behavior |
|--------|--------|
| **Online** | Save to IndexedDB + immediately sync to DB |
| **Offline** | Save to IndexedDB only; mark as “pending sync” |
| **Next Launch (Online)** | Auto-sync all pending sessions |

---

## 📦 **4. Project Structure (Next.js 14 App Router)**

```
/app
  /api
    /auth
      route.ts        # NextAuth handlers
    /sync-session
      route.ts        # POST: save session to DB
    /dashboard
      route.ts        # GET: return stats
    /settings
      route.ts        # GET/PUT user settings
  /auth
    /login
      page.tsx
  /dashboard
    page.tsx          # Main analytics view
  /practice
    /setup
      page.tsx        # Scope selector (subjects/topics)
    /session
      page.tsx        # Question engine
  /settings
    page.tsx
  layout.tsx          # Root layout + PWA, auth provider
  page.tsx            # Home → redirect to dashboard or login

/data
  questions.json      # Static question bank

/lib
  db.ts               # CockroachDB client
  idb.ts              # IndexedDB wrapper
  auth.ts             # NextAuth config
  session-engine.ts   # Logic for timing, validation, feedback
  utils.ts            # Normalization, feedback logic

/public
  manifest.json
  icons/              # PWA icons

next.config.js        # PWA config
tailwind.config.ts
middleware.ts         # Auth protection
```

---

## 🌐 **5. Deployment**

### Hosting
- **Frontend + API**: Vercel (automatic serverless function deployment)
- **Database**: CockroachDB Serverless (free tier: 5GB, 5B requests/month)

### Environment Variables (Vercel)
```env
DATABASE_URL=postgresql://...  # CockroachDB connection string
AUTH_SECRET=...                # NextAuth secret (32+ chars)
NEXT_PUBLIC_APP_NAME="StudyApp"
```

### PWA Requirements
- HTTPS (automatic on Vercel)
- `manifest.json`
- Service worker (`next-pwa` handles this)
- Responsive design (Tailwind ensures this)

---

## 🔒 **6. Security & Privacy**

- Passwords: **bcrypt (12 rounds)**
- Sessions: **JWT in secure, HTTP-only cookies**
- API routes: protected by auth middleware
- No sensitive data in client-side state
- CockroachDB: encrypted at rest + in transit

> ⚠️ **Limitation**: This is **not enterprise-grade security** — suitable for personal/educational use.

---

## 📈 **7. Future Extensibility**

- Add question import (admin panel)
- Multi-user classrooms
- AI-generated explanations
- Daily challenges
- Export stats to CSV
- Dark mode toggle

---

## ✅ **8. Summary of What Will Be Implemented**

| Feature | Status |
|-------|--------|
| Username/password auth | ✅ |
| MCQ + Blank (numerical/phrase) | ✅ |
| Time-limited questions | ✅ |
| Skip/Confirm/Next | ✅ |
| Static JSON question source | ✅ |
| Session stats (time, correctness) | ✅ |
| Dashboard with charts & insights | ✅ |
| No question repetition per session | ✅ |
| Practice vs Exam mode | ✅ |
| Multi-subject + multi-topic selection | ✅ |
| IndexedDB for offline support | ✅ |
| CockroachDB sync | ✅ |
| Adaptive feedback (4-type matrix) | ✅ |
| User-configurable time limits | ✅ |
| PWA (installable, offline-capable) | ✅ |
| Vercel deployment ready | ✅ |
