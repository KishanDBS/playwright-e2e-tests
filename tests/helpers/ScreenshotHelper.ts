import { Page, TestInfo } from "@playwright/test";

export class ScreenshotHelper {
  static async attachScreenshot(
    page: Page,
    testInfo: TestInfo,
    screenshotName: string
  ) {
    await testInfo.attach(
      screenshotName,
      {
        body: await page.screenshot({
          fullPage: true,
        }),
        contentType: "image/png",
      }
    );
  }
}