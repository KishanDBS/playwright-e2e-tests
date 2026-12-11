import { test } from "@playwright/test";

import { HomePage } from "../page-objects/HomePage";
import { LoginPage } from "../page-objects/LoginPage";
import { loginData } from "../../data/loginData";
import { ScreenshotHelper } from "../helpers/ScreenshotHelper";

test.describe(
  "Login Validation Tests",
  () => {

    test.beforeEach(
      async ({ page }) => {

        const homePage =
          new HomePage(page);

        const loginPage =
          new LoginPage(page);

        await homePage.navigate("/");

        await homePage.verifyHomePage();

        await homePage.clickMakeAppointment();

        await loginPage.verifyLoginPage();

      }
    );

    test(
      "Valid login should navigate to Make Appointment page",
      async (
        { page },
        testInfo
      ) => {

        const loginPage =
          new LoginPage(page);

        await test.step(
          "Login with valid credentials",
          async () => {

            await loginPage.login(
              loginData.validUser.username,
              loginData.validUser.password
            );

          }
        );

        await test.step(
          "Verify Make Appointment page is displayed",
          async () => {

            await loginPage.verifySuccessfulLogin();

          }
        );

        await test.step(
          "Capture successful login screenshot",
          async () => {

            await ScreenshotHelper.attachScreenshot(
              page,
              testInfo,
              "Successful Login - Make Appointment Page"
            );

          }
        );

      }
    );

    test(
      "Invalid login should show error message",
      async (
        { page },
        testInfo
      ) => {

        const loginPage =
          new LoginPage(page);

        await test.step(
          "Attempt login using invalid credentials",
          async () => {

            await loginPage.loginWithTyping(
              loginData.invalidUser
                .username,
              loginData.invalidUser
                .password
            );

          }
        );

        await test.step(
          "Verify invalid login message",
          async () => {

            await loginPage.verifyInvalidLogin();

          }
        );

        await test.step(
          "Capture invalid login screenshot",
          async () => {

            await ScreenshotHelper.attachScreenshot(
              page,
              testInfo,
              "Invalid Login Error"
            );

          }
        );

      }
    );

  }
);
