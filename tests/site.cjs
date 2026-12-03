const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");

const baseURL = process.env.BASE_URL || "http://localhost:8000/";
const reducedMotion = "reduce";
const qaDir = process.env.QA_DIR;

async function loadImages(page) {
  await page.locator("main img").evaluateAll((images) => Promise.all(images.map((image) => {
    image.loading = "eager";
    return image.decode();
  })));
}

test("catalog, contracting and request form in Chromium", async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    ...(process.env.CHROME_PATH ? {} : { channel: "chromium" }),
  });
  t.after(() => browser.close());

  for (const width of [1440, 390, 360]) {
    await t.test(`${width}px layout, imagery, quote links and navigation`, async (t) => {
      const page = await browser.newPage({ baseURL, viewport: { width, height: 900 }, reducedMotion });
      t.after(() => page.close());
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const response = await page.goto("./");
      assert.equal(response.status(), 200);
      await loadImages(page);
      assert.equal(await page.locator("main img").count(), 8);
      assert.ok(await page.locator("main img").evaluateAll((images) =>
        images.every((image) => image.currentSrc.endsWith(window.innerWidth >= 1000 && image.classList.contains("hero-image") ? "hero-warehouse.jpg" : "-768.jpg"))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.locator(".catalog-grid article").count(), 6);
      assert.equal(await page.getByText("In progress / pending", { exact: true }).count(), 2);
      assert.ok(await page.getByRole("button", { name: "Send account request" }).isDisabled());
      if (qaDir && width !== 360) {
        const viewportName = width === 1440 ? "desktop" : "mobile";
        await page.screenshot({ path: path.join(qaDir, `mcds-${viewportName}-${width}.png`) });
        await page.screenshot({ path: path.join(qaDir, `mcds-${viewportName}-${width}-full.png`), fullPage: true });
      }

      const menu = page.getByRole("button", { name: "Menu" });
      const navigation = page.getByRole("navigation");
      if (width === 1440) {
        assert.ok(await menu.isHidden());
        assert.ok(await navigation.isVisible());
      } else {
        assert.ok(await navigation.isHidden());
        await menu.click();
        assert.equal(await menu.getAttribute("aria-expanded"), "true");
        await page.keyboard.press("Escape");
        assert.ok(await navigation.isHidden());
        assert.equal(await menu.evaluate((element) => element === document.activeElement), true);
        await menu.click();
        await navigation.getByRole("link", { name: "Catalog", exact: true }).click();
        assert.ok(await navigation.isHidden());
        assert.equal(new URL(page.url()).hash, "#catalog");
      }

      await page.getByRole("link", { name: "Request a quote for medical and clinical PPE" }).click();
      assert.equal(new URL(page.url()).hash, "#quote");
      assert.ok(await page.getByRole("checkbox", { name: "Medical & clinical PPE" }).isChecked());
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("link", { name: /download the one-page pdf/i }).click(),
      ]);
      assert.equal(download.suggestedFilename(), "mcds-capability-sheet.pdf");
      const pdf = await page.request.get("assets/mcds-capability-sheet.pdf");
      assert.equal(pdf.status(), 200);
      const content = (await pdf.body()).toString("latin1");
      assert.match(content, /^%PDF-/);
      assert.equal((content.match(/\/Type\s*\/Page\b/g) || []).length, 1);
      assert.deepEqual(errors, []);
    });
  }

  await t.test("discovery URLs and the capability sheet use the canonical site URL", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    await page.goto("./");
    const canonical = new URL(await page.locator('link[rel="canonical"]').getAttribute("href"));
    assert.equal(canonical.protocol, "https:");
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), canonical.href);
    assert.equal(await page.locator('meta[property="og:image"]').getAttribute("content"), new URL("assets/img/hero-warehouse.jpg", canonical).href);
    const [robots, sitemap, pdf] = await Promise.all([
      page.request.get("robots.txt"),
      page.request.get("sitemap.xml"),
      page.request.get("assets/mcds-capability-sheet.pdf"),
    ]);
    assert.ok((await robots.text()).split(/\r?\n/).includes(`Sitemap: ${new URL("sitemap.xml", canonical).href}`));
    assert.ok((await sitemap.text()).includes(`<loc>${canonical.href}</loc>`));
    assert.ok((await pdf.body()).toString("latin1").includes(`/URI (${new URL("#quote", canonical).href})`));
  });

  await t.test("phone links strip extensions from the dial number but still display them", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    let contactPhone;
    await page.route("**/config.js", (route) => route.fulfill({
      contentType: "application/javascript",
      body: `window.MCDS_CONFIG = ${JSON.stringify({ contactEmail: "", contactPhone, streetAddress: "", formEndpoint: "" })};`,
    }));
    for (const extension of ["", " x123", " ext. 123", ";ext=123"]) {
      contactPhone = `+1 (954) 555-0100${extension}`;
      await page.goto("./");
      const link = page.getByRole("link", { name: contactPhone, exact: true });
      assert.equal(await link.getAttribute("href"), "tel:+19545550100");
    }
  });

  await t.test("endpoint validates fields, keeps failed requests and clears successful requests", async (t) => {
    const page = await browser.newPage({ baseURL, reducedMotion });
    t.after(() => page.close());
    await page.route("**/config.js", (route) => route.fulfill({
      contentType: "application/javascript",
      body: 'window.MCDS_CONFIG = {contactEmail: "",contactPhone: "",streetAddress: "",formEndpoint: "./test-intake"};',
    }));
    const requests = [];
    await page.route("**/test-intake", (route) => {
      assert.equal(route.request().method(), "POST");
      requests.push(route.request().postDataJSON());
      return route.fulfill({ status: requests.length === 1 ? 503 : 200 });
    });
    await page.goto("./#quote");
    const form = page.locator("#account-form");
    const submit = form.getByRole("button", { name: "Send account request" });
    const company = form.getByLabel("Company / organization");
    await submit.click();
    assert.equal(await company.evaluate((field) => field.validity.valueMissing), true);
    await company.fill("  ");
    await form.getByLabel("Contact name").fill("Test Buyer");
    await form.getByLabel("Work email").fill("buyer@example.test");
    await form.getByLabel("Organization type").selectOption("Private commercial business");
    await submit.click();
    assert.equal(await company.evaluate((field) => field.validity.customError), true);
    assert.equal(requests.length, 0);
    await company.fill("  Test buyer organization  ");
    await form.getByRole("checkbox", { name: "Food-service disposables" }).check();
    await form.getByLabel("Notes").fill("Include case pack details.");
    await submit.click();
    await form.getByText(/we couldn’t send your request/i).waitFor();
    assert.equal(await company.inputValue(), "  Test buyer organization  ");
    await submit.click();
    await form.getByText("Your request was sent.").waitFor();
    assert.equal(await company.inputValue(), "");
    assert.deepEqual(requests, Array(2).fill({
      company: "Test buyer organization",
      contact: "Test Buyer",
      email: "buyer@example.test",
      phone: "",
      orgType: "Private commercial business",
      categories: ["Food-service disposables"],
      monthlyVolume: "",
      notes: "Include case pack details.",
    }));
  });
});
