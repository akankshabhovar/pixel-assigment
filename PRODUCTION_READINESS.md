# Production Readiness - Guide & Strategy

This document outlines the preparation steps, security policies, and performance strategies required to migrate the Client Issue Tracker application from a local testing environment to a production-grade infrastructure.

---

## 1. Security

### API Key and Token Protection
- **Vercel Env Encryption**: In production, remove all `.env.local` templates and upload credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GROQ_API_KEY`) to Vercel's encrypted Environment Variables store.
- **Server-Side API Insulation**: All Groq API key requests must remain entirely encapsulated in server API routes (`/api/ai`). Under no circumstances should keys be passed to or read from the client browser.

### Supabase Row-Level Security (RLS)
- Disable open-select policies in the production database schema.
- Restrict table access using Supabase JWT tokens (`auth.uid()` mapping):
  ```sql
  -- Production example policy for issues
  CREATE POLICY "Clients can only select their own issues"
  ON issues FOR SELECT
  USING (auth.uid()::text = client_id);
  ```

### SSL & HTTPS
- Enforce strict SSL termination on all endpoints. Supabase and Vercel enforce SSL automatically in production.

---

## 2. Reliability & Resilience

### Database Connection Pooling
- Next.js API routes run in Serverless environments and spawn short-lived instances. A high volume of traffic can overwhelm PostgreSQL connections.
- **Solution**: Configure the database wrapper (`db.ts`) to route connections through Supabase's built-in pooler (**PgBouncer**, port 6543) using transaction mode, rather than direct database connections.

### API Rate-Limiting & Failover
- **Groq API Resilience**: Implement exponential backoff retries when fetching Groq completions.
- **Circuit Breaker**: If the Groq endpoint returns 429 (Too Many Requests), trigger a circuit breaker that defaults to the local regex triage heuristic for 5 minutes, preventing user request blockages.

---

## 3. Performance & Scalability

### Edge Middleware & Caching
- **Static Asset Caching**: monitoing dashboard scripts and layout shells should be cached at the edge (CDN) via Vercel.
- **Data Revalidation**: Configure caching headers on `/api/websites` to revalidate status checks using ISR (Incremental Static Regeneration) or Cache-Control headers:
  ```typescript
  export const revalidate = 60; // Revalidate websites status every 60 seconds
  ```

### Asset Status Checking (Ping Tasks)
- In production, manual pings from client browsers are inefficient.
- **Solution**: Set up a serverless cron task (e.g., Vercel Cron Jobs or GitHub Actions) that requests `/api/cron/ping` every 5-10 minutes in the background, performing the status ping sweep and saving results to Supabase.

---

## 4. Deployment Pipeline

```
+------------------+     +------------------------+     +-------------------+
|  Developer Push  | --> |  GitHub Actions CI/CD  | --> | Vercel Deployment |
|    (GitHub)      |     |  (Typecheck & Lint)    |     |   (Production)    |
+------------------+     +------------------------+     +-------------------+
```

1. **Continuous Integration**:
   - Every push triggers a GitHub Action to run `npm run lint` and `npm run build`.
   - Prevent deployment if TypeScript compilation checks fail.

2. **Supabase Sync**:
   - Track database schema changes in a version-controlled migration folder using tools like Prisma Migrations or Supabase CLI (`supabase migration new`).

---

## 5. Monitoring & Maintenance

### Observability
- **Sentry Integration**: Add Sentry to both client and server pages to log errors, API crashes, and failed database operations.
- **Vercel Analytics**: Monitor site latency, Cumulative Layout Shift (CLS), and Core Web Vitals to maintain smooth SaaS-style animations.

### Database Backups
- Configure Supabase automatic daily logical backups.
- For high-reliability, write an hourly script to stream Postgres backups into an AWS S3 bucket.
