-- Seed script for Client Issue Tracker

-- 1. Insert Demo Users
INSERT INTO users (id, email, name, role) VALUES
('usr_client_1', 'client@demo.com', 'Alice Carter', 'CLIENT'),
('usr_manager_1', 'manager@demo.com', 'Bob Miller', 'MANAGER')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role;

-- 2. Insert Demo Websites for Alice
INSERT INTO websites (id, name, url, status, last_checked, client_id) VALUES
('web_acme', 'Acme Corp Portal', 'https://acme-portal.com', 'ONLINE', NOW() - INTERVAL '5 minutes', 'usr_client_1'),
('web_blog', 'Client Blog', 'https://aliceblog.io', 'DEGRADED', NOW() - INTERVAL '12 minutes', 'usr_client_1'),
('web_shop', 'E-Commerce Store', 'https://cartshop.com', 'DOWN', NOW() - INTERVAL '2 minutes', 'usr_client_1')
ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, last_checked = EXCLUDED.last_checked;

-- 3. Insert Demo Issues
INSERT INTO issues (id, title, description, category, severity, status, created_at, updated_at, website_id, client_id) VALUES
('iss_checkout_bug', 'Payment Gateway Connection Timeout', 'Getting a connection timeout whenever a customer attempts to pay using credit cards. The checkout page spinner keeps rotating and eventually displays a 504 error.', 'BUG', 'CRITICAL', 'OPEN', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours', 'web_shop', 'usr_client_1'),
('iss_speed_degrad', 'Homepage load speed has degraded significantly', 'The homepage takes over 8 seconds to load images. Seems like there is no caching or image compression implemented on the main banner assets.', 'FEEDBACK', 'MEDIUM', 'IN_PROGRESS', NOW() - INTERVAL '1 day', NOW() - INTERVAL '4 hours', 'web_blog', 'usr_client_1'),
('iss_text_improve', 'Typo in footer copyright notice', 'The footer says Copyright 2024 instead of 2026. Needs a simple update.', 'IMPROVEMENT', 'LOW', 'RESOLVED', NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days', 'web_acme', 'usr_client_1')
ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, severity = EXCLUDED.severity, updated_at = EXCLUDED.updated_at;

-- 4. Insert Timeline Events
INSERT INTO timeline_events (id, issue_id, type, message, actor_name, actor_role, created_at) VALUES
-- Checkout Bug Timeline
('evt_checkout_1', 'iss_checkout_bug', 'CREATED', 'Alice Carter reported: Payment Gateway Connection Timeout', 'Alice Carter', 'CLIENT', NOW() - INTERVAL '2 hours'),

-- Speed Degradation Timeline
('evt_speed_1', 'iss_speed_degrad', 'CREATED', 'Alice Carter reported: Homepage load speed has degraded significantly', 'Alice Carter', 'CLIENT', NOW() - INTERVAL '1 day'),
('evt_speed_2', 'iss_speed_degrad', 'STATUS_CHANGE', 'Bob Miller updated status from OPEN to IN_PROGRESS', 'Bob Miller', 'MANAGER', NOW() - INTERVAL '10 hours'),
('evt_speed_3', 'iss_speed_degrad', 'COMMENT', 'Bob Miller commented: We are looking into this, Alice. We are planning to enable Cloudflare CDN caching and run image optimizations on the asset folder.', 'Bob Miller', 'MANAGER', NOW() - INTERVAL '9 hours'),

-- Typo Improvement Timeline
('evt_typo_1', 'iss_text_improve', 'CREATED', 'Alice Carter reported: Typo in footer copyright notice', 'Alice Carter', 'CLIENT', NOW() - INTERVAL '3 days'),
('evt_typo_2', 'iss_text_improve', 'STATUS_CHANGE', 'Bob Miller updated status from OPEN to IN_PROGRESS', 'Bob Miller', 'MANAGER', NOW() - INTERVAL '2 days 12 hours'),
('evt_typo_3', 'iss_text_improve', 'COMMENT', 'Bob Miller commented: Fixed in commit #aef283a. Deploying now.', 'Bob Miller', 'MANAGER', NOW() - INTERVAL '2 days 1 hours'),
('evt_typo_4', 'iss_text_improve', 'STATUS_CHANGE', 'Bob Miller updated status from IN_PROGRESS to RESOLVED', 'Bob Miller', 'MANAGER', NOW() - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;

-- 5. Insert Notifications
INSERT INTO notifications (id, user_id, message, read, created_at) VALUES
('ntf_typo_resolved', 'usr_client_1', 'Issue "Typo in footer copyright notice" has been resolved by Bob Miller.', FALSE, NOW() - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;
