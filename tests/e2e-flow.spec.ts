import { test, expect } from '@playwright/test';

test('Full Multi-Role Client-Manager E2E Journey in headed browser', async ({ page }) => {
  const testEmail = `client_${Math.random().toString(36).substring(2, 7)}@example.com`;
  const testPassword = 'password';

  // --- CLIENT REGISTRATION & LOGIN ---
  // 1. Go to Login Screen
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  const passwordInput = page.locator('input[type="password"]');
  const signInButton = page.locator('button[type="submit"]');

  // Register new client account
  await emailInput.fill(testEmail);
  await page.waitForTimeout(500);
  await passwordInput.fill(testPassword);
  await page.waitForTimeout(500);
  await signInButton.click();

  // 2. Verify Client Dashboard & Auto-provisioned Websites
  await page.waitForURL('http://localhost:3000/');
  const welcomeHeader = page.locator('h1.page-title');
  await expect(welcomeHeader).toContainText('Client');
  
  // Verify default websites exist
  const websiteCards = page.locator('.card:has(h3)');
  await expect(websiteCards).toHaveCount(3);
  await page.waitForTimeout(1000);

  // 3. Report a New Ticket
  const reportButton = page.locator('a:has-text("Report Issue")');
  await reportButton.first().click();
  await page.waitForURL('http://localhost:3000/issues/new');

  const titleInput = page.locator('input[placeholder*="fails on profile page"]');
  const descTextarea = page.locator('textarea[placeholder*="steps lead to it"]');
  const aiTriageButton = page.locator('button:has-text("AI Triage Auto-fill")');

  await titleInput.fill('E2E Database Server Connection Spike');
  await page.waitForTimeout(500);
  await descTextarea.fill('Database connections are peaking and causing 504 server timeout errors during login queries.');
  await page.waitForTimeout(500);

  // Trigger AI Auto-fill
  await aiTriageButton.click();
  await page.waitForTimeout(2000);

  // Verify auto-selected values
  const categorySelect = page.locator('select').nth(1);
  const severitySelect = page.locator('select').nth(2);
  await expect(categorySelect).toHaveValue('BUG');
  
  const severityValue = await severitySelect.inputValue();
  expect(['HIGH', 'CRITICAL']).toContain(severityValue);

  // Submit issue
  const submitIssueButton = page.locator('button[type="submit"]');
  await expect(submitIssueButton).toBeEnabled();
  await submitIssueButton.click();

  // Wait for ticket redirect
  await page.waitForURL('**/issues/iss_*', { timeout: 15000 });
  const issueTitle = page.locator('h1');
  await expect(issueTitle).toContainText('E2E Database Server Connection Spike');
  
  const issueUrl = page.url();
  await page.waitForTimeout(1000);

  // 4. Log out Client
  const logoutButton = page.locator('button[title="Sign Out"]');
  await logoutButton.click();
  await page.waitForURL('http://localhost:3000/login');
  await page.waitForTimeout(1000);

  // --- MANAGER TRIAGE & RESOLUTION ---
  // 5. Log in as Manager
  await emailInput.fill('manager@demo.com');
  await page.waitForTimeout(500);
  await passwordInput.fill('password');
  await page.waitForTimeout(500);
  await signInButton.click();

  await page.waitForURL('http://localhost:3000/');
  await page.waitForTimeout(1000);

  // 6. View reported ticket
  await page.goto(issueUrl);
  await page.waitForTimeout(1000);

  // Post manager comment first
  const commentTextarea = page.locator('textarea[placeholder*="Ask a question or provide"]');
  const postCommentButton = page.locator('button:has-text("Post Reply")');

  await commentTextarea.fill('Connections cleared. Resolving this ticket.');
  await page.waitForTimeout(500);
  await postCommentButton.click();
  await page.waitForTimeout(1500);

  // Update status to Resolved
  const statusDropdown = page.locator('select').first();
  await statusDropdown.selectOption('RESOLVED');
  await page.waitForTimeout(1000);

  // Log out manager
  await logoutButton.click();
  await page.waitForURL('http://localhost:3000/login');
  await page.waitForTimeout(1000);

  // --- CLIENT NOTIFICATION VERIFICATION ---
  // 7. Log in as Client again to verify notifications
  await emailInput.fill(testEmail);
  await page.waitForTimeout(500);
  await passwordInput.fill(testPassword);
  await page.waitForTimeout(500);
  await signInButton.click();

  await page.waitForURL('http://localhost:3000/');
  await page.waitForTimeout(1000);

  // Check notification bell unread badge
  const notificationBell = page.locator('button:has(svg.lucide-bell)');
  await expect(notificationBell).toBeVisible();
  
  // Verify unread badge count is displayed
  const badgeText = await notificationBell.locator('span').innerText();
  expect(parseInt(badgeText)).toBeGreaterThanOrEqual(1);
  
  // Click notification bell
  await notificationBell.click();
  await page.waitForTimeout(1000);

  // Verify resolution message exists in dropdown list
  const notificationDropdown = page.locator('.notifications-dropdown');
  await expect(notificationDropdown).toBeVisible();
  await expect(notificationDropdown).toContainText('has been set to RESOLVED by Bob Miller');
  await page.waitForTimeout(1000);

  // Sign out
  await logoutButton.click();
  await page.waitForURL('http://localhost:3000/login');
  await page.waitForTimeout(1000);
});
