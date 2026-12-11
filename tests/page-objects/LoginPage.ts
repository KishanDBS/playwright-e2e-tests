import { expect, Page } from "@playwright/test";
import { BasePage } from "./BasePage_";

export class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private usernameTxt = () =>
    this.page.getByLabel("Username");

  private passwordTxt = () =>
    this.page.getByLabel("Password");

  private loginBtn = () =>
    this.page.getByRole("button", {
      name: "Login",
    });

  async isLoginPageVisible() {
    return this.usernameTxt().isVisible();
  }

  async verifyLoginPage() {
    await expect(
      this.page.getByText("Please login to make")
    ).toBeVisible();
  }

  async login(
    username: string,
    password: string
  ) {
    await this.usernameTxt().fill(
      username
    );

    await this.passwordTxt().fill(
      password
    );

    await this.loginBtn().click();
  }

  async loginWithTyping(
    username: string,
    password: string
  ) {
    await this.usernameTxt()
      .pressSequentially(
        username,
        { delay: 300 }
      );

    await this.passwordTxt()
      .pressSequentially(
        password,
        { delay: 300 }
      );

    await this.loginBtn().click();
  }

  async verifySuccessfulLogin() {
    await expect(
      this.page.getByRole(
        "heading",
        {
          name:
            "Make Appointment",
        }
      )
    ).toBeVisible();
  }

  async verifyInvalidLogin() {
    await expect(
      this.page.getByText(
        "Login failed! Please ensure the username and password are valid."
      )
    ).toBeVisible();
  }
}