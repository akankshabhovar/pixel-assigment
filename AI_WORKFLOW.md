# AI Workflow - Development Log & Reflection

This document details the usage of AI-assisted tools during the development of the Client Issue Tracker platform, outlining prompts used, workflow reflection, and key engineering learnings.

---

## Tools Used

1. **Antigravity (Gemini 3.5 Flash)**: Acted as the core agentic AI coding companion, managing project structure, writing backend API routes, implementing Vanilla CSS design layouts, and verifying compiler build checks.
2. **Groq API (Llama 3.3 70B)**: Serves as the runtime AI assistant embedded in the application for ticket categorization, severity checks, and manager reply drafting.

---

## Prompts Used at Runtime

These are the exact prompts embedded in the application code (`/api/ai/route.ts`) to communicate with the Groq API.

### 1. Triage Auto-Classification
```
System Prompt:
"You are an AI issue triage assistant. Analyze the issue title and description and classify it. You must return a JSON object with fields: "category" (must be one of: BUG, FEEDBACK, SUGGESTION, IMPROVEMENT), "severity" (must be one of: LOW, MEDIUM, HIGH, CRITICAL), and "reasoning" (a brief 1-2 sentence explanation of your decision). Do not include any other markdown formatting outside the JSON object."

User Payload:
"Title: [Issue Title]
Description: [Issue Description]"
```

### 2. Support Response Auto-Drafting
```
System Prompt:
"You are a professional support manager replying to a client. Based on the issue details and the history of comments/timeline events, draft a polite, professional, and action-oriented response to the client. Keep the response concise (1-2 paragraphs) and helpful. Return a JSON object with a single field "reply" containing the drafted text. Do not output anything other than this JSON."

User Payload:
"Issue Title: [Title]
Category: [Category]
Severity: [Severity]

Timeline History:
[List of previous comments and timeline updates]"
```

---

## Reflection

### How AI Assisted the Workflow
- **Boilerplate and Setup**: Moving the initial Next.js project into the workspace structure and initializing packages was executed quickly.
- **SQL & Type Generation**: Creating matching schemas for both Supabase PostgreSQL and the TypeScript-friendly JSON file-based database client was handled concurrently, ensuring type safety.
- **Design Inspiration**: Translating the visual guidance of `pixel-future.com` into a dark-mode Vanilla CSS variables palette with glassmorphism and pulsing indicator loops was highly efficient compared to hand-crafting styles from scratch.

### Where Manual Intervention Was Required
- **Next.js 16 Compatibility**: The Next.js 16 compiler requires dynamic routing parameters (`params`) in server routes to be treated as a Promise. A manual override was needed to await `params` in both GET and PATCH endpoints in `issues/[id]` route files.
- **TypeScript Null Checks**: The TypeScript build compiler flagged compilation warnings on `currentUser` references within the Client Component page file. We manually refactored the JSX markup to include optional chaining (`currentUser?.role`) to prevent compilation crashes during initial mounting phases.
- **Unified Registration Password Tracking**: Since we had no separate "Register" page, we updated the backend login route to auto-register new emails while saving their password. This required adding a `password` column to both the mock database schema and the live Supabase database via Prisma schema updates (`npx prisma db push`).
- **Supabase Row Level Security (RLS)**: Disabling RLS on sandbox tables to allow dynamic insert operations (like registering a new client and generating default website assets) to proceed without policy violations.
- **Test Runner Isolation**: Configured custom exclude patterns in `vitest.config.ts` and created `playwright.config.ts` to isolate Playwright browser tests (`*.spec.ts`) from Vitest unit tests (`*.test.ts`).

### Key Learnings
1. **Fallback Resiliency**: Designing a database wrapper that falls back to local JSON files if Supabase is offline is a powerful pattern for both user testing and testing environments.
2. **JSON Schema Enforcement in LLMs**: Mandating `response_format: { type: 'json_object' }` on Groq API requests prevents parsing crashes, making LLMs highly reliable back-end processing agents.
3. **Database Schema Syncing**: Utilizing Prisma Client's raw execute tools (`$executeRawUnsafe`) in small scripts inside the node workspace is an effective way to adjust remote sandbox environments quickly.
