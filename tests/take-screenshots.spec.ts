import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test('Capture Screenshots of Key Workflows', async ({ page }) => {
  // Set viewport for a premium desktop experience
  await page.setViewportSize({ width: 1280, height: 850 });

  const screenshotsDir = path.join(process.cwd(), 'public', 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  // --- 1. Login Screen ---
  await page.goto('/login');
  await page.waitForTimeout(1500); // Allow styles to settle
  await page.screenshot({ path: path.join(screenshotsDir, 'login.png') });
  console.log('Saved login.png');

  // Fill in client credentials
  const emailInput = page.locator('input[type="email"]');
  const passwordInput = page.locator('input[type="password"]');
  const signInButton = page.locator('button[type="submit"]');

  await emailInput.fill('client@demo.com');
  await page.waitForTimeout(200);
  await passwordInput.fill('password');
  await page.waitForTimeout(200);
  await signInButton.click();

  // Wait for redirect to dashboard
  await page.waitForURL('**/');
  await page.waitForTimeout(1500);

  // Trigger asset ping check to refresh status displays
  const pingButton = page.locator('button:has-text("Ping Assets")');
  if (await pingButton.isVisible()) {
    await pingButton.click();
    await page.waitForTimeout(2000); // Wait for ping response and animations
  }

  // --- 2. Client Dashboard ---
  await page.screenshot({ path: path.join(screenshotsDir, 'dashboard.png') });
  console.log('Saved dashboard.png');

  // --- 3. Issue Creation + AI Triage Auto-fill ---
  await page.goto('/issues/new');
  await page.waitForTimeout(1500);

  const titleInput = page.locator('input[placeholder*="fails on profile page"]');
  const descTextarea = page.locator('textarea[placeholder*="steps lead to it"]');
  const aiTriageButton = page.locator('button:has-text("AI Triage Auto-fill")');

  await titleInput.fill('High Latency Spike on User Registration API');
  await page.waitForTimeout(300);
  await descTextarea.fill(
    'The registration endpoint (/api/auth/register) is experiencing extreme latency spikes exceeding 6500ms, causing users to get a server timeout error when registering. The CPU usage of the DB database server rises to 98% during these times.'
  );
  await page.waitForTimeout(500);

  // Click AI Triage Auto-fill and wait for results panel
  await aiTriageButton.click();
  await page.waitForSelector('text=AI Triage Recommendations Applied', { timeout: 15000 });
  await page.waitForTimeout(1500); // Let layout and styles render nicely

  await page.screenshot({ path: path.join(screenshotsDir, 'new_issue.png') });
  console.log('Saved new_issue.png');

  // Submit the issue
  const submitIssueButton = page.locator('button[type="submit"]');
  await submitIssueButton.click();

  // Wait for redirect to issue details page
  await page.waitForURL('**/issues/iss_*', { timeout: 15000 });
  const clientIssueUrl = page.url();
  await page.waitForTimeout(1500);

  // Sign out client
  const logoutButton = page.locator('button[title="Sign Out"]');
  await logoutButton.click();
  await page.waitForURL('/login');
  await page.waitForTimeout(1000);

  // --- 4. Manager Issue Triage & AI Response Drafting ---
  await emailInput.fill('manager@demo.com');
  await page.waitForTimeout(200);
  await passwordInput.fill('password');
  await page.waitForTimeout(200);
  await signInButton.click();

  await page.waitForURL('**/');
  await page.waitForTimeout(1000);

  // Navigate directly to the client's reported issue
  await page.goto(clientIssueUrl);
  await page.waitForTimeout(1500);

  // Trigger AI Auto-Draft Reply
  const aiDraftButton = page.locator('button:has-text("AI Auto-Draft Reply")');
  if (await aiDraftButton.isVisible()) {
    await aiDraftButton.click();
    await page.waitForTimeout(3000); // Allow LLM response generation and display
  }

  // Scroll down slightly if needed to show both details and the draft reply box beautifully
  await page.screenshot({ path: path.join(screenshotsDir, 'issue_details.png') });
  console.log('Saved issue_details.png');

  // Log out manager
  await logoutButton.click();
});
