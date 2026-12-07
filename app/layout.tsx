import type { Metadata, Viewport } from "next";
import { Newsreader } from "next/font/google";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { BookingProvider } from "@/components/Booking";
import CookieBanner from "@/components/CookieBanner";
import Footer from "@/components/Footer";
import GoogleTag from "@/components/GoogleTag";
import Loader from "@/components/Loader";
import { INTRO_KEY } from "@/lib/intro";
import Nav from "@/components/Nav";
import SmoothScroll from "@/components/SmoothScroll";
import { photo } from "@/lib/photos";
import { site } from "@/lib/site";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.bellylondon.com"),
  title: { default: "Belly Bistro — Kentish Town, London", template: "%s — Belly Bistro" },
  description: site.description,
  openGraph: { title: "Belly Bistro", description: site.description, images: [{ url: photo.shareImage.src, width: photo.shareImage.width, height: photo.shareImage.height }] },
  // Google Search Console ownership for https://www.bellylondon.com/. Keep it: removing it unverifies the property.
  verification: { google: "xqMoQVOXVxIkYCzMpQPGlnvQ04eJxtZuq53_F7Juznk" },
};

export const viewport: Viewport = { themeColor: "#fdfbf6" };

/**
 * Decides before first paint whether the intro plays: once per browser session, never for
 * reduced motion. Runs inline so the loader never flashes for someone who has seen it.
 * On the home page it also sets data-nav-over-hero before first paint (HeroPair keeps it
 * up to date after that), so the nav and the booking badge don't flash their off-hero styles.
 */
const introScript = `(function(){try{var d=document.documentElement;var r=window.matchMedia('(prefers-reduced-motion: reduce)').matches;d.dataset.intro=(r||sessionStorage.getItem('${INTRO_KEY}'))?'done':'play';if(location.pathname==='/'&&window.scrollY<window.innerHeight-36)d.setAttribute('data-nav-over-hero','')}catch(e){document.documentElement.dataset.intro='done'}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={newsreader.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        {/* Adobe Fonts kit: Gertie, the face of the BELLY wordmark (components/Wordmark.tsx). */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
        <link rel="preconnect" href="https://p.typekit.net" />
        <link rel="stylesheet" href="https://use.typekit.net/pev2vne.css" />
        {/* Without JavaScript nothing would ever reveal: show everything and drop the loader. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}.loader{display:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <MotionConfig reducedMotion="user">
          <BookingProvider>
            {/* Inside the provider so it goes inert with the page while the booking panel is open. */}
            <a href="#main" className="sr-only">Skip to content</a>
            <SmoothScroll />
            <Loader />
            <Nav />
            <main id="main">{children}</main>
            <Footer />
          </BookingProvider>
          {/* Outside the provider so the booking panel's inert wrapper doesn't take the banner with it. */}
          <CookieBanner />
          <GoogleTag />
        </MotionConfig>
      </body>
    </html>
  );
}
