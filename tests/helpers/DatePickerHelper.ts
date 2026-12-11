import { Page } from "@playwright/test";

export class DatePickerHelper {
  static async selectDate(page: Page, date: string) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      !dateMatch ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new Error(
        `Invalid visit date "${date}". Expected a valid YYYY-MM-DD date.`,
      );
    }

    const year = dateMatch[1];
    const day = String(Number(dateMatch[3]));
    const month = new Intl.DateTimeFormat("en-US", {
      month: "short",
      timeZone: "UTC",
    }).format(parsedDate);

    await page
      .getByRole("textbox", {
        name: "Visit Date (Required)",
      })
      .click();

    await page.locator(".datepicker-days .datepicker-switch").click();

    await page.locator(".datepicker-months .datepicker-switch").click();

    await page
      .locator(".datepicker-years")
      .getByText(year, { exact: true })
      .click();

    await page
      .locator(".datepicker-months")
      .getByText(month, { exact: true })
      .click();

    await page
      .locator(".datepicker-days td.day:not(.old):not(.new)")
      .filter({
        hasText: new RegExp(`^${day}$`),
      })
      .click();

    await page.keyboard.press("Escape");
  }
}
