import { expect, Page } from "@playwright/test";
import { BasePage } from "./BasePage_";

export class HomePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private makeAppointmentBtn = () =>
    this.page.getByRole("link", {
      name: "Make Appointment",
    });

  async verifyHomePage() {
    await expect(this.page).toHaveTitle(
      "CURA Healthcare Service"
    );

    await expect(
      this.page.locator("//h1")
    ).toHaveText(
      "CURA Healthcare Service"
    );
  }

  async clickMakeAppointment() {
    await this.makeAppointmentBtn().click();
  }
}