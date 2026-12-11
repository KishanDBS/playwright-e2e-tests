import { expect, Page } from "@playwright/test";

import { BasePage } from "./BasePage_";

export class InventoryPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  productItems() {
    return this.page.locator('[data-test="inventory-item"]');
  }

  async verifyInventoryPage() {
    await expect(this.page).toHaveURL(
      "https://www.saucedemo.com/inventory.html",
    );
  }

  async getProducts() {
    const items = await this.productItems().all();
    const products: { name: string; price: number }[] = [];

    for (const item of items) {
      const name = await item.locator('[data-test="inventory-item-name"]').innerText();
      const priceText = await item
        .locator('[data-test="inventory-item-price"]')
        .innerText();

      products.push({
        name,
        price: Number(priceText.replace("$", "")),
      });
    }

    return products;
  }
}
