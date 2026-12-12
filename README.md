# Chata Zlatěnka – web

Static one-page website for Chata Zlatěnka (Zlatý Potok, Dolní Morava). Plain HTML, CSS and JavaScript with no build step, hosted on **GitHub Pages**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole page (all sections and text) |
| `css/style.css` | Styles |
| `js/main.js` | Menu, availability calendar, inquiry form, photo lightbox |
| `js/obsazenost.js` | Occupancy data. **Generated automatically from e-chalupy.cz, don't edit by hand** |
| `scripts/sync-obsazenost.mjs` | Script that downloads the occupancy from e-chalupy.cz |
| `.github/workflows/site.yml` | GitHub Action: syncs occupancy every hour and deploys the site |
| `images/foto/` | Photos, full size (max 1600 px), used in the lightbox |
| `images/foto/sm/` | The same photos at 800 px, used on the page |

The photos are the ones from the e-chalupy.cz listing. Files starting with `a-` or `b-` show entrance A or B. The lightbox's photo list, with captions and the entrance of each photo, is `ALL_PHOTOS` in `js/main.js`. The "Fotky vchodu A/B" buttons on the accommodation cards show only that entrance's photos.

## Languages (CZ, SK, PL, EN)

Czech is written directly in `index.html`. Slovak, Polish and English translations are in `js/i18n.js`:

- `TEXT` holds the page texts, keyed by the **exact Czech text** from `index.html`. If you change a Czech sentence in `index.html`, change its key in all three languages too. Otherwise that sentence stays Czech in the other languages.
- `UI` holds texts that JavaScript generates: calendar months and days, form messages and the e-mail the form prepares.

Visitors switch languages with the globe button in the menu. The page picks a language in this order:

1. `?lang=cs|sk|pl|en` in the address, so you can share a link in a given language, e.g. `…/?lang=pl`.
2. The visitor's last choice.
3. The browser language. Visitors whose browser isn't set to Czech, Slovak or Polish get English.

The inquiry form is shown in the visitor's language too (e-chalupy translates it).

## Occupancy calendar (e-chalupy.cz)

Bookings are managed in the e-chalupy.cz client section, as before. Every hour, a GitHub Action reads the public e-chalupy occupancy calendar for object **5878**, separately for **Vchod A** (unit 269) and **Vchod B** (unit 270). It writes the result to `js/obsazenost.js`, commits the change and redeploys the site. Changes made on e-chalupy appear on the web within about an hour.

- To sync immediately: **Actions → "Obsazenost + nasazení webu" → Run workflow**.
- Visitors can switch the calendar between *Celá chata*, *Vchod A* and *Vchod B*.
- If e-chalupy is down, the sync keeps the last known data and the site still deploys.
- GitHub pauses hourly workflows in repositories with no activity for 60 days. The sync commits whenever bookings change, which normally keeps it running. If it is ever paused, GitHub sends an e-mail; re-enable it under **Actions**.

To run the sync locally: `node scripts/sync-obsazenost.mjs` (Node 18+).

## Inquiry form (e-chalupy.cz)

The inquiry form is e-chalupy's own contact form, so inquiries arrive in the e-chalupy client section and by e-mail, the same as inquiries from the listing. It comes from the embed code in the e-chalupy client section (object 5878).

- The form is an iframe served by www.e-chalupy.cz. The site's own CSS can't reach into it. Instead e-chalupy links `css/ech-form.css` into the form (its `css` option), which gives it the site's look. That file must be on the public site, so a local preview shows the form without it (e-chalupy's grey default look). Other options (font, colours, button text) are in `ECH_OPTIONS` in `js/main.js`.
- `js/main.js` builds the iframe itself instead of loading e-chalupy's loader script (`kontakt.js`). That way the form follows the page language and the page accepts messages only from e-chalupy.
- The form has an *Ubytování* select (Celý objekt / Vchod A / Vchod B), with names from the e-chalupy client section.
- When a visitor picks dates in the availability calendar, they are written into the form's *Požadovaný termín* field in Czech (e.g. `20. 12. 2026 – 27. 12. 2026`). The entrance shown in the calendar, or the only free one, is preselected in *Ubytování*.
- The form has its own spam protection (Google reCAPTCHA, `antispam: 'ano'`) and can send the guest a copy (`poslatKopii`).
- If e-chalupy gives you a new embed code, copy its `id` and `klic` values into `ECH_OPTIONS`.

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow runs on every push to `master`. The site appears at `https://<username>.github.io/<repo>/`.

To use the domain `chatazlatenka.cz`, enter it under **Settings → Pages → Custom domain**. Then point the domain's DNS records to GitHub Pages: `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, plus a `CNAME` record for `www` pointing to `<username>.github.io`.

## Running locally

Any static file server works, for example:

```
npx serve .
```
