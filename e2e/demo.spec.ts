import { expect, test } from "@playwright/test";

test.describe("NairaRamp Demo E2E (Testnet)", () => {
  test("renders home page with Testnet badge, wallet selector, and anchor/asset controls without runtime errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "NairaRamp demo" })
    ).toBeVisible();
    await expect(page.getByText("Testnet only")).toBeVisible();

    // Wallet Connection region
    const walletRegion = page.getByRole("region", {
      name: "Wallet Connection",
    });
    await expect(walletRegion).toBeVisible();

    // Wallet provider selector supports both Freighter and Stellar Wallets Kit
    const providerSelect = page.getByLabel(/Wallet Provider:/i);
    await expect(providerSelect).toBeVisible();
    await expect(providerSelect).toHaveValue("freighter");

    // Switch to Stellar Wallets Kit mode and verify UI updates cleanly
    await providerSelect.selectOption("wallets-kit");
    await expect(
      page.getByRole("button", { name: /Connect with Stellar Wallets Kit/i })
    ).toBeVisible();

    // Switch back to Freighter mode
    await providerSelect.selectOption("freighter");
    await expect(
      page.getByRole("button", { name: /Connect Freighter/i })
    ).toBeVisible();

    // Anchor & Asset selector populated from @nairaramp/core registry
    const anchorSelect = page.getByLabel(/Testnet Anchor:/i);
    await expect(anchorSelect).toHaveValue("sdf-testanchor");

    const assetSelect = page.getByLabel(/Asset:/i);
    await expect(assetSelect).toHaveValue("SRT");
    await assetSelect.selectOption("USDC");
    await expect(assetSelect).toHaveValue("USDC");

    // Connected-only sections stay hidden before wallet connection
    await expect(
      page.getByRole("region", { name: "Indicative Price Quote" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Deposit Section" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Withdrawal Section" })
    ).toHaveCount(0);

    expect(pageErrors).toEqual([]);
  });

  test("maintains responsive mobile layout with >= 44px touch targets and no horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "NairaRamp demo" })
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    const buttons = page.locator("main").getByRole("button");
    const count = await buttons.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const box = await buttons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
