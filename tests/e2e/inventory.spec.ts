import { expect, test } from "@playwright/test";

import { loginData } from "../../data/loginData";
import { InventoryPage } from "../page-objects/InventoryPage";
import { SauceDemoLoginPage } from "../page-objects/SauceDemoLoginPage";

test.describe("Inventory Features", () => {
  test("Ensure all the products have non-zero prices", async ({ page }) => {
    const loginPage = new SauceDemoLoginPage(page);
    const inventoryPage = new InventoryPage(page);

    await loginPage.navigate("https://www.saucedemo.com/");
    await loginPage.login(
      loginData.sauceDemoUser.username,
      loginData.sauceDemoUser.password,
    );
    await inventoryPage.verifyInventoryPage();

    await expect(inventoryPage.productItems()).toHaveCount(6);

    const products = await inventoryPage.getProducts();

    for (const product of products) {
      console.log(
        `productName: ${product.name} and priceNumber: ${product.price}`,
      );
      expect(product.price).toBeGreaterThan(0);
    }
  });
});
