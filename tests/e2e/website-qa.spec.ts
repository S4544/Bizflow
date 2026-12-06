import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const SCREENSHOT_DIR =
  "C:\\Users\\Swapnil\\.gemini\\antigravity\\brain\\5af592c7-3c2c-48ad-842b-2d3be9d996f6\\qa_screenshots";

const PUBLIC_ROUTES = [
  "/",
  "/features",
  "/solutions",
  "/solutions/repair-centers",
  "/solutions/home-services",
  "/solutions/salons",
  "/solutions/coaching",
  "/solutions/retail",
  "/solutions/agencies",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/security",
  "/support",
  "/help",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/cookies",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/invite",
];

const PROTECTED_ROUTES = [
  "/dashboard",
  "/command-centre",
  "/billing",
  "/partners",
  "/work-orders",
  "/customers",
  "/invoices",
  "/inventory",
  "/staff",
  "/reports",
  "/settings",
  "/verticals/repair",
  "/verticals/home-services",
  "/verticals/salon",
  "/verticals/coaching",
  "/verticals/retail",
  "/verticals/agency",
];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
] as const;

function attachRuntimeMonitors(page: Page, baseUrl: string) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const badResponses: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  page.on("response", (res) => {
    const url = res.url();
    if (url.startsWith(baseUrl) && res.status() >= 400) {
      badResponses.push(`${res.status()} ${url}`);
    }
  });

  return { consoleErrors, pageErrors, badResponses };
}

test.describe("BizFlow Part 23 — Comprehensive Real-Browser QA", () => {
  for (const vp of VIEWPORTS) {
    test(`1 (${vp.name} ${vp.width}x${vp.height}). All 25 public routes render cleanly without errors, broken images, or horizontal overflow`, async ({
      page,
      baseURL,
    }) => {
      const base = baseURL ?? "http://127.0.0.1:3100";
      const monitors = attachRuntimeMonitors(page, base);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of PUBLIC_ROUTES) {
        let res = null;
        try {
          res = await page.goto(route, { waitUntil: "domcontentloaded" });
        } catch {
          res = await page.goto(route, { waitUntil: "domcontentloaded" });
        }
        expect(res, `Missing response for ${route} (${vp.name})`).not.toBeNull();
        expect(res!.status(), `Unexpected status for ${route} (${vp.name})`).toBe(200);

        const h1 = page.locator("h1").first();
        await expect(h1, `Missing visible h1 on ${route} (${vp.name})`).toBeVisible();

        const metrics = await page.evaluate(() => {
          const docEl = document.documentElement;
          const brokenImgs = Array.from(document.images)
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.src);
          return {
            bodyLength: document.body.innerText.trim().length,
            scrollWidth: docEl.scrollWidth,
            clientWidth: docEl.clientWidth,
            brokenImgs,
          };
        });

        expect(metrics.bodyLength, `Empty body on ${route} (${vp.name})`).toBeGreaterThan(80);
        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route} (${vp.name}): scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth}`,
        ).toBeLessThanOrEqual(metrics.clientWidth + 1);
        expect(metrics.brokenImgs, `Broken images on ${route} (${vp.name})`).toEqual([]);
      }

      expect(monitors.consoleErrors, `Console errors (${vp.name})`).toEqual([]);
      expect(monitors.pageErrors, `Uncaught page errors (${vp.name})`).toEqual([]);
      expect(monitors.badResponses, `Failed HTTP responses (${vp.name})`).toEqual([]);
    });
  }

  test("2. SEO endpoints (/robots.txt and /sitemap.xml) are valid and disallow private routes", async ({
    request,
  }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Sitemap:");
    expect(robotsText).toContain("/dashboard");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("/pricing");
    expect(sitemapText).toContain("/security");
    expect(sitemapText).toContain("/faq");
    expect(sitemapText).toContain("/support");
    expect(sitemapText).toContain("/refund-policy");
    expect(sitemapText).toContain("/cookies");
    expect(sitemapText).not.toContain("/dashboard");
  });

  test("3. Homepage interactive controls work properly (announcement bar, hero switcher, live demo preview, 6-vertical OS switcher, 6-device gallery, FAQ)", async ({
    page,
    baseURL,
  }) => {
    const monitors = attachRuntimeMonitors(page, baseURL ?? "http://127.0.0.1:3100");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");

    // Dismiss top announcement banner
    const dismissBtn = page.getByRole("button", { name: "Dismiss announcement" });
    await expect(dismissBtn).toBeVisible();
    await dismissBtn.click();
    await expect(dismissBtn).toBeHidden();

    // Hero interactive switcher pills
    await page.getByRole("button", { name: "GST Billing" }).click();
    await page.getByRole("button", { name: "AI WhatsApp", exact: true }).click();

    // Template preview switcher
    await page.getByRole("tab", { name: /RO Water Purifier/i }).click();
    await expect(page.getByText(/AquaPure Field Service Desk/i)).toBeVisible();

    // Zoho-One 6-Vertical OS Switcher
    const salonTab = page.getByRole("tab", { name: /Salons & Beauty Studios/i });
    await salonTab.click();
    await expect(salonTab).toHaveAttribute("aria-selected", "true");

    // 6-Device Gallery switcher
    await page.getByRole("button", { name: /Desktop & Counter POS/i }).click();
    await expect(page.getByText(/BizFlow Desktop · Counter POS/i)).toBeVisible();

    // FAQ accordion interaction (item 0 starts open; click item 1 to open it)
    const faqBtn2 = page
      .locator("#faq button")
      .filter({ hasText: /prevent payment tampering/i })
      .first();
    await faqBtn2.click();
    await expect(page.getByText(/mandatory audit reason/i)).toBeVisible();

    expect(monitors.consoleErrors).toEqual([]);
    expect(monitors.pageErrors).toEqual([]);
    expect(monitors.badResponses).toEqual([]);
  });

  test("4. Contact (/contact) and Support (/support) forms validate empty input and submit server-side tickets", async ({
    page,
    baseURL,
  }) => {
    const monitors = attachRuntimeMonitors(page, baseURL ?? "http://127.0.0.1:3100");
    await page.setViewportSize({ width: 1280, height: 900 });

    // /contact validation + submission
    await page.goto("/contact", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.getByRole("button", { name: /Submit Support Inquiry/i }).click();
    await expect(page.locator('form [role="alert"]').first()).toBeVisible({ timeout: 15_000 });

    await page.fill("#contact-name", "Swapnil Kulkarni");
    await page.fill("#contact-business", "BizFlow QA Verification");
    await page.fill("#contact-phone", "9822011223");
    await page.fill("#contact-email", "qa-test@bizflow.app");
    await page.fill(
      "#contact-message",
      "Testing server-side support inquiry validation and ticket reference generation.",
    );
    await page.getByRole("button", { name: /Submit Support Inquiry/i }).click();
    await expect(page.getByText(/Support inquiry reference/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/SUP-/)).toBeVisible();

    // /support validation + submission
    await page.goto("/support", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.fill("#sup-name", "Rohan Patil");
    await page.fill("#sup-biz", "Patil Care");
    await page.fill("#sup-email", "rohan-qa@bizflow.app");
    await page.fill("#sup-phone", "9822044556");
    await page.fill("#sup-msg", "Verifying support desk ticket submission flow cleanly.");
    await page.getByRole("button", { name: /Submit Support Ticket/i }).click();
    await expect(page.getByText(/Support reference/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/SUP-/)).toBeVisible();

    expect(monitors.consoleErrors).toEqual([]);
    expect(monitors.pageErrors).toEqual([]);
  });

  test("5. Auth UI password toggles work and protected routes redirect unauthenticated users to /login", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // /login password visibility toggle
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    const loginPw = page.locator("#login-password");
    await expect(loginPw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(loginPw).toHaveAttribute("type", "text");

    // /register password visibility toggle
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    const regPw = page.locator("#reg-password");
    await expect(regPw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(regPw).toHaveAttribute("type", "text");

    // Protected route redirects
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page, `Expected redirect to /login for ${route}`).toHaveURL(/\/login/);
    }
  });

  test("6. Capture visual QA screenshots for desktop and mobile review", async ({ page }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-desktop.png") });

    await page.goto("/pricing", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pricing-desktop.png"), fullPage: true });

    await page.goto("/contact", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "contact-desktop.png") });

    await page.goto("/security", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "security-desktop.png") });

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "login-desktop.png") });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-mobile.png") });

    await page.goto("/pricing", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pricing-mobile.png"), fullPage: true });

    await page.goto("/solutions", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "solutions-mobile.png") });
  });
});
