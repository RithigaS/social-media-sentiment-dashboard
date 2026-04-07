import { test, expect } from "@playwright/test";

test("login, create post, and verify in posts list", async ({ page }) => {
  const email = `user_${Date.now()}@example.com`;
  const password = "secret123";

  await page.goto("/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill(password);
  await page.getByLabel(/^Confirm password$/i).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Sentiment Distribution")).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/login/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard/);

  await page.getByRole("link", { name: "Upload/Input" }).click();
  await expect(page).toHaveURL(/upload/);

  const sampleText = "I love this product, it is excellent and amazing";
  await page.getByPlaceholder("Type or paste social media text...").fill(sampleText);
  await page.getByRole("button", { name: "Analyze + Save Post" }).click();
  await expect(page.getByText("Post analyzed and stored.")).toBeVisible();

  await page.getByRole("link", { name: "Posts" }).click();
  await expect(page).toHaveURL(/posts/);
  await expect(page.getByText(sampleText)).toBeVisible();

  await page.getByRole("combobox").selectOption("positive");
  await expect(page.getByText(sampleText)).toBeVisible();
});
