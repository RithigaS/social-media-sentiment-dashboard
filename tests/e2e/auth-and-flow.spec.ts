import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "secret123";

function uniqueEmail(prefix: string) {
  const random = Math.floor(Math.random() * 100000);
  return `${prefix}_${Date.now()}_${random}@example.com`;
}

async function signup(page: Page, email: string, password = PASSWORD) {
  await page.goto("/signup");
  const button = page.getByRole("button", { name: "Create account" });
  await expect(button).toBeEnabled({ timeout: 25_000 });

  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill(password);
  await page.getByLabel(/^Confirm password$/i).fill(password);

  const responsePromise = page.waitForResponse(
    (response) => response.url().includes("/api/auth/signup") && response.request().method() === "POST",
    { timeout: 25_000 }
  );

  await button.click();

  const response = await responsePromise;
  expect(response.ok(), `Signup failed: ${await response.text()}`).toBeTruthy();
  await expect(page).toHaveURL(/dashboard/, { timeout: 25_000 });
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible({ timeout: 25_000 });
}

async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  const button = page.getByRole("button", { name: "Sign in" });
  await expect(button).toBeEnabled({ timeout: 25_000 });

  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill(password);

  const responsePromise = page.waitForResponse(
    (response) => response.url().includes("/api/auth/login") && response.request().method() === "POST",
    { timeout: 25_000 }
  );

  await button.click();

  const response = await responsePromise;
  expect(response.ok(), `Login failed: ${await response.text()}`).toBeTruthy();
  await expect(page).toHaveURL(/dashboard/, { timeout: 25_000 });
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible({ timeout: 25_000 });
}

async function createPost(page: Page, text: string) {
  await page.goto("/upload");
  await expect(page).toHaveURL(/upload/, { timeout: 25_000 });

  await page.getByPlaceholder("Type or paste social media text...").fill(text);

  const responsePromise = page.waitForResponse(
    (response) => response.url().includes("/api/posts") && response.request().method() === "POST",
    { timeout: 25_000 }
  );

  await page.getByRole("button", { name: "Analyze + Save Post" }).click();

  const response = await responsePromise;
  expect(response.ok(), `Create post failed: ${await response.text()}`).toBeTruthy();
  await expect(page.getByText("Post analyzed and stored.")).toBeVisible({ timeout: 25_000 });
}

test("1. health API returns ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
  await expect(res.json()).resolves.toEqual({ ok: true });
});

test("2. analyze API returns sentiment fields", async ({ request }) => {
  const res = await request.post("/api/analyze", {
    data: { text: "I love this app. It is amazing and useful." }
  });

  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { sentiment: string; score: number; confidence: number };
  expect(["positive", "neutral", "negative"]).toContain(body.sentiment);
  expect(typeof body.score).toBe("number");
  expect(typeof body.confidence).toBe("number");
});

test("3. analyze API rejects empty text", async ({ request }) => {
  const res = await request.post("/api/analyze", {
    data: { text: "   " }
  });

  expect(res.status()).toBe(400);
  const body = (await res.json()) as { error?: string };
  expect(body.error).toContain("Text is required");
});

test("4. posts API requires authentication", async ({ request }) => {
  const res = await request.get("/api/posts");
  expect(res.status()).toBe(401);
});

test("5. unauthenticated dashboard redirects to login", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/, { timeout: 25_000 });
});

test("6. signup password mismatch shows validation message", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("button", { name: "Create account" })).toBeEnabled({ timeout: 25_000 });

  await page.getByLabel("Email").fill(uniqueEmail("mismatch"));
  await page.getByLabel(/^Password$/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password$/i).fill("different123");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText("Passwords do not match.")).toBeVisible({ timeout: 25_000 });
  await expect(page).toHaveURL(/signup/, { timeout: 25_000 });
});

test("7. signup success and logout works", async ({ page }) => {
  const email = uniqueEmail("signup");
  await signup(page, email);

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/login/, { timeout: 25_000 });
});

test("8. login with wrong password shows error", async ({ page }) => {
  const email = uniqueEmail("wrongpass");
  await signup(page, email);

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/login/, { timeout: 25_000 });

  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill("invalid-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Invalid credentials.")).toBeVisible({ timeout: 25_000 });
  await expect(page).toHaveURL(/login/, { timeout: 25_000 });
});

test("9. signup then login with valid credentials works", async ({ page }) => {
  const email = uniqueEmail("loginok");
  await signup(page, email);

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/login/, { timeout: 25_000 });

  await login(page, email);
});

test("10. create post, search/filter, and delete post", async ({ page }) => {
  const email = uniqueEmail("postflow");
  const positiveText = `Amazing service and excellent support ${Date.now()}`;
  const negativeText = `Terrible experience and awful service ${Date.now()}`;

  await signup(page, email);
  await createPost(page, positiveText);
  await createPost(page, negativeText);

  await page.goto("/posts");
  await expect(page).toHaveURL(/posts/, { timeout: 25_000 });

  await expect(page.locator("article").filter({ hasText: positiveText })).toHaveCount(1, { timeout: 25_000 });
  await expect(page.locator("article").filter({ hasText: negativeText })).toHaveCount(1, { timeout: 25_000 });

  await page.getByPlaceholder("Search posts...").fill("awful");
  await expect(page.locator("article").filter({ hasText: negativeText })).toHaveCount(1, { timeout: 25_000 });
  await expect(page.locator("article").filter({ hasText: positiveText })).toHaveCount(0, { timeout: 25_000 });

  await page.getByPlaceholder("Search posts...").fill("");
  await page.getByRole("combobox").selectOption("negative");
  await expect(page.locator("article").filter({ hasText: negativeText })).toHaveCount(1, { timeout: 25_000 });

  const negativeCard = page.locator("article").filter({ hasText: negativeText });
  page.once("dialog", (dialog) => dialog.accept());
  await negativeCard.getByRole("button", { name: "Delete" }).click();

  await expect(page.locator("article").filter({ hasText: negativeText })).toHaveCount(0, { timeout: 25_000 });
});
