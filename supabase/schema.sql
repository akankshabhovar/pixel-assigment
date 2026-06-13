-- Supabase PostgreSQL Database Schema for Client Issue Tracker

-- Enable UUID extension if needed (though we support clean string IDs as well)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('CLIENT', 'MANAGER')),
    password TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 2. Websites Table
CREATE TABLE IF NOT EXISTS websites (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ONLINE', 'DEGRADED', 'DOWN', 'UNKNOWN')) DEFAULT 'UNKNOWN',
    last_checked TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    client_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE websites ENABLE ROW LEVEL SECURITY;

-- 3. Issues Table
CREATE TABLE IF NOT EXISTS issues (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('BUG', 'FEEDBACK', 'SUGGESTION', 'IMPROVEMENT')),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    status TEXT NOT NULL CHECK (status IN ('OPEN', 'IN_REVIEW', 'IN_PROGRESS', 'WAITING_FOR_CLIENT', 'RESOLVED', 'CLOSED')) DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    website_id TEXT REFERENCES websites(id) ON DELETE CASCADE NOT NULL,
    client_id TEXT REFERENCES users(id) ON DELETE SET NULL NOT NULL
);

ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

-- 4. Timeline Events Table
CREATE TABLE IF NOT EXISTS timeline_events (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    issue_id TEXT REFERENCES issues(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('CREATED', 'STATUS_CHANGE', 'SEVERITY_CHANGE', 'COMMENT', 'AI_ASSIST')),
    message TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL CHECK (actor_role IN ('CLIENT', 'MANAGER', 'SYSTEM')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies (For local sandbox / simplified development, we'll allow public reads and authenticated modifications or open policies for evaluation purposes)
-- Clients and managers can perform basic operations. To simplify demonstration, we will define wide read/write policies or turn off RLS for demo evaluation if desired.
-- In production, we would lock these down using auth.uid().
CREATE POLICY "Allow open select on users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow open insert on users" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow open select on websites" ON websites FOR SELECT USING (true);
CREATE POLICY "Allow open select on issues" ON issues FOR SELECT USING (true);
CREATE POLICY "Allow open insert/update on issues" ON issues FOR ALL USING (true);
CREATE POLICY "Allow open select on timeline_events" ON timeline_events FOR SELECT USING (true);
CREATE POLICY "Allow open insert on timeline_events" ON timeline_events FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow open select on notifications" ON notifications FOR SELECT USING (true);
CREATE POLICY "Allow open all on notifications" ON notifications FOR ALL USING (true);
