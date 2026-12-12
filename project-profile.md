# MCDS Importers website — project profile

- **Repository:** `mocxhahq-dot/mcdsimporters-web`
- **Production:** [mcdsimporters-web.vercel.app](https://mcdsimporters-web.vercel.app/), static HTML, CSS, and JavaScript; no build step or database.
- **Audience:** Broward County commercial wholesale buyers, schools, government buyers, and prime contractors. MCDS Importers, Inc. is based in Cooper City, Florida.
- **Fulfillment:** Our Cooper City office has no retail storefront or on-site warehousing. All wholesale and commercial orders go straight to client facilities across South Florida, factory-direct, port-direct, or through third-party logistics (3PL) providers.
- **Product scope:** Core imports are janitorial and sanitation supplies and food-service disposables. Reading Glasses / Optical: +1.00 to +3.50 diopters. Wholesale case-pack quantities quoted on request. Medical Supplies and other lines are sourced on request. All product inquiries are quote-only.
- **Public copy:** Use plain language. Keep registration identifiers, regulatory citations, sourcing procedures, industry or commodity classifications, and internal statuses out of public materials.
- **Compliance:** Use the owner-approved wording: “Registered Federal & Florida Vendor — documentation provided upon solicitation or vendor onboarding request.” The home and government pages and Capability Sheet read `vendorDocumentation` from `config.js`. After changing the wording, regenerate `assets/mcds-capability-sheet.pdf` from `assets/capability-sheet.html` using the README command. Omit SBE/CBE and other unissued certifications from public materials.
- **Quote and wholesale account requests:** `config.js` routes submissions to `mocxhahq@gmail.com` via FormSubmit. Agency and prime contractor buyers can include solicitation details in Notes. Visitors can send the request from their email app if online delivery fails.
- **Release checks:** Run the Chromium suite and record desktop (1440px) and mobile (390px) checks before merging. Verify the deployed Vercel URL after merge.
