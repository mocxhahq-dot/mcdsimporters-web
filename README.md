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
| `contactEmail` | A verified receivable business email address. If no endpoint is configured, the form opens an email draft to this address. The visitor must send the draft. |
| `contactPhone` | Verified business phone number, or leave blank. |
| `streetAddress` | Public street address, if approved. The site already shows Cooper City, FL. |
| `formEndpoint` | An optional public HTTPS endpoint (or same-origin path) accepting a JSON POST. Leave blank for the email draft fallback. |

The form is visibly unavailable when neither email nor endpoint is set; it does not send to a placeholder or retain entries between visits. An endpoint receives `company`, `contact`, `email`, `phone`, `orgType`, `categories` (an array), `monthlyVolume`, and `notes`. Configure it to validate fields server-side, allow the site's origin if cross-origin, and return a 2xx response only when it accepts the request. No credential belongs in `config.js`. Test delivery after configuring it.

## Publish and connect a domain

Production runs on [Vercel](https://mcdsimporters-web.vercel.app/). Deploy the repository root as a static site (Framework Preset: **Other**, no build command, Output Directory: `.`). To connect a custom domain, add it in the Vercel project's **Settings → Domains** and follow the DNS instructions there.

GitHub Pages remains an alternative: choose **Deploy from a branch**, then **main** and **/ (root)**. Relative links support the project URL. For a custom domain on Pages, use the repository's Pages settings and follow GitHub's DNS instructions; GitHub can create a root `CNAME` file for the verified domain.

When changing the production origin, update the absolute URLs in `index.html` (canonical URL and Open Graph URL/image), `sitemap.xml`, `robots.txt`, and `assets/capability-sheet.html`. Publish `robots.txt` at the hostname root where supported; for GitHub Pages project URLs, submit the sitemap URL directly. Regenerate the PDF if you change the capability sheet:

```sh
google-chrome --headless --no-pdf-header-footer \
  --print-to-pdf="$PWD/assets/mcds-capability-sheet.pdf" \
  "file://$PWD/assets/capability-sheet.html"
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
