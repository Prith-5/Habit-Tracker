import { expect, test } from "@playwright/test";

test("full garden lifecycle: signup, create, water, 7-day rain day, thirsty rescue, death, restart, and views", async ({
  page,
}) => {
  const uniqueEmail = `gardener-${Date.now()}@example.com`;

  // 1. Sign up
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password").fill("GardenTest123!");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/today/, { timeout: 20_000 });
  await expect(page.getByText("0 of 0 watered")).toBeVisible();

  // 2. Create a habit
  await page.getByLabel("Plant a new habit").fill("Morning stretch");
  await page.getByRole("button", { name: "Plant seed" }).click();

  await expect(
    page.getByRole("heading", { name: "Morning stretch" }),
  ).toBeVisible();
  await expect(page.getByText("0 of 1 watered")).toBeVisible();
  await expect(page.getByText("Stage: Seed", { exact: true })).toBeVisible();

  // 3. Water today & verify undo works
  await page.getByRole("button", { name: "Water today" }).click();
  await expect(page.getByText("1 of 1 watered")).toBeVisible();
  await expect(page.getByText("1-day streak", { exact: true })).toBeVisible();
  await expect(page.getByText("Stage: Sprout", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("0 of 1 watered")).toBeVisible();

  // Water again (Day 1)
  await page.getByRole("button", { name: "Water today" }).click();
  await expect(page.getByText("1 of 1 watered")).toBeVisible();

  // 4. Advance days 2..7 using Dev Clock and water each day to earn a rain day
  for (let day = 2; day <= 7; day++) {
    await page.getByRole("button", { name: "+1 day" }).click();
    await expect(page.getByRole("button", { name: "Water today" })).toBeVisible();
    await page.getByRole("button", { name: "Water today" }).click();
    await expect(
      page.getByText(`${day}-day streak`, { exact: true }),
    ).toBeVisible();
  }

  await expect(page.getByText("Stage: Bud", { exact: true })).toBeVisible();
  await expect(page.getByText("1 rain day", { exact: true })).toBeVisible();

  // 5. Skip 1 day (+2 days) -> Thirsty flow, rescue with rain day
  await page.getByRole("button", { name: "+2 days" }).click();
  await expect(page.getByText(/dies in 6 days/i)).toBeVisible();
  await page.getByRole("button", { name: "Save it" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: /Use a rain day/i })
    .click();

  await expect(page.getByText("8-day streak", { exact: true })).toBeVisible();
  await expect(page.getByText("0 rain days", { exact: true })).toBeVisible();

  // 6. Advance +8 days from last CheckIn -> Death & Restart flow
  await page.getByRole("button", { name: "+8 days" }).click();
  await expect(page.getByText("Dead", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Restart with fresh seed" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: /Fern/i }).click();
  await page.getByRole("button", { name: "Plant fresh seed" }).click();

  await expect(page.getByText("0-day streak", { exact: true })).toBeVisible();
  await expect(page.getByText("Growing", { exact: true })).toBeVisible();

  // 7. Reset fake clock and check Garden, Month, and Seeds views
  await page.getByRole("button", { name: "Reset clock" }).click();
  await expect(page.getByText("(real clock)")).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "Garden", exact: true }).click();
  await expect(page).toHaveURL(/\/garden/, { timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Morning stretch" }),
  ).toBeVisible();

  await nav.getByRole("link", { name: "Month", exact: true }).click();
  await expect(page).toHaveURL(/\/month/, { timeout: 15_000 });
  await expect(page.getByText("Total check-ins")).toBeVisible();
  await expect(
    page.getByRole("grid", { name: "Monthly habit calendar" }),
  ).toBeVisible();

  await nav.getByRole("link", { name: "Seeds", exact: true }).click();
  await expect(page).toHaveURL(/\/seeds/, { timeout: 15_000 });
  await expect(page.getByText("5 of 7 seeds unlocked")).toBeVisible();
  await expect(page.getByText("Monstera", { exact: true })).toBeVisible();
  await expect(page.getByText("Moonflower", { exact: true })).toBeVisible();
});
