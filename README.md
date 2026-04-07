# Social Media Sentiment Dashboard (Next.js App Router)

Full-stack sentiment dashboard with:
- Next.js App Router + React + Tailwind
- REST APIs in `app/api`
- MongoDB local persistence
- Basic session auth (signup/signin/logout)
- Role-based access (`user` / `admin`) with admin analytics page
- User-scoped data isolation (each user sees only their own posts)
- Recharts visualizations
- Search + sentiment + date-range filters
- Report export (CSV/PDF)
- VADER sentiment analysis with confidence score
- Real-time sentiment analysis while typing
- YouTube link comment sentiment analysis
- Negative sentiment spike alerts (Webhook/Slack/Email)
- Playwright E2E tests

## 1. Folder Structure

```text
social-media-sentiment-dashboard/
├─ .env.example
├─ .eslintrc.json
├─ .gitignore
├─ middleware.ts
├─ next.config.ts
├─ next-env.d.ts
├─ package.json
├─ playwright.config.ts
├─ postcss.config.mjs
├─ tailwind.config.ts
├─ tsconfig.json
├─ tests/
│  └─ e2e/
│     └─ auth-and-flow.spec.ts
└─ src/
   ├─ app/
   │  ├─ api/
   │  │  ├─ analyze/route.ts
   │  │  ├─ auth/
   │  │  │  ├─ login/route.ts
   │  │  │  ├─ logout/route.ts
   │  │  │  └─ me/route.ts
   │  │  ├─ health/route.ts
   │  │  └─ posts/route.ts
   │  ├─ (protected)/
   │  │  ├─ layout.tsx
   │  │  ├─ dashboard/page.tsx
   │  │  ├─ posts/page.tsx
   │  │  └─ upload/page.tsx
   │  ├─ login/page.tsx
   │  ├─ globals.css
   │  ├─ layout.tsx
   │  └─ page.tsx
   ├─ components/
   │  ├─ charts/
   │  │  ├─ SentimentPieChart.tsx
   │  │  └─ SentimentTrendChart.tsx
   │  ├─ LoadingSpinner.tsx
   │  ├─ Navbar.tsx
   │  └─ SentimentBadge.tsx
   ├─ lib/
   │  ├─ auth.ts
   │  ├─ db.ts
   │  └─ sentiment.ts
   ├─ server/
   │  ├─ container.ts
   │  ├─ controllers/
   │  │  ├─ AuthController.ts
   │  │  ├─ PostController.ts
   │  │  └─ SentimentController.ts
   │  ├─ models/
   │  │  └─ Post.ts
   │  ├─ repositories/
   │  │  └─ PostRepository.ts
   │  └─ services/
   │     ├─ PostService.ts
   │     └─ SentimentService.ts
   └─ types/
      └─ index.ts
```

## 2. Clean Architecture + OOP

- **Controllers**: request/response orchestration
- **Services**: business logic (sentiment + analytics)
- **Repository**: data access abstraction
- **Model**: MongoDB schema via Mongoose
- **Container**: dependency wiring

This keeps concerns separated and makes services/repositories testable.

## 3. Setup (Step by Step)

1. Install dependencies:
```bash
npm install
```

2. Start local MongoDB (example):
```bash
mongod --dbpath <your-local-db-path>
```

3. Create environment file:
```bash
cp .env.example .env.local
```
On Windows PowerShell:
```powershell
Copy-Item .env.example .env.local
```
Optionally set `ADMIN_INVITE_CODE` in `.env.local` if you want to create additional admin users.
YouTube comment analysis works directly from video links (public scrape + internal continuation flow). `YOUTUBE_API_KEY` is optional as a fallback.
Set alert variables if you want notifications (`ALERT_*`, `SLACK_WEBHOOK_URL`, `RESEND_API_KEY` + `ALERT_EMAIL_FROM`, or `ALERT_EMAIL_WEBHOOK_URL`).

4. Run app:
```bash
npm run dev
```

5. Open:
`http://localhost:3000/signup`

Create your account with email on the signup page, then sign in with that email/password.

Notes:
- First registered account becomes `admin`
- Any later signup with valid `ADMIN_INVITE_CODE` also becomes `admin`
- Other users are created with role `user`

## 4. API Endpoints

- `POST /api/analyze`
  - body: `{ "text": "I love this!" }`
  - returns: `{ "sentiment": "positive", "score": 0.78, "confidence": 0.91 }`

- `GET /api/posts`
  - optional query: `?sentiment=positive&search=love&dateFrom=2026-01-01&dateTo=2026-01-31`
  - returns posts + summary + trends

- `POST /api/posts` (extra endpoint for create/upload)
  - single: `{ "text": "..." }`
  - bulk: `{ "texts": ["...", "..."] }`
- `DELETE /api/posts`
  - clear all posts of current logged-in user
- `DELETE /api/posts?postId=<id>`
  - delete one post of current logged-in user

- `POST /api/auth/login`
- `POST /api/auth/signup`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/admin/analytics` (admin only)
- `GET /api/reports/export?format=csv|pdf&dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD`
- `POST /api/youtube/analyze`
  - body: `{ "url": "...", "maxComments": 200, "saveToPosts": true }`

## 5. Frontend Features

- Dashboard charts:
  - Sentiment distribution (pie chart)
  - Daily trend (line chart)
  - Date filter + CSV/PDF report export
- Admin page:
  - Global sentiment analytics across all users
  - Per-user sentiment breakdown table
  - Date filter + CSV/PDF report export
- Posts page:
  - Search
  - Sentiment filter
  - Date-range filter
  - Sentiment tags
  - Delete single post
  - Delete all posts for current user
  - CSV/PDF export
- Upload/Input page:
  - Real-time analysis while typing
  - CSV/JSON upload and bulk analyze/store
  - YouTube link comment analysis and optional save-to-posts
- Auth pages:
  - Email-based signup/signin
  - Negative spike emails are sent to that same registered email when configured
- Responsive layout:
  - Mobile and desktop-friendly Tailwind grid/layouts
- UX polish:
  - Loading states
  - Error handling
  - Subtle rise-in/hover animations

## 6. E2E Testing with Playwright

Install browser binaries:
```bash
npx playwright install
```

Run tests:
```bash
npm run test:e2e
```

UI mode:
```bash
npm run test:e2e:ui
```

Current E2E flow:
- signup
- logout + login
- navigate dashboard/upload/posts
- create analyzed post
- verify saved post and positive filter

## 7. Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run test:e2e`
- `npm run test:e2e:ui`
