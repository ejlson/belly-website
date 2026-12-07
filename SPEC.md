# Belly Bistro website — SPEC (v1 build)

Agreed on 1 Dec 2026. This is built from the Claude Design canvas: https://claude.ai/artifact/7B91sod64H5u42YXqTuZeu
- Home follows page **v2a — full-width masthead** (`design/claude-design/Home-Opt1.dc.html`).
- Menu and Story follow page **v2** (`Menu.dc.html`, `Story.dc.html`).

## Decisions
| Area | Decision |
|---|---|
| Stack | Next.js 15 (App Router) + React 19 + TypeScript, `motion` for animation, `lenis` for smooth scroll. Mirrors the Maginhawa site. |
| Output | `output: "export"` static site in `out/`, `images.unoptimized`. Deployable to Cloudflare like Maginhawa; no server code. |
| Pages | `/` Home, `/menu` Menu (food, drinks, wine), `/story` Story, press, gallery. Custom 404. |
| Motion level | Expressive (see below), always respecting `prefers-reduced-motion`. |
| Type & colour | Newsreader (one serif) via `next/font/google`. Paper `#FDFBF6`, ink `#231F20`, muted `#6E655E`, Belly red `#E01200`. |
| Booking | OpenTable link (`restref=387702`). The reservations panel opens from the nav and the ( . ) badge. |

## Content sources
- Copy, hours, contacts: bellylondon.com (about, reservations, press pages).
- Food menu: menu image dated 6.11.26. Drinks: PDF dated 29.04.26.
- Logo and film: `Maginhawa/public/logo/belly.png`, `Maginhawa/public/videos/belly-hero.mp4`.
- Photos: bellylondon.com gallery (copies in `design/claude-design/assets`).

## Animation plan
Animations use transform and opacity only, with ease-out curves `cubic-bezier(.22,1,.36,1)` and no bounce.
1. **Intro loader** (first visit per session): the red ( . ) on paper, then the paper lifts away (clip-path) to reveal the page. About 1.4s; it can be skipped by clicking.
2. **Masthead logo rise**: BELLY is split into five letter slices (clip-path on the logo image), and each rises from behind a mask with a 70ms stagger.
3. **Blurred ( . ) behind the film**: it drifts slowly with scroll (y and scale), and its blur sharpens slightly as it comes into view.
4. **Film**: the film rises into place as it enters the screen.
5. **Text reveals**: statement paragraphs reveal line by line. Section labels fade up.
6. **Image reveals**: a clip-path mask wipes up from the bottom as each image enters, with a slight scale settle. Parallax on the photo pair and the overlapping collage.
7. **Menus index**: links slide on hover, and a preview photo follows the cursor.
8. **Menu page**: dishes stagger in by section, and prices count up the first time they come into view.
9. **Page transitions**: the new page fades up 12px from the paper (700ms, soft ease-out).
10. **Footer**: the large white BELLY slides up as the footer comes into view.
11. **Reduced motion**: Lenis is off, there is no loader, everything is static and visible, and the film shows its poster.

## Done means
- `npm run typecheck`, `npm run lint` and `npm run build` pass. The static export lands in `out/`.
- Each page has been viewed in the browser at desktop and phone widths, with the animations checked.
- The tester agent and the reviewer agent have run.

## Out of scope (v1)
CMS, the shop/cart, a Cloudinary image CDN, and deployment itself (still to confirm with the owner). Analytics was out of scope for v1; it was added on 7 Dec 2026 behind a cookie banner (see "Cookies and analytics" below).

## Open content items
- Hours conflict on the current site. The footer says Wed–Fri 5–11pm; the reservations page says 5–10pm. The footer hours are used.
- The wine list isn't in the CMS. It is typed into `lib/wine.ts` from the list at bellylondon.com/wine ("Drinks 04.26"); edit that file when it changes.
- The press list on Story (`lib/press.ts`) was checked against the original articles on 4 Dec 2026. "Where Wood-Fire Cooking Meets Filipino Soul" is Secret London. bellylondon.com's Nudge post linked to the Independent by mistake; the Nudge review is thenudge.com/belly. The Independent piece could not be read, so its date is unconfirmed.

## Journal (blog), added 3 Dec 2026
Built from canvas page "Journal (blog) — five options": the listing follows **Journal 2 — lead story + three-up grid** (`Journal-2-Feature.dc.html`) without the ( . ) divider; each post follows **Article** (`Journal-Article.dc.html`).

| Area | Decision |
|---|---|
| Routes | `/journal/` listing; `/journal/<slug>/` one static page per post (`generateStaticParams`, no dynamic params). |
| Content | From the Maginhawa Group's shared Sanity CMS (project `xts9qlfm`, Studio at maginhawa.sanity.studio): every published `post` tagged "belly". `scripts/pull-cms.mjs` (run by `npm run build`, or `npm run pull-cms`) writes `lib/journal.snapshot.json` and photos into `public/cms/`; both are committed. `SKIP_CMS_PULL=1 npm run build` builds from the committed snapshot. Same arrangement as Bintang and BUNSO. |
| Listing | Newest post is the lead (21:9 photo, big title); the rest sit in a three-across grid (one column on phones). |
| Post page | Back link, label and date, big title, dek (the CMS summary), 16:9 photo; body in the middle columns with "Filed under" (or "Featured in" for press) in the margin; Book / See the menu; three more posts. Our own posts print their full text (paragraphs, subheadings, lists, pull quotes, photos, YouTube links). Press and link posts print the summary and link out to the article; we never copy it. |
| Nav & footer | "Journal" added after Gallery in the nav and in the footer's page list. |
| Motion | Same as the rest of the site: `Reveal`, `Words`, `RevealImage`; hover zoom on card photos. |

### Open content items (Journal)
- All 12 Belly posts in Sanity are press coverage, so for now the Journal is a press page. Belly's own stories (kind "Our own post", ticked Belly) will appear with full pages on the next build.
- None of the 12 main photos has a screen-reader description in Sanity, so they render as decorative (`alt=""`). Add one in the Studio.
- Two press posts share 12.12.2025 (Hot Dinners, Square Meal); they keep the CMS order.
- The old stand-in posts (kinilaw, steak, caldereta and so on) were removed. They are in git history (commit 61f6a66) if they should be entered in Sanity.
- The home page's press list (`lib/press.ts`) is still hard-coded and not from Sanity.

## Site photos in the CMS (planned 3 Dec 2026, not built yet)
Goal: whoever edits the shared Studio (maginhawa.sanity.studio) can change every photo on the Belly site, the hero film and the Michelin badge, without touching code. A publish rebuilds the Belly site only. This works the same way as the Journal and the other sites' menus: the site pulls at build time, commits a snapshot, and visitors never touch Sanity.

### Decisions
| Question | Answer |
|---|---|
| Shape | One fixed document, **Belly – site photos** (id `bellyPhotos`), used by Belly only. It can't be created, duplicated, deleted or unpublished, like the menus and the job board. |
| Granularity | One field per spot on the site, grouped by page. Each spot has its own photo and alt text, so changing one never changes another, even where the same photo is used today. |
| Gallery | A free list: editors add, remove and reorder photos, with a title, category (Room / Kitchen / Plates / Bar) and alt text for each. The collage layout is generated from the list (see below). |
| In the CMS | Every photo, the loader photos, the hero film and its poster, and the Michelin badge |
| Stays in code | The BELLY wordmark (live text in Gertie from the Adobe Fonts kit, `components/Wordmark.tsx`), all copy, colours, layout and motion |
| Alt text | Required on every spot. The Michelin badge and the hero poster are decorative. |
| Cropping | Every photo field has a hotspot. The pull asks Sanity for the exact shape each spot needs (for example 2:3 or 3:2), centred on the hotspot, so any upload fits and the layout never breaks. |

### Spots (document fields)
| Group | Field | Shape | Used in |
|---|---|---|---|
| Home | `heroPair` (2: left, right) | as shot, cropped to the hero | `components/HeroPair.tsx` |
| Home | `heroFilm` (mp4, ≤ 15 MB) + `heroPoster` | 16:9 | `components/HeroSentence.tsx`; the poster is also the social share image (`app/layout.tsx`) |
| Home | `kitchenPair` (2) | as now | `app/page.tsx` image pair |
| Home | `menusPhoto` | 2:3 | `app/page.tsx` beside "Our menus" |
| Home | `menusPreview` (Food, Drinks, Wine) | as now | `components/MenusIndex.tsx` hover previews |
| Home | `collageLarge`, `collageSmall` | 3:2, portrait | `app/page.tsx` "The room" collage |
| Home + Story | `michelin` (PNG with transparency, or SVG) | square | `app/page.tsx` press, `app/story/page.tsx` |
| Menu | `menuPair` (2), `winePhoto` | as now | `app/menu/page.tsx` |
| Story | `founder`, `storySecond` | as now | `app/story/page.tsx` |
| Booking | `bookingPhoto` | as now | `components/Booking.tsx` |
| Loader | `loader` (list, 4–10, in order) | saved at 426×640 | `components/Loader.tsx` |
| Gallery | `gallery` (list, 6–40) | as shot | `lib/gallery.ts`, `components/GalleryView.tsx` |

Every field is required, so the build can't be shipped with a hole in a page. The section photos in `lib/menu.ts` (`food[].image`) aren't shown anywhere, so they're removed rather than moved.

### How it works
**1. Studio** (`studio-maginhawa-group`, its own branch and PR)
- `schemaTypes/bellyPhotos.ts`: the fields above, in field groups by page, with hotspots, required alt text, and accepted types (JPEG, WebP, PNG; MP4 for the film), plus a size limit on the film.
- Add it to `schemaTypes/index.ts` and to `FIXED_TYPES` in `sanity.config.ts`. Add a **Belly – site photos** entry to `structure.ts`.
- `migration/import-belly-photos.mjs`: uploads today's files from `Belly/website/public/img`, `public/img/loader` and `public/video` with their current alt text and gallery titles and categories, so the first build looks exactly like today.
- `webhook-relay/src/index.ts`: `sitesFor` sends `type == "bellyPhotos"` to `["belly"]`, with a test.
- Write the Studio's own `SPEC-belly-photos.md`, then run `sanity deploy`.

**2. Belly site** (this repository)
- `lib/cms.json`: a second query, for the `bellyPhotos` document.
- `scripts/pull-cms.mjs`: pull that document too, in the same safe way (only Sanity's CDN for this project, content-hash file names, size limits, and an atomic swap of the old set). Crop each spot to its shape using the editor's hotspot (with `@sanity/image-url`, a dev dependency). Save the loader photos at 426×640. Allow PNG for the badge and MP4 for the film (with its own size limit). Write `lib/photos.snapshot.json`. Fail loudly if the document is missing or a required field is empty.
- `lib/site.ts`: `img`, `film` and `loaderPhotos` read from the snapshot. Each spot carries its own `src`, `width`, `height` and `alt`, and the pages and components stop hard-coding alt text.
- Remove the photos and the film from `public/img` and `public/video` once they come from `public/cms/`. The logo is text now, so there is no logo image to keep.

**3. Gallery collage, generated**
- The contact sheet works with any number of photos as it is.
- The collage gets a layout function in `lib/gallery.ts` that places photos in a repeating pattern of staggered rows taken from the current hand-placed design, choosing each frame's size by orientation (portrait or landscape). The numbering ("01"…) follows list order.
- Tests check that for mixes of 6–40 photos in any orientation, nothing overlaps, nothing leaves the frame, and `collageHeight` covers the lowest caption. This replaces the fixed "thirteen photos" tests.
- The generated collage is compared in the browser with the current one. With today's 13 photos it should look close to the design on the canvas.

**4. Rebuilds**
The relay routes Belly publishes once `HOOK_BELLY` is set. That needs Belly deployed on Cloudflare first, which is still open. Until then, run `npm run pull-cms` and redeploy by hand.

### Done means
- Studio: typecheck, lint, the relay tests and `sanity build` pass. The import has run, and the document is checked in the Studio.
- Belly: typecheck, lint, the tests and `npm run build` pass. Every page has been checked at desktop and phone widths, and it looks the same as before the change. The gallery has been checked with 6, 13 and 30 photos in a test dataset or with a fixture.
- The tester and reviewer agents have run on both repositories.

### Needs the owner
- **Sanity webhook filter**: add `_type == "bellyPhotos"` to the webhook's filter (sanity.io/manage → API → Webhooks). The projection already sends the type, which the relay uses for menus.
- **Belly deployment and `HOOK_BELLY`**: as above.
- **Bandwidth**: the film is 4.9 MB and is pulled once per build, not per visitor, so the cost is small. Video over 15 MB is refused.

## Menu from the CMS, added 3 Dec 2026
The food and drinks menus moved into the shared Sanity CMS (Studio: Menus → Belly menus), as BUNSO, Café Mama, Bintang and Guanabana did before.

| Area | Decision |
|---|---|
| Documents | `menu-belly-food` (Small plates, Large plates, Sides) and `menu-belly-drinks` (Cocktails, Beer, Without alcohol). Fixed ids; editors change what is on a menu, not which menus exist. Moved in by the Studio's `migration/import-belly.mjs`. |
| Pull | `scripts/pull-cms.mjs` also writes `lib/menu.snapshot.json` (committed). It fails the build if either menu is missing or malformed. Dishes ticked "Hide for now" are left out. |
| Adapter | `lib/menu.ts` turns the snapshot into `food` and `drinks` sections. Prices: one figure, or empty for a market price ("see the board"). Marks: the Studio's Vegetarian → (V), Vegan → (VG). |
| Page | The section links come from the food headings; anchors are made from the heading (`#small-plates`, `#large-plates`, `#sides`), kept unique and never `#drinks` or `#wine`. The first drinks section leads; the rest sit two across. |
| Stays in code | The photos, the wine list (`lib/wine.ts`), and the allergen and service-charge note. |

## Site photos from the CMS, added 3 Dec 2026
Every photo on the site now comes from one document in the shared Studio, **Belly – site photos** (`bellyPhotos`; schema in `studio-maginhawa-group/schemaTypes/bellyPhotos.ts`, see its `SPEC-belly-photos.md`). The film hero's film and poster (`HeroSentence`, not on a page today) stay in `public/img` and `public/video`; the logo is live text (`Wordmark`).

| Area | Decision |
|---|---|
| Spots | One field per place on a page, not per photo (`lib/photos.ts` `SPOTS`, `cms.photos.spots` in `lib/cms.json`). Changing one never changes another. |
| Crop | Each photo is saved as shot, or as the editor cropped it. The hotspot becomes a CSS `object-position` (`focus`); every frame crops with `object-fit: cover`, so the chosen point stays in view at every screen size. |
| Sizes | Photos 1600 wide (WebP). Loader photos cut to its 2:3 frame around the hotspot, 640 tall. MICHELIN badge a 256px PNG. Link preview cut to 1200×630 around the hotspot, a JPEG on the paper colour. |
| Gallery | Any list of 6–40. `lib/gallery.ts` `layout()` places each photo in the next of the old collage's thirteen slots (same left edge and area, whatever its shape), just below every earlier photo it would touch, so nothing overlaps. Today's 13 photos land close to the hand-placed design. |
| Pull | `scripts/pull-cms.mjs` checks the whole document (`checkPhotos`) before anything is downloaded, then writes `lib/photos.snapshot.json` in the same swap as the Journal. A missing spot, description, or a list outside its limits stops the build. |
| Decorative | The menus-list previews and the link preview carry no description. |

### Open items (site photos)
- A publish doesn't rebuild the site until Belly is deployed with a Cloudflare deploy hook (`HOOK_BELLY` on the relay), and `bellyPhotos` is in the Sanity webhook's filter.

## Cookies and analytics, added 7 Dec 2026
Google Analytics 4 behind a consent banner, ported from the Maginhawa group site (`lib/consent.ts`, `components/layout/CookieBanner.tsx`, `components/analytics/GoogleTag.tsx` there) in Belly's colours and type.

| Area | Decision |
|---|---|
| What | A frosted ink card bottom left (a full-width sheet under 520px): × top left, one line of copy and a "Privacy notice" link, three equal pills Accept / Decline / Preferences. Preferences shows Analytics (unticked) and Marketing (disabled: "Not used on this site…"), and the third pill becomes Save. |
| Why | GA4 sets cookies, and UK PECR needs consent before they are written. So nothing loads from Google until the visitor accepts: no tag in "denied" mode, no request at all. Accept and Decline look the same and are the same size, because refusing has to be as easy as accepting. |
| The × | Records no consent. It only notes in sessionStorage (`belly-consent-asked-v1`) that the visitor was asked, so the banner doesn't follow them from page to page; it asks again next visit. |
| The choice | localStorage `belly-consent-v1`, `{ analytics, marketing, asked }`. Not a cookie, never sent anywhere. Bump the key's version only if the meaning of a purpose changes (everyone is asked again). |
| Where the ID lives | `GA_ID` in `lib/consent.ts` (`G-L85S7GQELC`). It is a constant, not an env var. |
| Change the ID | Edit `GA_ID`. The privacy page's `_ga_<id>` cookie name and the cookie clean-up on withdrawal follow it. |
| Remove GA | Take `<CookieBanner />` and `<GoogleTag />` out of `app/layout.tsx`, remove the "Cookies and analytics" section and the Google line from `app/privacy/page.tsx` (bring back "sets no cookies"), and update its date. |
| Tag | `components/GoogleTag.tsx`: gtag.js via `next/script` only while analytics is granted. Consent Mode defaults to denied, then updates to granted, then one `config` with `allow_google_signals: false` and `allow_ad_personalization_signals: false`. |
| Page views | No `page_view` is sent by hand. `config` sends the first one (`send_page_view` left at its default, true), and GA4's Enhanced Measurement setting "Page changes based on browser history events" (on by default) counts client-side navigations. Doing both would count every page twice. A re-grant after a withdrawal on the same page only updates consent and never calls `config` again, so it adds no page view. **If someone turns that Enhanced Measurement setting off in GA, client-side page changes stop being counted** (only the first page of each visit would be). |
| Withdrawal | `ConsentControl` on `/privacy/` turns analytics off or on. Off sets consent back to denied and Google's `ga-disable-<id>` flag (no further hits that visit), then expires `_ga` and `_ga_<id>` (`clearGaCookies` in `GoogleTag.tsx`: no domain, then `.<host>` and `.<host without www.>`). It only runs if gtag was started in that page, so a consenting visitor's first render (analytics still off until storage is read) never wipes their cookies. |
| Stacking | Banner z 50: over the ( . ) badge (45) and nav (40), under the booking scrim/panel (60/61) and the intro loader (100). It is hidden while the booking panel is open: `Booking.tsx` sets `data-booking-open` on `<html>` while the panel is open (cleared on close and unmount), and the CSS keys off that, so it works without `:has()`; an `html:has(.panel)` rule is kept too. On phones (≤760px) the badge moves up by `--consent-h`, the banner's `offsetHeight` plus its CSS `bottom` (neither is moved by the `cookie-rise` transform), so it stays above the sheet. |
| Contrast | Paper text on a 72% ink wash over paper (the worst case) measures 6.31:1; the 78% notes 4.59:1. |
| Not in it | No marketing tags (Meta, TikTok, Google Ads). Google Signals and ad personalisation are switched off in the `config` call, which backs the privacy page's sentence about them. No CSP or security headers exist on this site, so none were added. |

### Testing
- `npm test`: `tests/consent.test.ts` (store: read, write, bad record, blocked storage, ×), `tests/cookieBanner.test.tsx` (banner and withdrawal control, jsdom), `tests/googleTag.test.tsx` (nothing without consent, the tag with it, one `config` with signals off and no hand-sent `page_view`, withdrawal and cookie expiry), `tests/booking.test.tsx` (`data-booking-open`), `tests/privacy.test.ts` (no "sets no cookies" claim left; US transfer, 14-month retention, cookie removal stated).
- By hand: in a private window, check DevTools → Network for no `googletagmanager.com` request before Accept; after Accept, `gtag/js?id=G-L85S7GQELC` loads and `_ga` cookies appear; GA4 Realtime shows the visit, and one page view per client navigation (not two). Turning analytics off on `/privacy/` removes the `_ga` cookies. Decline and the × leave no request and no cookie. Clear `belly-consent-v1` in localStorage to see the banner again.
