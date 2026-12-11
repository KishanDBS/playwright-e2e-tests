import { test, expect } from "@playwright/test";

import { HomePage } from "../page-objects/HomePage";
import { LoginPage } from "../page-objects/LoginPage";
import { loginData } from "../../data/loginData";
import { ScreenshotHelper } from "../helpers/ScreenshotHelper";

test.describe(
  "Dropdown Validation Tests",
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
      "Facility dropdown has 3 expected options",
      async (
        { page },
        testInfo
      ) => {

        const loginPage =
          new LoginPage(page);

        await loginPage.login(
          loginData.validUser
            .username,
          loginData.validUser
            .password
        );

        const expectedValues = [
          "Tokyo CURA Healthcare Center",
          "Hongkong CURA Healthcare Center",
          "Seoul CURA Healthcare Center",
        ];

        const facilityDropdown =
          page.locator(
            "#combo_facility"
          );

        const facilityOptions =
          facilityDropdown.locator(
            "option"
          );

        const actualValues =
          (
            await facilityOptions
              .allTextContents()
          )
            .map(
              option =>
                option.trim()
            )
            .filter(
              option =>
                option !== ""
            );

        const actualOptionCount =
          await facilityOptions.count();

        console.log(
          "\n========== FACILITY DROPDOWN VALIDATION =========="
        );
        console.log(
          `Expected option count: ${expectedValues.length}`
        );
        console.log(
          `Actual option count: ${actualOptionCount}`
        );
        console.log(
          "Expected values:",
          expectedValues
        );
        console.log(
          "Actual values:",
          actualValues
        );

        expectedValues.forEach(
          (expected, index) => {
            const actual = actualValues[index];
            console.log(
              `[${index + 1}] ${actual === expected ? "PASS" : "FAIL"} - Expected: "${expected}", Actual: "${actual ?? "NOT FOUND"}"`
            );
          }
        );

        console.log(
          "==================================================="
        );

        await expect(
          facilityOptions
        ).toHaveCount(3);

        expect(
          actualValues
        ).toEqual(
          expectedValues
        );

        await ScreenshotHelper.attachScreenshot(
          page,
          testInfo,
          "Facility Dropdown Validation"
        );

      }
    );

  }
);
