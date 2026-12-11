import { test, expect } from "@playwright/test";

test("Should load home page with correct title", async ({ page }) => {
  // Go to the home page
  await page.goto("/");

  // Assert if the title is correct
  await expect(page).toHaveTitle("CURA Healthcare Service");

  // Assert header text
  // await expect(page.getByRole('heading', { level: 1 })).toHaveText('CURA Healthcare Service');
  // await expect(page.locator('h1')).toHaveText('CURA Healthcare Service');

  await expect(page.locator("//h1")).toHaveText("CURA Healthcare Service");
});

test("Should do something", { tag: "@smoke" }, async ({ page }, testinfo) => {
  await page.locator("//h1").click();
});

test(
  "basic test",
  {
    annotation: {
      type: "issue",
      description: "https://github.com/microsoft/playwright/issues/23180",
    },
  },
  async ({ page }) => {
    await page.goto("https://playwright.dev/");
    // ...
  },
);

test("basic test2", async ({ page }) => {
  await page.goto("/");

  let makeAppointBtn = page.getByRole("link", { name: "Make Appointment" });
  await makeAppointBtn.click();

  console.log(
    `makeAppointBtn:${typeof makeAppointBtn}, value:${JSON.stringify(makeAppointBtn)}`,
  );
})