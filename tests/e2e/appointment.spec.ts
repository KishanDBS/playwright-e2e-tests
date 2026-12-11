import { expect, test } from "@playwright/test";

import { readAppointmentData } from "../../data/appointmentData";
import { loginData } from "../../data/loginData";
import { AppointmentPage } from "../page-objects/AppointmentPage";
import { HomePage } from "../page-objects/HomePage";
import { LoginPage } from "../page-objects/LoginPage";
import { ScreenshotHelper } from "../helpers/ScreenshotHelper";

test("Book appointments using CSV data", async ({ page }, testInfo) => {
  const homePage = new HomePage(page);
  const loginPage = new LoginPage(page);
  const appointmentPage = new AppointmentPage(page);

  for (const data of await readAppointmentData()) {
    await test.step(`Book appointment ${data.testId}`, async () => {
      await homePage.navigate("/");
      await homePage.clickMakeAppointment();

      if (await loginPage.isLoginPageVisible()) {
        await loginPage.login(
          loginData.validUser.username,
          loginData.validUser.password,
        );
      }

      await appointmentPage.verifyAppointmentPage();

      await appointmentPage.fillAppointmentForm(data);
      await appointmentPage.selectReadmission();
      await appointmentPage.enterComment(
        `Appointment created for ${data.testId}.`,
      );

      await ScreenshotHelper.attachScreenshot(
        page,
        testInfo,
        `${data.testId} - Appointment Form`,
      );

      await appointmentPage.submitAppointment();
      await appointmentPage.verifyAppointmentConfirmation(data);

      await ScreenshotHelper.attachScreenshot(
        page,
        testInfo,
        `${data.testId} - Appointment Confirmation`,
      );
    });
  }
});

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === "failed") {
    await ScreenshotHelper.attachScreenshot(
      page,
      testInfo,
      `FAILED - ${testInfo.title}`,
    );
  }
});
