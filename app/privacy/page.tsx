import type { Metadata } from "next";
import { ConsentControl } from "@/components/CookieBanner";
import { GA_ID } from "@/lib/consent";
import { companyLine, telHref } from "@/lib/footer";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Belly Bistro handles personal information on this website and when you get in touch.",
};

const updated = "7 December 2026";

/**
 * Plain privacy notice (UK GDPR). Keep it true to what the site actually does: Google Analytics only
 * after the visitor accepts it (lib/consent.ts, components/GoogleTag.tsx), and no other cookies or trackers.
 */
export default function PrivacyPage() {
  const who = companyLine(site.company) ? `${site.company.name} (trading as ${site.name})` : site.name;
  return (
    <section className="pad post-body" style={{ padding: "120px var(--gutter) 160px", maxWidth: "68ch" }}>
      <p className="cap muted" style={{ margin: 0 }}>Last updated {updated}</p>
      <h1 style={{ margin: "16px 0 40px", font: "inherit", fontSize: 36 }}>Privacy</h1>

      <h2 className="post-sub">Who we are</h2>
      <p>
        This website belongs to {who}, {site.address.line1}, {site.address.city} {site.address.postcode}. We are responsible
        for the personal information described here. Questions about it go to{" "}
        <a className="ul" href={`mailto:${site.email}`}>{site.email}</a> or <a className="ul" href={telHref(site.phone)}>{site.phone}</a>.
      </p>

      <h2 className="post-sub">What this website collects</h2>
      <p>
        This website has no forms and runs no advertising trackers. If you agree to it, it uses Google Analytics to count
        visits (see <a className="ul" href="#cookies">Cookies and analytics</a> below); if you don&rsquo;t, it sets no
        cookies. The site remembers, only inside your own browser for the current visit, whether you have already seen the
        opening animation.
      </p>
      <p>
        Like any website, the services that deliver it see your IP address and browser details when you visit:
      </p>
      <ul className="post-list">
        <li>Cloudflare hosts the site and keeps short-lived technical logs for security.</li>
        <li>Adobe Fonts supplies the typeface of our wordmark and counts page views for font licensing. Adobe does not use cookies for this.</li>
        <li>Google runs Google Analytics for us, only if you accept analytics cookies.</li>
      </ul>

      <h2 className="post-sub" id="cookies">Cookies and analytics</h2>
      <p>
        <strong>We use Google Analytics, and it only runs if you agree to it.</strong> Nothing is measured and no analytics
        cookie is set until you choose &ldquo;Accept&rdquo; on the cookie banner, tick Analytics under
        &ldquo;Preferences&rdquo; and save, or choose &ldquo;Turn on&rdquo; in the control on this page. If you decline, or close the banner without choosing, the Google Analytics
        script is never loaded, so your browser makes no request to Google.
      </p>
      <p>If you accept, Google Analytics sets two cookies on your device:</p>
      <ul className="post-list">
        <li>
          <strong>_ga</strong> tells one browser from another, so a returning visit is not counted as a new person. It
          expires after 2 years.
        </li>
        <li>
          <strong>{`_ga_${GA_ID.replace(/^G-/, "")}`}</strong> keeps the state of your current visit. It expires after 2 years.
        </li>
      </ul>
      <p>
        We use this to see how many people visit and which pages they read, never to identify you. We have not enabled
        Google Signals, advertising features or remarketing. The site has no forms, so Google Analytics never receives
        your name or email address.
      </p>
      <p>
        Google LLC may process this data in the United States. For visitors in the UK, that transfer is covered by the
        UK&rsquo;s data bridge with the US and by Google&rsquo;s standard contractual clauses. Google Analytics keeps the
        detailed, visitor-level data for no longer than 14 months and then deletes it; after that only totals with no
        individual visitor in them remain in our reports.
      </p>
      <p>
        <strong>Our lawful basis for this is your consent.</strong> You can withdraw it at any time, as easily as you gave
        it, with the control below. Withdrawing stops any further measurement straight away and removes the Google
        Analytics cookies this site has set.
      </p>
      <ConsentControl />
      <p>
        Your choice is kept in your browser&rsquo;s local storage, not in a cookie, and is never sent to us. If you close
        the banner without choosing, the site notes that in this tab, for this visit, so the banner doesn&rsquo;t follow
        you from page to page; it asks again next time.
      </p>

      <h2 className="post-sub">Bookings</h2>
      <p>
        Reservations are made on OpenTable. When you book, OpenTable collects your details and shares them with us so we can
        look after your table. OpenTable&rsquo;s own privacy policy covers what they do with them. We use your booking details
        only to manage your visit and keep them no longer than we need to.
      </p>

      <h2 className="post-sub">When you contact us</h2>
      <p>
        If you email, phone or message us on Instagram, we use what you send only to reply and to deal with your request,
        and we delete it once it is no longer needed. If you tell us about an allergy or dietary need, we use it only so
        the kitchen can cook safely for you on that visit, and we don&rsquo;t keep it afterwards.
      </p>

      <h2 className="post-sub">Your rights</h2>
      <p>
        You can ask us for a copy of the personal information we hold about you, ask us to correct or delete it, or object
        to how we use it. Email <a className="ul" href={`mailto:${site.email}`}>{site.email}</a> and we will reply within
        one month. If you are unhappy with how we have handled your information, you can complain to the Information
        Commissioner&rsquo;s Office at <a className="ul" href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.
      </p>

      <h2 className="post-sub">Changes</h2>
      <p>If we change how we use personal information, we will update this page and the date at the top.</p>
    </section>
  );
}
