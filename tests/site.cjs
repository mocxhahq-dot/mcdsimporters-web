const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");

const baseURL = process.env.BASE_URL || "http://localhost:8000/";
const reducedMotion = "reduce";
const qaDir = process.env.QA_DIR;
const configRequest = (url) => url.pathname.endsWith("/config.js");
const overviewCopy = "MCDS Importers, Inc. is a wholesale importer and commercial supply distributor specializing in janitorial supplies, food-service disposables, and institutional essentials. We serve schools, commercial accounts, public agencies, and prime contractors across South Florida.";
const fulfillmentCopy = "From our South Florida administrative office, we coordinate all wholesale and commercial orders for direct delivery to client facilities—factory-direct, port-direct, or through third-party logistics (3PL) providers—with no retail storefront or on-site warehousing.";
const imageryLabels = /\b(?:ai|artificial intelligence)\b/i;

async function loadImages(page) {
  await page.locator("main img").evaluateAll((images) => Promise.all(images.map((image) => {
    image.loading = "eager";
    return image.decode();
  })));
}

async function assertVendorDocumentation(page) {
  const headline = await page.evaluate(() => window.MCDS_CONFIG.vendorDocumentation);
  assert.equal(headline, "Registered Federal & Florida Vendor — documentation provided upon solicitation or vendor onboarding request.");
  assert.ok(await page.getByRole("heading", { name: headline, exact: true }).isVisible());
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
        images.every((image) => image.currentSrc.endsWith(image.classList.contains("hero-image")
          ? (window.innerWidth >= 1000 ? "/logistics.jpg" : "/logistics-768.jpg")
          : "-768.jpg"))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.locator(".catalog-grid article").count(), 7);
      assert.equal(await page.locator("#contracting").getByRole("table").count(), 0);
      await assertVendorDocumentation(page);
      assert.ok(await page.getByRole("button", { name: "Send request" }).isEnabled());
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

      assert.ok(await page.getByRole("heading", { name: "Medical Supplies", exact: true }).isVisible());
      await page.getByRole("link", { name: "Request a quote for medical supplies", exact: true }).click();
      assert.equal(new URL(page.url()).hash, "#quote");
      assert.ok(await page.getByRole("checkbox", { name: "Medical Supplies", exact: true }).isChecked());
      const optical = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Reading Glasses / Optical" }) });
      assert.match(await optical.innerText(), /\+1\.00 to \+3\.50 diopters.*Case-pack quantities quoted on request/i);
      await optical.getByText("+1.00 to +3.50 diopters. Wholesale case-pack quantities quoted on request.", { exact: true }).waitFor({ state: "visible" });
      await optical.getByRole("link", { name: "Request a quote for reading glasses" }).click();
      assert.equal(new URL(page.url()).hash, "#quote");
      assert.ok(await page.getByRole("checkbox", { name: "Reading Glasses / Optical" }).isChecked());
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

  for (const width of [1440, 390]) {
    await t.test(`${width}px commercial and government capability pages and line-card download`, async (t) => {
      const page = await browser.newPage({ baseURL, viewport: { width, height: 900 }, reducedMotion });
      t.after(() => page.close());
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("./");
      const navigation = page.getByRole("navigation");
      const menu = page.getByRole("button", { name: "Menu" });
      if (width === 390) await menu.click();
      await navigation.getByRole("link", { name: "Commercial" }).click();
      assert.match(new URL(page.url()).pathname, /\/b2b\.html$/);
      assert.ok(await page.getByRole("heading", { name: "Commercial Capability Statement" }).isVisible());
      assert.equal(await page.locator('nav [aria-current="page"]').textContent(), "Commercial");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      if (qaDir) await page.screenshot({ path: path.join(qaDir, `b2b-${width}.png`), fullPage: true });
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("link", { name: /download the line card/i }).click(),
      ]);
      assert.equal(download.suggestedFilename(), "mcds-line-card.pdf");
      const lineCard = await page.request.get("assets/mcds-line-card.pdf");
      assert.equal(lineCard.status(), 200);
      const content = (await lineCard.body()).toString("latin1");
      assert.match(content, /^%PDF-/);
      assert.equal((content.match(/\/Type\s*\/Page\b/g) || []).length, 1);

      if (width === 390) await menu.click();
      await navigation.getByRole("link", { name: "Government" }).click();
      assert.match(new URL(page.url()).pathname, /\/b2g\.html$/);
      assert.ok(await page.getByRole("heading", { name: "Government Capability Statement" }).isVisible());
      assert.equal(await page.locator('nav [aria-current="page"]').textContent(), "Government");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await assertVendorDocumentation(page);
      if (qaDir) await page.screenshot({ path: path.join(qaDir, `b2g-${width}.png`), fullPage: true });
      await page.getByRole("link", { name: "Browse supplies by category" }).click();
      assert.equal(new URL(page.url()).hash, "#catalog");
      assert.ok(await page.locator(".catalog-grid").isVisible());
      await page.goBack();
      await page.locator("main").getByRole("link", { name: "Request a quote" }).click();
      assert.equal(new URL(page.url()).hash, "#quote");
      assert.ok(await page.getByRole("button", { name: "Send request" }).isVisible());
      assert.deepEqual(errors, []);
    });
  }

  await t.test("public pages and download sources omit internal status and task text", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    const cityLocators = {
      "./": ['<p class="eyebrow">Wholesale supply <span aria-hidden="true">/</span> Cooper City, FL</p>', '<p>Administrative office: Cooper City, FL</p>'],
      "b2b.html": ["<h2>Cooper City, FL</h2>"],
      "b2g.html": ["<h2>Cooper City, FL</h2>"],
      "assets/capability-sheet.html": ['<p class="meta">Est. 2006 · Direct importer · Cooper City, FL</p>', "<strong>Cooper City, FL · Serving Broward County</strong>"],
      "assets/line-card.html": ["<p>Direct importer · Est. 2006 · Cooper City, FL</p>"],
    };
    for (const file of [...Object.keys(cityLocators), "config.js", "site.js", "styles.css"]) {
      const response = await page.request.get(file);
      assert.equal(response.status(), 200, file);
      const html = await response.text();
      assert.doesNotMatch(html, /\b(?:pending|readiness|todo|fixme|naics|nigp|miami|tbd|not listed|coming soon|backend|ops|draft|sbe|cbe|edoc|cage|uei|cfr|taa|far|sam|country[ -]of[ -]origin|trade agreements|buy american|bid codes?)\b|\bplaceholder\s*=|<!--/i, file);
      assert.doesNotMatch(html, imageryLabels, file);
      let withoutLocators = html;
      if (Object.hasOwn(cityLocators, file)) {
        assert.ok(html.includes(overviewCopy + "</p>"), file);
        assert.ok(html.includes(fulfillmentCopy + "</p>"), file);
        for (const locator of cityLocators[file]) {
          assert.ok(html.includes(locator), file);
          withoutLocators = withoutLocators.replace(locator, "");
        }
      }
      assert.doesNotMatch(withoutLocators, /\bCooper City\b/i, file);
      if (file.startsWith("assets/")) {
        assert.match(html, />Medical Supplies</, file);
        assert.match(html, /Reading Glasses \/ Optical/, file);
        assert.match(html, /\+1\.00 to \+3\.50 diopters/, file);
        assert.match(html, /Wholesale case-pack quantities quoted on request/, file);
        assert.ok(html.includes("+1.00 to +3.50 diopters. Wholesale case-pack quantities quoted on request."), file);
      }
      if (["./", "b2g.html", "assets/capability-sheet.html", "assets/line-card.html"].includes(file)) {
        assert.ok(html.includes("Share the products, quantities, pack sizes, delivery location, and target date. For institutional or contract quotes, include any solicitation details or delivery specifications."), file);
      }
    }
    await page.goto("assets/capability-sheet.html");
    await assertVendorDocumentation(page);
  });

  await t.test("public pages use versioned shared assets and the same favicon", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    const siteAssets = ["styles.css", "config.js", "site.js"];
    const versions = new Map();
    for (const [file, expected] of [
      ["./", siteAssets],
      ["b2b.html", siteAssets],
      ["b2g.html", siteAssets],
      ["assets/capability-sheet.html", ["config.js"]],
      ["assets/line-card.html", []],
    ]) {
      await page.goto(file);
      const favicon = await page.locator('link[rel="icon"]').evaluate((icon) => icon.href);
      assert.equal(favicon, new URL("assets/favicon.svg", baseURL).href);
      const urls = await page.locator('script[src], link[rel="stylesheet"]').evaluateAll((assets) =>
        assets.map((asset) => asset.src || asset.href));
      assert.equal(urls.length, expected.length, file);
      for (const [index, asset] of expected.entries()) {
        const url = new URL(urls[index]);
        const assetUrl = new URL(asset, baseURL);
        assert.equal(url.origin + url.pathname, assetUrl.href);
        const version = url.searchParams.get("v");
        assert.match(version ?? "", /^\d+$/, asset);
        if (versions.has(asset)) assert.equal(version, versions.get(asset), asset);
        versions.set(asset, version);
      }
    }
    assert.equal((await page.request.get("assets/favicon.svg")).status(), 200);
  });

  await t.test("discovery URLs and the capability sheet use the canonical site URL", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    await page.goto("./");
    const canonical = new URL(await page.locator('link[rel="canonical"]').getAttribute("href"));
    assert.equal(canonical.protocol, "https:");
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), canonical.href);
    assert.equal(await page.locator('meta[property="og:image"]').getAttribute("content"), new URL("assets/img/logistics.jpg", canonical).href);
    assert.equal(await page.locator('meta[property="og:image:alt"]').getAttribute("content"), "Illustration of a worker moving palletized supplies into a delivery truck");
    const [robots, sitemap, capabilitySheet, lineCard] = await Promise.all([
      page.request.get("robots.txt"),
      page.request.get("sitemap.xml"),
      page.request.get("assets/mcds-capability-sheet.pdf"),
      page.request.get("assets/mcds-line-card.pdf"),
    ]);
    assert.ok((await robots.text()).split(/\r?\n/).includes(`Sitemap: ${new URL("sitemap.xml", canonical).href}`));
    const sitemapText = await sitemap.text();
    assert.ok(sitemapText.includes(`<loc>${canonical.href}</loc>`));
    for (const destination of ["b2b.html", "b2g.html"]) {
      const pageUrl = new URL(destination, canonical).href;
      assert.ok(sitemapText.includes(`<loc>${pageUrl}</loc>`));
      await page.goto(destination);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), pageUrl);
    }
    for (const [pdf, locators] of [
      [capabilitySheet, ["Est. 2006 · Direct importer · Cooper City, FL", "Cooper City, FL · Serving Broward County"]],
      [lineCard, ["Direct importer · Est. 2006 · Cooper City, FL"]],
    ]) {
      const body = await pdf.body();
      assert.ok(body.toString("latin1").includes(`/URI (${new URL("#quote", canonical).href})`), pdf.url());
      const text = execFileSync("pdftotext", ["-raw", "-", "-"], { input: body, encoding: "utf8" }).replace(/\s+/g, " ");
      assert.doesNotMatch(text, imageryLabels, pdf.url());
      assert.ok(text.includes(overviewCopy), pdf.url());
      assert.ok(text.includes(fulfillmentCopy), pdf.url());
      let withoutLocators = text;
      for (const locator of locators) {
        assert.ok(text.includes(locator), pdf.url());
        withoutLocators = withoutLocators.replace(locator, "");
      }
      assert.doesNotMatch(withoutLocators, /\bCooper City\b/i, pdf.url());
    }
  });

  await t.test("footer only shows configured contact details", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    const contact = { contactEmail: "", contactPhone: "", streetAddress: "", formEndpoint: "" };
    await page.route(configRequest, (route) => route.fulfill({
      contentType: "application/javascript",
      body: `window.MCDS_CONFIG = ${JSON.stringify(contact)};`,
    }));
    await page.goto("./");
    for (const id of ["contact-email", "contact-phone", "contact-address"]) {
      assert.ok(await page.locator(`#${id}`).isHidden(), id);
    }
    assert.equal(await page.locator("#form-status").innerText(), "");

    Object.assign(contact, { contactEmail: "sales@example.test", contactPhone: "+1 (954) 555-0100", streetAddress: "123 Example St" });
    await page.reload();
    const footer = page.locator("footer");
    assert.ok(await footer.getByRole("link", { name: contact.contactEmail }).isVisible());
    assert.ok(await footer.getByRole("link", { name: contact.contactPhone }).isVisible());
    assert.ok(await footer.getByText(contact.streetAddress).isVisible());
  });

  await t.test("phone links strip extensions from the dial number but still display them", async (t) => {
    const page = await browser.newPage({ baseURL });
    t.after(() => page.close());
    let contactPhone;
    await page.route(configRequest, (route) => route.fulfill({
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
    await page.route(configRequest, (route) => route.fulfill({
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
    const submit = form.getByRole("button", { name: "Send request" });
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

  await t.test("FormSubmit sends prime contractor quotes to the wholesale inbox and offers email if delivery is refused", async (t) => {
    const page = await browser.newPage({ baseURL, reducedMotion });
    t.after(() => page.close());
    await page.route("**/*", (route) => new URL(route.request().url()).origin === new URL(baseURL).origin
      ? route.continue()
      : route.abort());
    const requests = [];
    await page.route("https://formsubmit.co/ajax/mocxhahq@gmail.com", (route) => {
      assert.equal(route.request().method(), "POST");
      requests.push(route.request().postDataJSON());
      return route.fulfill({
        status: 200,
        json: requests.length === 1 ? { success: "false", message: "This form needs Activation." } : { success: "true" },
      });
    });
    await page.goto("./#quote");
    const form = page.locator("#account-form");
    const submit = form.getByRole("button", { name: "Send request" });
    const company = form.getByLabel("Company / organization");
    await company.fill("Test buyer organization");
    await form.getByLabel("Contact name").fill("Test Buyer");
    await form.getByLabel("Work email").fill("buyer@example.test");
    const organization = form.getByLabel("Organization type");
    assert.equal(await organization.getByRole("option", { name: "Government or public agency" }).count(), 1);
    await organization.selectOption("Prime contractor");
    await form.getByRole("checkbox", { name: "Janitorial & sanitation" }).check();
    await form.getByRole("checkbox", { name: "Food-service disposables" }).check();
    await form.getByRole("checkbox", { name: "Medical Supplies", exact: true }).check();
    await form.getByRole("checkbox", { name: "Reading Glasses / Optical" }).check();
    await form.getByLabel("Notes").fill("Agency: Broward County Public Schools; solicitation: TEST-123.");
    await form.locator('[name="_honey"]').evaluate((field) => { field.value = "spam"; });
    await submit.click();
    assert.deepEqual(requests, []);
    await form.locator('[name="_honey"]').evaluate((field) => { field.value = ""; });
    await submit.click();
    await form.getByText(/we couldn’t send your request online/i).waitFor();
    assert.equal(await company.inputValue(), "Test buyer organization");
    const draft = new URL(await form.getByRole("link", { name: "Open email app" }).getAttribute("href"));
    assert.equal(draft.href.split("?")[0], "mailto:mocxhahq@gmail.com");
    assert.match(draft.searchParams.get("body"), /Categories of interest: Janitorial & sanitation, Food-service disposables, Medical Supplies, Reading Glasses \/ Optical/);
    assert.match(draft.searchParams.get("body"), /Notes: Agency: Broward County Public Schools; solicitation: TEST-123\./);
    await submit.click();
    await form.getByText("Your request was sent.").waitFor();
    assert.equal(await company.inputValue(), "");
    assert.ok(await form.getByRole("link", { name: "Open email app" }).isHidden());
    assert.deepEqual(requests, Array(2).fill({
      company: "Test buyer organization",
      contact: "Test Buyer",
      email: "buyer@example.test",
      phone: "",
      orgType: "Prime contractor",
      categories: "Janitorial & sanitation, Food-service disposables, Medical Supplies, Reading Glasses / Optical",
      monthlyVolume: "",
      notes: "Agency: Broward County Public Schools; solicitation: TEST-123.",
      _subject: "MCDS Importers quote or wholesale account request",
      _template: "table",
      _honey: "",
      _replyto: "buyer@example.test",
    }));
  });
});
