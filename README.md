# Flyer Studio

A browser-based studio for supermarket price flyers, product grids and shelf talkers.
It runs entirely in the browser: there is no backend and no account, and designs are
saved on the device they were made on.

## What it does

| Route | Editor |
| --- | --- |
| `/` | **Single flyer** — one product on a shelf talker (4 × 6 in), A5, A4, square or story format, portrait or landscape |
| `/grid` | **Product grid** — up to 16 products on one A4 sheet (2 × 3, 3 × 3, 3 × 4 or 4 × 4) |
| `/sheet` | **Shelf talker sheet** — 3 or 4 shelf talkers that fill one A4 page, with cut guides. 4 per page is A4 portrait, 2 × 2 (each talker 97 × 141 mm, about A6); 3 per page is A4 landscape, three columns (each 92 × 200 mm). Every talker is edited on its own. The old address `/grid2x2` redirects here. |
| `/templates` | **Template gallery** — live previews of every design, grouped as Price posters, Everyday, Promotions, Seasonal, and Ramadan & Eid |

Shared by all editors:

- **Brand settings** (store button in the header): store name, logo, tagline, accent colour,
  currency, currency position, decimals, a default validity line, the layout direction
  (left to right, or right to left for Arabic flyers) and the remove.bg key.
- **Content**: product name, description, price, was-price (shown only when it is higher
  than the price), unit, badge, headline, footer note and offer validity (free text or
  from/to dates). Text fields accept Arabic; Arabic-capable fonts are included.
- **Photos**: upload, position and zoom; optional one-click background removal.
- **Autosave** to the browser (IndexedDB), with undo / redo.
- **Project files**: save a design as `*.flyer.json` and open it on another computer.
- **Bulk import** from CSV with matching product photos, exported as one zip.

### Price posters (A4, no photo, crossed-out old price)

The first template category, **Price posters**, holds six text-only designs made for A4:
Sale Poster, Big Price, Price Crash, Was / Now, Premium Dark and Coupon Ticket. The price
is the hero. When the was-price is higher than the price it is printed large and crossed
out, labelled WAS / NOW, with the saving worked out automatically ("SAVE 34%"); without a
was-price the poster shows the price alone. Picking a poster switches the paper size to A4
(one undo step; the size and orientation can be changed afterwards). Photos already added
are kept but not printed, and bulk import does not ask for photos with these templates.

### Filling an A4 page with shelf talkers

In the single-flyer editor, when the paper size is *Shelf talker*, the Format panel shows
**Per page: 1 · 3 · 4**. Choosing 3 or 4 opens the talker sheet in that layout with the
current flyer (template, font, headline, footer, validity, product and photo) repeated in
every slot, so the page is full and ready to print. From there each talker can be changed
on its own, or one talker copied to all. If a saved sheet already has products, the app
asks before replacing it. Switching a sheet from 4 to 3 per page keeps the fourth talker;
it comes back when the sheet is switched to 4 again.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

Requires Node.js 20.19 or newer.

## Background removal and the API key

Background removal uses [remove.bg](https://www.remove.bg/api). Each removal uses one
credit of the account the key belongs to.

- Each user pastes their own key in *Brand settings*. It is stored only in that browser
  and sent only to remove.bg. If no key is set, the feature explains how to add one.
- **Development only:** copy `.env.example` to `.env` and set

  ```
  VITE_REMOVE_BG_API_KEY=your-key
  ```

  The development server (`npm run dev`) uses it when no key is set in Brand settings.
  It is deliberately left out of `npm run build`: a key inside a deployed bundle can be
  read by anyone who opens the site. If a build made with an older version of this
  project was ever deployed with a key in `.env`, rotate that key at remove.bg.

## Export and print

- **Image**: the Export menu downloads the flyer as PNG or JPEG at 1×, 2× or 3× of its
  on-screen size. 3× of a shelf talker is 1152 × 1728 px (about 290 dpi); 3× of A4 is
  2382 × 3369 px.
- **Print / Save as PDF**: opens the browser print dialog with only the flyer on the page,
  at its true physical size, with the page size set to match (4 × 6 in, A5, A4 …; a talker
  sheet prints on one A4 page, portrait for 4 per page and landscape for 3). Choose
  "Save as PDF" as the destination for a PDF. In the dialog, keep scale at 100% and
  margins at "None".
- **Bulk**: bulk jobs download one zip of images.

Fonts are loaded from Google Fonts, so the first visit needs a connection. Everything
else, including export, works offline.

## Bulk CSV format

The first row holds column names; order does not matter. `name` is required.

| Column | Also accepted | Example |
| --- | --- | --- |
| `name` | product, product name, title, item | Fresh Avocados |
| `price` | now, sale price, offer price | 2.99 |
| `was` | was price, original price, old price, regular price | 4.50 |
| `unit` | size, pack, per | each |
| `badge` | discount, offer, promo, label | SAVE 34% |
| `description` | details, desc | Ripe and creamy |
| `image` | photo, picture, file, filename | avocado.png |

Quoted fields, commas inside quotes, semicolon- or tab-separated files and Excel's UTF-8
CSV are all read. Photos are matched by the `image` column, or by a file name that matches
the product name (`fresh_avocados.png` matches "Fresh Avocados", `Milk 1.5L.jpg` matches
"Milk 1.5L"). A sample file can be downloaded from the bulk import dialog.

## Saved data

Designs and brand settings live in the browser's IndexedDB (`flyer-studio` database).
Clearing site data removes them, so keep project files for anything that matters.

## Deployment

`npm run build` produces a static site. Routes are client-side, so the host must serve
`index.html` for unknown paths. `public/_redirects` does this on Netlify and Cloudflare
Pages; other hosts need the equivalent rewrite rule.

## Project layout

```
src/
  App.jsx, main.jsx      shell, routes, providers
  pages/                 one file per route
  components/            canvases, bulk import, image adjuster, navigation
  components/editor/     pieces the three editors share: toolbar, action bar, validity and brand panels
  components/ui/         shared UI: buttons, fields, modal, toasts, pickers, export menu
  hooks/                 persistence, undo history, brand, shortcuts, fit-to-screen
  lib/                   storage, images, prices, export, print, CSV, project files
  templates/             template and theme registries, content model, sample data
```
