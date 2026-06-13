# System Architecture - Client Issue Tracker

This document describes the design patterns, data flows, database relationships, and key architectural choices for the Client Issue Tracker platform.

---

## Overall Architecture

The application is structured as a unified monorepo leveraging **Next.js (React)** on the frontend and **Next.js API Routes** on the backend. This enables a secure database connection layer and hides API keys (such as Groq credentials) from client exposure.

```
                  +-----------------------------------+
                  |        Client Browser             |
                  |  (React SPA with Vanilla CSS)     |
                  +-----------------+-----------------+
                                    |
                                    | HTTP Requests (with Bearer JWT in Authorization Header)
                                    v
                  +-----------------+-----------------+
                  |      Next.js Backend Server       |
                  |          (API Routes)             |
                  +--------+-----------------+--------+
                           |                 |
                           | Reads/Writes    | AI Requests
                           v                 v
           +---------------+-------+  +------+-------------------+
           |    Database Wrapper   |  |        AI Engine         |
           |       (db.ts)         |  |        (Groq API)        |
           +----+-------------+----+  +--------------------------+
                |             |
                | Supabase    | Fallback
                v             v
         +------+----+   +----+-----+
         | Supabase  |   | db.json  |
         |  Postgres |   | (Local)  |
         +-----------+   +----------+
```

---

## Database Design

The data schema is engineered around five entities representing users, monitored websites, reported issues, and historical logs.

### Entity-Relationship Model

1. **User**: Represents clients and support managers.
   - One-to-many relationship with `websites` (Client assigned to assets).
   - One-to-many relationship with `issues` (Client reporting problems).
   - One-to-many relationship with `notifications` (In-app alerts).

2. **Website**: Represents the monitored system assets.
   - Belongs to a `User` (Client owner).
   - One-to-many relationship with `issues` (Multiple tickets reported per site).

3. **Issue**: Represents a reported support ticket.
   - Belongs to a `Website` and a `User` (Client reporter).
   - One-to-many relationship with `timeline_events` (Tracking history).

4. **Timeline Event**: Immutable logs mapping the complete lifecycle of a ticket.
   - Belongs to an `Issue`.
   - Event types: `CREATED`, `STATUS_CHANGE`, `SEVERITY_CHANGE`, `COMMENT`, `AI_ASSIST`.

5. **Notification**: User-specific alerts triggered during ticket updates.
   - Belongs to a `User`.

---

## Key Technical Decisions

### 1. Dual Database Layer (`db.ts`)
To balance production readiness with local developer experience, we implemented a polymorphic database client wrapper. The client dynamically queries **Supabase (PostgreSQL)** if variables are defined in the environment, and falls back to a locally written, seeded **JSON Database (`db.json`)** on disk if they are absent. Both layers return identical interfaces, meaning the application logic remains 100% database-agnostic.

### 2. Cryptographic JWT Authentication
Authentication uses secure, token-based sessions. Upon successful login (or auto-registration), the backend signs an HS256 JWT token using a cryptographic secret key (`JWT_SECRET`). This token is stored in the browser's `localStorage` and sent with every API fetch in the `Authorization` header as a Bearer credential (`Bearer <token>`). The server decodes and validates the signature on every request to verify user identity and role boundaries.

### 3. Asymmetric Role Layouts
The UI layout is responsive to the current session role:
- **Clients** see a simplified dashboard focused on their specific websites and reported tickets. They are restricted to reporting issues and marking them as resolved/closed.
- **Managers** see the global queue of all reported issues across the system. They have the administrative power to change priorities (severity), re-route statuses, and generate AI replies.

### 4. Smart AI Failover
The AI triage and draft generation route executes Groq API calls (Llama 3.3). If the Groq service experiences rate-limiting or network blockages, the backend interceptor catches the error and executes local keyword-matching regex heuristics (for classification) and contextual template generation (for drafts). The frontend receives a successful payload without interruption.

---

## Data Flow - Issue Lifecycle

1. **Reporting**:
   - Client completes `/issues/new` form.
   - Clicking **AI Triage** prompts the Groq model. Groq returns suggested category and severity tags along with a brief explanation.
   - On submission, `/api/issues` logs the issue and generates a `CREATED` timeline event.

2. **Triage**:
   - Support manager logs in, views the global queue on the dashboard, and clicks **Details**.
   - The manager can adjust the severity or move the ticket to `IN_PROGRESS` or `IN_REVIEW`.
   - The backend records a `STATUS_CHANGE` timeline event for audit visibility.

3. **Communication**:
   - The manager writes a reply or clicks **AI Auto-Draft Reply** to generate a template using the issue description and historical comments.
   - On submission, `/api/issues/[id]/comments` records a `COMMENT` timeline event and dispatches an unread `Notification` to the client.

4. **Resolution**:
   - Either the client or manager sets the status to `RESOLVED` or `CLOSED`.
   - A final timeline update is recorded, and the client receives a completion alert.
