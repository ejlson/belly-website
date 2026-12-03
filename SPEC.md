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
10. **Page transitions**: the new page fades up 12px from the paper (700ms, soft ease-out); links to a #section fade without the rise.
11. **Footer**: the large white BELLY slides up as the footer comes into view.
12. **Reduced motion**: Lenis is off, there is no loader, everything is static and visible, and the film shows its poster.

## Done means
- `npm run typecheck`, `npm run lint` and `npm run build` pass. The static export lands in `out/`.
- Each page has been viewed in the browser at desktop and phone widths, with the animations checked.
- The tester agent and the reviewer agent have run.

## Out of scope (v1)
CMS, the blog, the shop/cart, analytics, a Cloudinary image CDN, and deployment itself (still to confirm with the owner).

## Open content items
- Hours conflict on the current site. The footer says Wed–Fri 5–11pm; the reservations page says 5–10pm. The footer hours are used.
- The wine list isn't published as text, so the menu shows a placeholder.
- One press item ("Where Wood-Fire Cooking Meets Filipino Soul") has no publication name.
