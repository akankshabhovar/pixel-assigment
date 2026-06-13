# Client Issue Tracker

A modern, professional SaaS-style Client Issue Tracker platform designed for clients to monitor their websites, report issues, and view progress, and for support managers to review, prioritize, respond to, and resolve issues.

Inspired by the clean visual language of [pixel-future.com](https://pixel-future.com), this platform features glassmorphic UI cards, real-time website status dashboards, dynamic vertical timelines, in-app notifications, and Groq-powered AI triage helpers.

---

## Technical Stack
- **Frontend**: React JS (using Next.js 16 App Router)
- **Backend**: Next.js API Routes (Serverless endpoints securing API keys)
- **Database**: Supabase (PostgreSQL Database) with a **Zero-Configuration Local Fallback** (reads/writes to `db.json` automatically if Supabase is not configured)
- **AI Triage & Drafts**: Groq API (using Llama 3.3 70B via a `GROQ_API_KEY`) with a **Local Keyword Heuristic Fallback** (runs offline if no key is configured)
- **Styling**: Vanilla CSS (CSS Variables, keyframe animations, responsive flex/grid layouts)

---

## Setup Instructions

### 1. Clone & Install Dependencies
Navigate to the project directory and run:
```bash
npm install
```

### 2. Environment Configuration
Create a `.env.local` file in the root directory:
```env
# Optional: Supabase configuration (omit to use the local file-based database)
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Optional: Groq API configuration (omit to use local smart keyword fallback)
GROQ_API_KEY=your-groq-api-key
```

### 3. Database Migration & Seeding (Supabase Setup)
If you are using **Supabase**:
1. Copy the contents of [`supabase/schema.sql`](file:///e:/Akanksha/pixel-assigment/supabase/schema.sql) and paste them into the **Supabase SQL Editor** to create the tables.
2. Copy the contents of [`supabase/seed.sql`](file:///e:/Akanksha/pixel-assigment/supabase/seed.sql) and paste them into the **Supabase SQL Editor** to populate starting data.

*If you are **not** using Supabase, the application automatically creates and seeds a local file `db.json` in the root folder, so you can test immediately with zero configuration!*

---

## Run Instructions

To start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Key Features & Workflows

### 1. Cryptographic JWT Authentication
The application implements standard, token-based authentication:
- **Login Screen**: Located at `/login`. Features email and password validation.
- **Default Accounts**:
  - **Client**: `client@demo.com` (password: `password`)
  - **Support Manager**: `manager@demo.com` (password: `password`)
- **Dynamic Registration**: If you enter a new email address, the login API dynamically registers you as a `CLIENT` and stores your password in the database.
- **Auto-provisioned Assets**: Upon registration, the system automatically creates 3 baseline website monitors (Acme Portal, Client Blog, E-Commerce Store) so your dashboard is fully populated.
- **Session Tokens**: Logged-in users receive a signed JWT token stored in `localStorage` under `x-user-token`, which is verified by API endpoints.

### 2. Website Monitoring
The dashboard lists monitored assets (websites) with status indicators:
- **ONLINE** (green indicator)
- **DEGRADED** (amber indicator)
- **DOWN** (red pulsing indicator)
- Clicking the **"Ping Assets"** button at the top simulates a live ping sweep, updating statuses in real-time.

### 3. AI Triage Assist (Client)
When a client reports a new issue under `/issues/new`, they can write a summary and description and click the **"AI Triage Auto-fill"** button.
- Groq analyzes the text to determine the category (Bug, Feedback, Suggestion, Improvement) and severity (Low, Medium, High, Critical).
- It displays a panel showing the AI's triage reasoning.

### 4. Interactive Timeline & AI Draft Reply (Manager)
On the issue details page, both roles see a detailed timeline of events (creation, comments, status changes).
- Support managers can click the **"AI Auto-Draft Reply"** button.
- Groq reads the issue details and timeline history to draft a professional support response in the text area.

---

## Screenshots of Key Workflows

### 1. User Authentication (Login & Auto-Registration)
A premium login interface featuring email and password input fields, role boundaries validation, and dynamic auto-registration for new client emails:
![User Authentication](public/screenshots/login.png)

### 2. Client Dashboard & Website Status Monitoring
Displays monitored assets (websites) with active uptime statuses (Online, Degraded, Down), live ping sweep trigger, and open issues count:
![Client Dashboard](public/screenshots/dashboard.png)

### 3. Issue Submission & AI Triage Auto-fill
Form allowing clients to report tickets with custom details and invoke the Groq AI engine to auto-classify category/severity tags:
![Issue Submission & AI Triage](public/screenshots/new_issue.png)

### 4. Issue Timeline, Status Updates & AI Response Drafting
Chronological event logs tracking status/severity updates, comment feeds, and Groq-generated response drafts for support managers:
![Issue Details & Timeline](public/screenshots/issue_details.png)

---

## Assumptions Made
1. **Mock Security**: Simple string passwords are used for verification without cryptographic salting/hashing to simplify setup.
2. **Local Fallbacks**: Implemented file-based database (`db.json`) and heuristic classifiers so the assessor can run and review the entire application immediately without pasting API keys.
3. **Uptime Ping**: Simulated ping triggers update the database records dynamically to show how status changes propagate.
