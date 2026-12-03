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
9. **Custom cursor**: a small red dot that grows to a ring over links (fine pointers only, hidden on touch).
10. **Page transitions**: the new page fades up 12px from the paper (700ms, soft ease-out).
11. **Footer**: the large white BELLY slides up as the footer comes into view.
12. **Reduced motion**: Lenis is off, there is no loader, everything is static and visible, and the film shows its poster.

## Done means
- `npm run typecheck`, `npm run lint` and `npm run build` pass. The static export lands in `out/`.
- Each page has been viewed in the browser at desktop and phone widths, with the animations checked.
- The tester agent and the reviewer agent have run.

## Out of scope (v1)
CMS, the shop/cart, analytics, a Cloudinary image CDN, and deployment itself (still to confirm with the owner).

## Open content items
- Hours conflict on the current site. The footer says Wed–Fri 5–11pm; the reservations page says 5–10pm. The footer hours are used.
- The wine list isn't published as text, so the menu shows a placeholder.
- One press item ("Where Wood-Fire Cooking Meets Filipino Soul") has no publication name.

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

## Menu from the CMS, added 3 Dec 2026
The food and drinks menus moved into the shared Sanity CMS (Studio: Menus → Belly menus), as BUNSO, Café Mama, Bintang and Guanabana did before.

| Area | Decision |
|---|---|
| Documents | `menu-belly-food` (Small plates, Large plates, Sides) and `menu-belly-drinks` (Cocktails, Beer, Without alcohol). Fixed ids; editors change what is on a menu, not which menus exist. Moved in by the Studio's `migration/import-belly.mjs`. |
| Pull | `scripts/pull-cms.mjs` also writes `lib/menu.snapshot.json` (committed). It fails the build if either menu is missing or malformed. Dishes ticked "Hide for now" are left out. |
| Adapter | `lib/menu.ts` turns the snapshot into `food` and `drinks` sections. Prices: one figure, or empty for a market price ("see the board"). Marks: the Studio's Vegetarian → (V), Vegan → (VG). |
| Page | The section links come from the food headings; anchors are made from the heading (`#small-plates`, `#large-plates`, `#sides`), kept unique and never `#drinks` or `#wine`. The first drinks section leads; the rest sit two across. |
| Stays in code | The photos, the wine paragraph (no published wine list), and the allergen and service-charge note. |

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
