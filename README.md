# MCDS Importers, Inc. website

A static commercial wholesale catalog and procurement site for MCDS Importers, Inc. in Cooper City, Florida. No framework or build step is required.

## Run locally

```sh
npm run serve
# Or: python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). Set `PORT` to use another port.

## Connect contact and account requests

Edit the single public config object in `config.js`:

| Setting | What to enter |
| --- | --- |
| `contactEmail` | The wholesale inbox, currently `mocxhahq@gmail.com`. If no endpoint is set or online delivery fails, the form offers an email draft to this address. The visitor must send the draft. |
| `contactPhone` | Verified business phone number, or leave blank. |
| `streetAddress` | Public street address, if approved. The site already shows Cooper City, FL. |
| `formEndpoint` | The FormSubmit AJAX endpoint configured for the wholesale inbox. It can be replaced by an HTTPS endpoint (or same-origin path) accepting a JSON POST. Leave blank for draft-only mode. |

**One-time activation:** FormSubmit sends an activation email to `mocxhahq@gmail.com` on the first submission from the deployed site. The inbox owner initiates a submission, opens that email, and clicks **Activate Form**. Then confirm receipt of a subsequent request. Until activation, use the email-draft fallback; FormSubmit may retain submissions made before activation. Automated tests intercept FormSubmit and never send a real request.

FormSubmit receives the account fields with categories as a comma-separated list, a fixed subject and table layout, the buyer address as Reply-To, and a spam honeypot. Its default CAPTCHA setting is not overridden. Success requires the service to confirm acceptance, not just an HTTP 200. A replacement endpoint receives `company`, `contact`, `email`, `phone`, `orgType`, `categories` (an array), `monthlyVolume`, and `notes`; validate fields server-side, allow the site's origin if cross-origin, and return 2xx only when accepting a request. No credential belongs in `config.js`.

## Capability statements and downloads

- `b2b.html`: commercial capability statement and quote-only product line card.
- `b2g.html`: government capability statement, procurement references, and vendor documentation inquiries.
- `assets/`: downloadable capability sheet and one-page line card with their HTML sources. Keep the PDFs and website copy consistent.

## Publish and connect a domain

Production runs on [Vercel](https://mcdsimporters-web.vercel.app/). Deploy the repository root as a static site (Framework Preset: **Other**, no build command, Output Directory: `.`). To connect a custom domain, add it in the Vercel project's **Settings → Domains** and follow the DNS instructions there.

When changing `config.js`, `site.js`, or `styles.css`, bump the `?v=` value on all HTML references to the changed file so returning browsers request it under a new URL.

GitHub Pages remains an alternative: choose **Deploy from a branch**, then **main** and **/ (root)**. Relative links support the project URL. For a custom domain on Pages, use the repository's Pages settings and follow GitHub's DNS instructions; GitHub can create a root `CNAME` file for the verified domain.

When changing the production origin, update the absolute URLs in `index.html` (canonical URL and Open Graph URL/image), `b2b.html`, `b2g.html`, `sitemap.xml`, `robots.txt`, and both PDF source files. Publish `robots.txt` at the hostname root where supported; for GitHub Pages project URLs, submit the sitemap URL directly. Regenerate the PDFs when their sources change:

```sh
google-chrome --headless --no-pdf-header-footer \
  --print-to-pdf="$PWD/assets/mcds-capability-sheet.pdf" \
  "file://$PWD/assets/capability-sheet.html"
google-chrome --headless --no-pdf-header-footer \
  --print-to-pdf="$PWD/assets/mcds-line-card.pdf" \
  "file://$PWD/assets/line-card.html"
```

## Browser checks

Start the local server, then run:

```sh
npm install --no-save --package-lock=false playwright@1.48.2
npx playwright install chromium
npm test
```

Set `BASE_URL` to verify a different site URL. Set `QA_DIR` to write desktop and mobile screenshots. With an installed Chrome, set `CHROME_PATH` to its executable instead of downloading Chromium.

Photography is AI-generated and illustrative. The catalog is priced by quote only. Update contracting statuses only when verified, and keep the site and PDF consistent.
