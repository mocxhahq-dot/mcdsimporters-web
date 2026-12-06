# MCDS Importers website — project profile

- **Repository:** `mocxhahq-dot/mcdsimporters-web`
- **Production:** [mcdsimporters-web.vercel.app](https://mcdsimporters-web.vercel.app/), static HTML, CSS, and JavaScript; no build step or database.
- **Audience:** Broward County commercial wholesale buyers, schools, government buyers, and prime contractors. MCDS Importers, Inc. is based in Cooper City, Florida.
- **Product scope:** Core imports are janitorial and sanitation supplies and food-service disposables. Reading Glasses / Optical is active for wholesale case orders (+1.00 to +3.50 diopters); quote case-pack quantities on request and account for U.S. country-of-origin marking requirements. Medical Supplies & PPE and other lines are sourced on request. All product inquiries are quote-only.
- **Procurement:** Browse by product category and describe the needed products in plain language. Government inquiries should include the agency and any country-of-origin or Trade Agreements Act (TAA) requirements. Public capability materials do not use industry or commodity classifications.
- **Compliance:** Use the owner-approved federal and Florida vendor wording in `config.js` (`vendorDocumentation`) on the home and government pages and in the Capability Sheet. To change the wording, edit that one value and regenerate `assets/mcds-capability-sheet.pdf` from `assets/capability-sheet.html` using the README command. Keep internal statuses private; do not claim an SBE, CBE, or EDOC certification has been granted.
- **Quote and wholesale account requests:** `config.js` routes submissions to `mocxhahq@gmail.com` via FormSubmit. Agency and prime contractor buyers can include solicitation details in Notes. Visitors can send the request from their email app if online delivery fails.
- **Release checks:** Run the Chromium suite and record desktop (1440px) and mobile (390px) checks before merging. Verify the deployed Vercel URL after merge.
