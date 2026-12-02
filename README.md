# Snip & Sprout Co. website

The new website for Snip & Sprout Co., Dani's indoor plant boutique at 413 E. Emma Ave. in downtown
Springdale, AR. Built by Stray Wolf Technology.

**Status: draft.** Nothing here is live. Her Squarespace site and store stay up and untouched until Dani
agrees to switch. While `DRAFT` is `true` in `build.mjs`, every page tells search engines not to list it.

## How it fits together

```
 src/ + img/ + fonts/  ──  node build.mjs  ──►  dist/  ──►  Cloudflare Pages (Dani's own account)
                                                  │
              visitors' browsers  ◄───────────────┤
                    │                             │
                    │  shop list, Client Portal   │
                    ▼                             │
     Site Notes service (Stray Wolf, Cloudflare)  │        Square: every checkout
     items, requests and photos kept in the admin ┘        (this site never takes a payment)
```

- **Plain HTML, CSS and JavaScript.** No framework and no dependencies. `build.mjs` writes the pages.
- **Payments are Square's.** Every Buy and Reserve button opens a Square checkout link.
- **The shop list** (`vendor/shop.js`) shows the items and classes kept for her in Stray Wolf Admin, on the
  Shop page ("Also in the shop") and the Workshops page (seats). If the list is empty or can't be reached,
  the page keeps what it already says.
- **Business info** (`vendor/info.js`): her hours, holidays and special days, email, address and social links are
  kept for her in Stray Wolf Admin (her page, Business info) and in her Client Portal (Shop hours, Contact info,
  Your social pages). Every page reads them and fills the spots marked `data-info`, within a minute of a save.
  What is typed in `build.mjs` is only the fallback, for before anything is saved or when the service can't be
  reached. Holidays in the next two weeks show under each hours table, and the open-now line knows about them.
- **The Client Portal** (`/portal/`) has a white side menu like Stray Wolf's admin (her logo, Edit my website, a
  link to each page, Let's talk at its foot) and a page for each part, one on screen at a time: Home (a few numbers from
  Google Analytics once this site has it, what needs her, then a short look at each page with a link to it: her
  website with today's hours, contact info and social pages, her latest requests and messages, her shop), Messages (when her website's form sends there),
  Shop (her own shop list: items, prices, photos, Square links), Website info (hours, contact info and social
  pages, which she edits and saves herself; a new logo and photos, which she sends to Stray Wolf) and Requests
  (where each thing she sent stands). Each page is a `<section data-page>` in `src/portal.html`; `site-notes.js`
  draws the side menu, a phone's bottom bar and all of Home (into the page's empty `<div class="hm" data-home>`,
  whose `data-site-shot`, `data-site-href` and `data-site-name` give the picture of her home page, where it opens
  and the address shown on it). The same script gives her Edit mode on her own pages.

## Build and preview

```
npm run build      # writes dist/, the folder Cloudflare Pages publishes
npm run preview    # the same, for a shareable preview: no security-policy tag, portal in demo mode
```

Node 20 or newer. Nothing to install. `dist/` is generated: don't edit or commit it.

## The demo

Until launch, the site runs as a demo at https://snipandsprout.pages.dev (Cloudflare Pages project `snipandsprout`
in Stray Wolf's account: build command `npm run build`, output `dist`, `NODE_VERSION=22`, kept out of search
engines). Every push to `main` builds and publishes it. If a push doesn't show up there, check that the
Cloudflare Workers and Pages app on GitHub still has this repository under Repository access
(https://github.com/settings/installations, Configure).

## What's where

| Path | What it is |
|---|---|
| `build.mjs` | The whole build. One block per page (Home, Shop, Workshops, Gallery, Visit, About, 404); the shared header (her logo tag, then the menu with Shop first as a button) and footer; each page's own top, written inside that page's block; the sections of the inner pages (`course`) and their closing invitation (`invite`); the security policy; and the copy step. Facts that repeat (email, links, hours) are at the top. |
| `src/site.css`, `src/site.js` | All styling and behaviour: the calendar menu, the photo frame on Home (its photos change by themselves, with a pause button), the Gallery's full-screen photo viewer, the next workshop (see Changing things), the private event form (sent through Stray Wolf's website form while that is On for her, otherwise it opens an email), the style picker on the Shop page, and the shop scene in the footer (the watering can and the plants growing, with a pause button). Every page reads fine without the script. |
| `src/shop-section.html`, `src/shop-section.css` | The Shop page's three tabs (DIY Terrarium Kits, Terrarium Bar, Plant Bar) in Dani's own words. No script: radio buttons and CSS. Prices and the shared Square links are typed in here as a fallback; the prices on the site follow her shop list in Stray Wolf Admin. |
| `src/stray-badge.html` | The Stray Wolf footer badge, the dark logo version, copied unchanged from Stray Wolf's badge kit. Its styles are the kit's, in `site.css` under "Stray Wolf Technology footer badge". Holding it opens the Client Portal. |
| `src/portal.html` | Her Client Portal page: Stray Wolf's standard page with her details. The build fills in her short name, the service address and the list of photos on her site. |
| `src/shop-scene.svg` | Her shop across the top of the footer: the counter and wall shelves with plants, pots and her terrariums, and her watering can. A still picture until `site.js` plays it; still for anyone who asked for less motion. Drawn by `tools/make-shop-scene.py` (Python, no packages): change that and run it again rather than editing the SVG. |
| `src/shop-picks/*.svg` | The three little windows on the shelf at the top of the Shop page (a DIY kit made up, the Terrarium Bar, the Plant Bar). The build puts them in the page itself so `site.css` can grow the plants in; still for anyone who asked for less motion. The names, prices and the line under each window are in `build.mjs` (the Shop block). Drawn by `tools/make-shop-picks.py` (Python, no packages) with the footer scene's own pots and plants: change that and run it again rather than editing the SVGs. |
| `src/leaves.svg` | Fine leaf outlines tiled behind every page, faint enough that the page still reads as her cream paper (a soft sage wash across the top of each page sits with it, in `site.css`). Drawn by `tools/make-leaves.py` (Python, no packages): change that and run it again rather than editing the SVG. |
| `src/logo.svg`, `src/logo-tag.svg` | Her logo (Snip &, SPROUT, PLANT CO.), redrawn as outlines so it stays sharp at every size: `logo.svg` for light grounds (Client Portal), and `logo-tag.svg`, her logo on its olive box as she uses it, hanging from the header like a shop tag and sitting above the blurb in the footer. |
| `src/_headers`, `src/robots.txt` | Cloudflare's response headers, and the search-engine file (the build adds the line naming `sitemap.xml`, the list of pages it writes, each with the date of the latest version). |
| `src/favicon.svg`, `src/favicon.ico`, `src/apple-touch-icon.png` | The tab icon, the same icon for browsers that don't take an SVG, and the icon a phone shows when the site is saved to its home screen (the sprout on a full olive square). |
| `img/`, `img/shop/`, `img/gal/` | Every photo the site uses, already cropped and sized (WebP). `img/gal/` holds the Gallery's 4:5 tiles, and the whole photo (`-full`) for the ones that are only on the Gallery. Each big photo also has smaller copies (`-640`, `-1280`) so a phone downloads the size it shows: made by `tools/make-sizes.py`, and the build gives each picture a `srcset` when they are there. `img/share.jpg` (1200 × 630, her Plant Bar) is the picture shown when a link to the home page is shared in a text or a post; `img/share-*.jpg` are the other pages' own, cut by `tools/make-share.py`. |
| `fonts/` | Figtree (everything) and Lora (the header menu), served from the site itself (SIL Open Font License). |
| `vendor/` | Stray Wolf's shared files, **copied unchanged**: `site-notes.js` (the small door on every page) and `site-notes-app.js` (the portal, which it loads only on her portal page, in Edit mode and for Show me on the site), `shop-manager.js`, `shop-manager.css` (`site-notes.js` loads the last two from beside itself when she has a shop) and `html2canvas.min.js` (Client Portal), `shop.js` and `shop.css` (shop list), `info.js` (business info on every page), `info-editor.js` and `info-editor.css` (the hours and contact editor in her portal; `site-notes.js` loads them from beside itself). They must stay byte-identical to the copies on Stray Wolf's other client sites; per-site words go in `data-` settings in `build.mjs`. |
| `portal-brand/` | The Stray Wolf logos and fonts the portal page uses, and `site-preview.jpg`, the small picture of the home page on Home's Your website card (replace it when the home page changes). |
| `version.json` | The site's version and latest changes, newest first. The Stray Wolf admin reads it from the live site. It is public, so say only what a visitor could see. |

## Security

Each page carries a content security policy written by the build: nothing loads from anywhere but this site
and the Site Notes service (SW Core at https://straywolftech.com/core, only as far as that path, and its backup
https://site-notes.jsglisson.workers.dev, which every page asks when the first gives no answer), and inline code is
allowed by exact hash only. `src/_headers` adds HTTPS-only,
no MIME sniffing, no framing by other sites, and keeps the `.pages.dev` copy out of search engines.

## Changing things

- **Hours, a holiday, her email, address or a social link:** not here. Save them in Stray Wolf Admin (her page,
  Business info) or in her portal; the pages follow within a minute. Only if the typed fallback should change
  too: `WEEK`, `HOURS3` and the Store block's hours in `build.mjs` (the three must agree), `C.email`, `C.ig`,
  `C.etsy`, and the "On your site now" lists in `src/portal.html`.
- **Her Google rating on Home:** nothing to edit here. Link her Google listing in Stray Wolf Admin (her page,
  Business info, Find on Google); SW Core reads the rating once a day and `site.js` shows it. Until then Home
  shows the typed line and one button. The three quotes are typed in `build.mjs` (the Home block).
- **A new kind of social link** (TikTok, say): add a footer line like the Facebook one in `build.mjs`, marked
  `data-info="social:tiktok"`, a header icon beside the others (`social(...)` in the header), and its name to `data-note-fields` on the social box in `src/portal.html`.
- **The next workshop:** usually nothing to edit here. When Dani adds a class with a date ahead to her shop list
  (Stray Wolf Admin, Shop), the Home band and the Workshops page show it, with its own calendar link. `WS` near the
  top of `build.mjs` is the workshop typed into the pages (name, day, time, start and end, lowest price): the
  event details search engines read and the `.ics` calendar file follow it. The day after it ends, the pages show
  "New dates are on the way" with the recent workshops (`PAST`) instead, even before a new build; the next build
  leaves its event details out. Move a finished workshop into `PAST` when changing `WS`.
- **Her address:** `STREET`, `TOWN`, `STATE` and `ZIP` at the top of `build.mjs`; every line, map link and
  search-engine copy follows them.
- **A phone number:** save it in her Business info and it shows in the footer and on Visit. `C.phone` is the
  typed fallback (empty: no phone shown).
- **A Shop price or Square link:** the price comes from her shop list; the typed fallback is in
  `src/shop-section.html` and on its marker at the top of the page (`build.mjs`, the Shop block). Square charges
  what is set in Square, so change it there too. A kit or Terrarium Bar style with its own Square payment link
  goes in `STYLE_LINKS` (`build.mjs`): its button then opens that link with no second choice in Square.
- **A photo:** replace it in `img/` at the same name, then run `tools/make-sizes.py` (and `tools/make-share.py`
  if it is one of the share pictures) so the smaller copies match.
- **Items and workshop seats:** nothing to edit here. They come from Stray Wolf Admin, Shop.
- With every change add a line to `version.json`.

## To confirm with Dani before launch

1. Email: the site uses snipandsproutco@gmail.com. Her current site links hello@snipandsprout.co.
2. Monday and Tuesday opening: 10 AM (her website) or 9 AM (recent Instagram posts). The site says 10.
3. The Plant Bar details and the $12 bring-your-own-pot fee are still current.
4. Photos with customers in them (`ig-group`, `ig-trio`, and on the Gallery `workshop-table` and `workshop-one`) are fine to use.
5. The storefront photo (`ig-storefront`) came from a friend's post.
6. The supplier's photos (Teardrop, the vessel thumbnails) are fine to use.
7. The November 22 workshop's length (the calendar entry assumes one hour).
8. Her logo says "Snip & Sprout Plant Co."; the site's text says "Snip & Sprout Co." Which name she wants used.
9. About says the shop has been in downtown Springdale since August 2026 (from her grand opening post).
10. The DIY kit's price and styles: her Squarespace store says from $28 with six types (Closed, Open, Teardrop,
    Skull, Dino, Mini Witchy); her Square kit link and this site say $55 with four.
11. Her next workshop date (add it as a class in her shop list), and whether she wants a shop phone shown.
12. A Square payment link for each kit and Terrarium Bar style, so a shopper doesn't choose twice (`STYLE_LINKS`).
13. Her own words for About ("What we’re about") and her original photos of the in-shop shelf, the sweatshirt and
    the Bat Tee.

## Launch (only after Dani says yes)

1. Stray Wolf Admin (set up Nov 16 with the short name `snip-and-sprout` and a Generic shop): her three
   Square items are Hidden because the Shop section shows them; her store's other items are On the site.
   Move the Squarespace store links to Square links when the Squarespace site retires.
2. Cloudflare Pages, in Dani's account: connect the repository, build command `npm run build`, output `dist`.
3. In `build.mjs`, set `DRAFT` to `false` and `C.url` to her own domain (each page's own address, the share picture,
   `sitemap.xml`, `robots.txt` and the shop and event details for search engines all follow it), and set up Google
   Analytics. Then add the domain in Google Search Console and give it `sitemap.xml`.
4. Point her domain at Cloudflare Pages, send `snipandsprout.pages.dev` to it (a Cloudflare redirect rule), then
   retire the Squarespace site.
5. Stray Wolf Admin, her page: switch her Website form On, so private event inquiries reach her inbox and portal,
   and link her Google listing (Business info) so the rating and review link follow it.
