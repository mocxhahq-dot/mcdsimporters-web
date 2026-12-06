# MCDS Importers website — project profile

- **Repository:** `mocxhahq-dot/mcdsimporters-web`
- **Production:** [mcdsimporters-web.vercel.app](https://mcdsimporters-web.vercel.app/), static HTML, CSS, and JavaScript; no build step or database.
- **Audience:** Broward County commercial wholesale buyers, schools, government buyers, and prime contractors. MCDS Importers, Inc. is based in Cooper City, Florida.
- **Product scope:** Core imports are janitorial and sanitation supplies and food-service disposables. Reading Glasses / Optical is active for wholesale case orders (+1.00 to +3.50 diopters); quote case-pack quantities on request and account for U.S. country-of-origin marking requirements. Other lines are marked sourced on request. All product inquiries are quote-only.
- **Procurement:** Browse by product category and describe the needed products in plain language. Government inquiries should include the agency and any country-of-origin or Trade Agreements Act (TAA) requirements. Public capability materials do not use industry or commodity classifications.
- **Compliance:** Public pages and the Capability Sheet direct buyers to request applicable vendor documentation for solicitations or onboarding. Keep internal status tracking out of public materials. Do not imply registration, certification, or eligibility without verification.
- **Wholesale requests:** `config.js` routes submissions to `mocxhahq@gmail.com` via FormSubmit. The inbox owner must complete the one-time activation before online delivery can be confirmed. Visitors can open and send an email draft if online delivery fails.
- **Release checks:** Run the Chromium suite and record desktop (1440px) and mobile (390px) checks before merging. Verify the deployed Vercel URL after merge.
