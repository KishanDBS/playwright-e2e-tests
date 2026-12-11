import { expect, Page } from "@playwright/test";

import type { AppointmentData } from "../../data/appointmentData";
import { DatePickerHelper } from "../helpers/DatePickerHelper";
import { BasePage } from "./BasePage_";

export class AppointmentPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async verifyAppointmentPage() {
    await expect(
      this.page.getByRole("heading", {
        name: "Make Appointment",
      }),
    ).toBeVisible();
  }

  async fillAppointmentForm(data: AppointmentData) {
    await this.page.locator("#combo_facility").selectOption({
      label: data.facility,
    });

    await this.page
      .getByRole("radio", {
        name: data.program,
        exact: true,
      })
      .check();

    await DatePickerHelper.selectDate(this.page, data.visitDate);

    await expect(this.page.locator("#txt_visit_date")).not.toHaveValue("");
  }

  async selectReadmission() {
    await this.page
      .getByRole("checkbox", {
        name: "Apply for hospital readmission",
      })
      .check();
  }

  async enterComment(comment: string) {
    await this.page
      .getByRole("textbox", {
        name: "Comment",
      })
      .fill(comment);
  }

  async submitAppointment() {
    await this.page
      .getByRole("button", {
        name: "Book Appointment",
      })
      .click();
  }

  async verifyAppointmentConfirmation(data: AppointmentData) {
    await expect(
      this.page.getByRole("heading", {
        name: "Appointment Confirmation",
      }),
    ).toBeVisible();

    await expect(this.page.locator("#facility")).toContainText(data.facility);
    await expect(this.page.locator("#program")).toContainText(data.program);
  }
}
