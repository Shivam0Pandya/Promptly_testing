import { test, expect } from '@playwright/test';

const uniqueId = () => `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;

async function switchToRegister(page) {
  await page.getByRole('button', { name: 'Register Here' }).click();
  await expect(page.getByRole('heading', { name: 'Create Your Account' })).toBeVisible();
}

test.describe('Promptly authentication and workspace E2E', () => {
  test('registers a new user and logs in successfully', async ({ page }) => {
    const id = uniqueId();
    const email = `e2e-${id}@example.test`;
    const password = 'PromptlyE2E!234';

    await page.goto('/');
    await switchToRegister(page);
    await page.locator('input[placeholder="e.g. john_doe"]').fill(`E2E User ${id}`);
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Register Now' }).click();

    await expect(page.getByText(/Registration successful/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();

    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByRole('heading', { name: 'Active Workspaces' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('token'))).not.toBeNull();
  });

  test('rejects login with invalid credentials', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[placeholder="you@example.com"]').fill(`missing-${uniqueId()}@example.test`);
    await page.locator('input[type="password"]').fill('wrong-password');
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByText('Invalid credentials')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  });

  test('creates a workspace after authentication', async ({ page }) => {
    const id = uniqueId();
    const email = `workspace-${id}@example.test`;
    const password = 'PromptlyE2E!234';

    await page.goto('/');
    await switchToRegister(page);
    await page.locator('input[placeholder="e.g. john_doe"]').fill(`Workspace User ${id}`);
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Register Now' }).click();
    await expect(page.getByText(/Registration successful/i)).toBeVisible();

    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Log In' }).click();
    await expect(page.getByRole('heading', { name: 'Active Workspaces' })).toBeVisible();

    const workspaceName = `E2E Workspace ${id}`;
    await page.getByRole('button', { name: 'Add Workspace' }).click();
    await expect(page.getByRole('heading', { name: 'Add New Workspace' })).toBeVisible();
    await page.locator('input[placeholder="e.g., My New Project Team"]').fill(workspaceName);
    await page.getByRole('button', { name: 'Create', exact: true }).click();

    await expect(page.getByText(workspaceName)).toBeVisible();
  });

  test('session-data test: removing the stored token returns the app to login after reload', async ({ page }) => {
    const id = uniqueId();
    const email = `session-${id}@example.test`;
    const password = 'PromptlyE2E!234';

    await page.goto('/');
    await switchToRegister(page);
    await page.locator('input[placeholder="e.g. john_doe"]').fill(`Session User ${id}`);
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Register Now' }).click();
    await expect(page.getByText(/Registration successful/i)).toBeVisible();
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Log In' }).click();

    // Client-side session-data manipulation: remove the JWT from localStorage.
    await page.evaluate(() => localStorage.removeItem('token'));
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  });

  test('unauthenticated API request is rejected with HTTP 401', async ({ request }) => {
    const response = await request.get('http://127.0.0.1:5000/api/workspaces');
    expect(response.status()).toBe(401);
  });

  test('shows a recoverable message when registration API is unavailable', async ({ page }) => {
    await page.route('**/api/users/login', route => route.abort('failed'));
    await page.goto('/');
    await page.locator('input[placeholder="you@example.com"]').fill('offline@example.test');
    await page.locator('input[type="password"]').fill('any-password');
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByText(/Something went wrong/i)).toBeVisible();
  });

  test('registration form rejects invalid input', async ({ page }) => {
  await page.goto('/');
  await switchToRegister(page);

  // Submit the empty registration form.
  await page.getByRole('button', { name: 'Register Now' }).click();

  // Browser should prevent submission because required fields are empty.
  await expect(
    page.locator('input[placeholder="e.g. john_doe"]')
  ).toHaveAttribute('required', '');

  await expect(
    page.locator('input[placeholder="you@example.com"]')
  ).toHaveAttribute('required', '');

  // Verify invalid email is rejected by browser validation.
  await page.locator('input[placeholder="e.g. john_doe"]').fill('Test User');
  await page.locator('input[placeholder="you@example.com"]').fill('invalid-email');
  await page.locator('input[type="password"]').fill('PromptlyE2E!234');

  const emailValidity = await page
    .locator('input[placeholder="you@example.com"]')
    .evaluate((element) => element.checkValidity());

  expect(emailValidity).toBe(false);
});


  test('creates a prompt inside an authenticated workspace', async ({ page }) => {
    const id = uniqueId();
    const email = `prompt-${id}@example.test`;
    const password = 'PromptlyE2E!234';

    // Register a new user.
    await page.goto('/');
    await switchToRegister(page);

    await page.locator('input[placeholder="e.g. john_doe"]').fill(`Prompt User ${id}`);
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Register Now' }).click();

    await expect(page.getByText(/Registration successful/i)).toBeVisible();

    // Log in.
    await page.locator('input[placeholder="you@example.com"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(
      page.getByRole('heading', { name: 'Active Workspaces' })
    ).toBeVisible();

    // Create a workspace.
    const workspaceName = `Prompt Workspace ${id}`;

    await page.getByRole('button', { name: 'Add Workspace' }).click();
    await page.locator('input[placeholder="e.g., My New Project Team"]').fill(workspaceName);
    await page.getByRole('button', { name: 'Create', exact: true }).click();

    await expect(page.getByText(workspaceName)).toBeVisible();

    // Open the newly created workspace.
    await page.getByRole('button', { name: 'Open', exact: true }).click();

    await expect(
      page.getByRole('heading', { name: workspaceName })
    ).toBeVisible();

    // Open the prompt creation modal.
    await page.getByRole('button', { name: /New Prompt/i }).click();

    await expect(
      page.getByRole('heading', { name: /Create New Prompt/i })
    ).toBeVisible();

    // Fill in the prompt details.
    const promptTitle = `E2E Test Prompt ${id}`;
    const promptContent = 'Write a Python function to calculate the factorial of a number.';

    await page.locator('input[placeholder="e.g., Optimized Next.js Component Fetcher"]')
      .fill(promptTitle);

    await page.locator(
      'textarea[placeholder="Provide detailed instructions for the LLM here..."]'
    ).fill(promptContent);

    // Capture the prompt creation API response.
    const responsePromise = page.waitForResponse(response =>
      response.request().method() === 'POST' &&
      response.url().includes('/prompts')
    );

    await page.getByRole('button', { name: 'Submit Prompt' }).click();

    const response = await responsePromise;
    expect(response.ok()).toBeTruthy();

    // Verify that the prompt appears in the workspace.
    await expect(page.getByText(promptTitle, { exact: true })).toBeVisible();
  });

});
