import { pageMetadata } from "@/content/page-metadata";
import { AnalyticsConsentSettings, AnalyticsTestingStatus } from "@/components/analytics-consent";
import { PageIntro } from "@/components/page-intro";

export const metadata = pageMetadata("/privacy", {
  title: "Privacy",
  description: "How Masonry Color Corrections LLC handles estimate requests, photos, and optional website analytics.",
});

export default function PrivacyPage() {
  return (
    <>
      <PageIntro route="/privacy" title="Privacy">
        <p>How MCC handles information provided through this website.</p>
      </PageIntro>
      <article className="legal-copy shell">
        <h2>Information you send</h2>
        <p>
          Information and photos submitted through the estimate form are used to review and respond
          to your request. Submissions are relayed by email and are not stored in the website’s own
          database. Email providers may process and retain them.
        </p>
        <h2>Hosting and aggregate traffic counts</h2>
        <p>
          Our hosting provider, Vercel, processes requests to deliver and protect this website.
          We can view aggregate server/CDN request totals, including requests made when optional
          analytics are declined. These counts do not add analytics cookies, session recordings,
          or a browser tracking script. They include automated traffic and requests for images
          and other files, so they are not counts of individual people or confirmed leads.
        </p>
        <p>
          The hosting provider may process standard request information, including IP addresses,
          for delivery, security, and operations. We do not add a separate visitor identifier or
          customer-information database for these aggregate counts. See Vercel’s{" "}
          <a href="https://vercel.com/legal/privacy-policy" rel="noreferrer" target="_blank">privacy policy</a>.
        </p>
        <h2>Optional analytics</h2>
        <p>
          With website analytics on, MCC uses PostHog to see how visitors find our public pages and
          which links they use. Reports can include a referring site, an approved campaign source
          and medium, and device type.
        </p>
        <p>
          We use a browser identifier to count repeat visits.
          We also count certain software errors by type and repeated clicks on the same public
          control to find pages that may be hard to use. These reports can be linked to the
          visit and, if enabled separately, its masked recording. We exclude original error messages,
          stack traces, and button text from these reports.
        </p>
        <p>
          With website analytics enabled, this tab can store a random code for up to 30 minutes.
          If our email provider accepts a request, our server can count that acceptance and use the
          code to connect it to a public visit. We count requests even if there is no matching visit
          when measurement is allowed. The code is not included in the email. An acceptance does
          not confirm delivery to an inbox or a booked job.
        </p>
        <p>
          We keep form entries, contact details, and uploaded photos out of analytics. The Contact
          page has no browser analytics, heatmaps, or replay. On selected public pages, PostHog can
          record heatmaps and masked sessions under their separate settings. Only approved public
          text and layout are readable. Pages with query parameters or fragments are excluded from
          recordings and heatmaps. For public pages with only an approved source and medium, PostHog
          can measure activity using those labels and the clean page address. Other queries and
          fragments are excluded. We do not collect console logs or network request data.
          Your choices and an anonymous site identifier may be stored in your browser. See PostHog’s{" "}
          <a href="https://posthog.com/privacy" rel="noreferrer" target="_blank">
            privacy practices
          </a>
          .
        </p>
        <p>
          Website analytics, heatmaps, and masked recordings start on for eligible public browsing.
          In locations covered by our prior-choice policy, each stays off until you enable it.
          You can turn off location estimates separately.
          Recordings also require an opt-in in states covered by our stricter recording policy, or when a US state is unknown.
          If your country is unknown, all optional collection stays off until you choose to enable it.
          You can change each setting below. A previous decline,
          Global Privacy Control, Do Not Track, and staff testing exclusions take precedence over defaults.
        </p>
        <p>
          Changes apply immediately in this browser, including its other open tabs. They stop future
          collection. Changing a browser preference does not erase information already sent.
        </p>
        <p>
          When website analytics is enabled, Google Analytics measures public-page visits, scroll
          engagement, and selected links, including phone and email clicks. The contact page and
          its form are excluded from browser analytics. Google Analytics uses
          a browser cookie with a lifetime of up to 90 days. We do not send your form entries,
          contact details, photos, or full URL query strings. Advertising personalization and Google
          signals are disabled. A phone or email click does not mean a conversation or job took place.
          See Google’s <a href="https://policies.google.com/privacy" rel="noreferrer" target="_blank">privacy policy</a>.
        </p>
        <h2 id="location-estimates" tabIndex={-1}>How we estimate your location</h2>
        <p>
          Location estimates help us see which areas we reach. They follow website analytics by
          default where allowed. If we need your permission first or can’t determine your country or
          US state, location estimates stay off until you turn them on separately. Website analytics
          must also be on.
        </p>
        <p>
          PostHog uses your IP address to estimate your country, state or region, city, and
          approximate coordinates. It discards the IP address before saving the pageview. These
          estimates can be wrong. We don’t use GPS.
        </p>
        <p>
          Vercel may also provide a country, region, and city estimate for the same pageview. We store
          it separately with that view and use it in reports only when PostHog’s estimate is missing
          or incomplete. We don’t include your IP address or Vercel coordinates in the pageview data.
          We count the view only once.
        </p>
        <p>
          This setting applies only to future views of eligible public pages without query strings or
          fragments. We don’t add location estimates to recordings, heatmaps, clicks, forms, or other
          events.
        </p>
        <p>
          Analytics identifiers can connect an estimated area to a visit. If we match an accepted
          request to that visit, we can see the visit’s estimated area. Your form answers, contact
          details, and photos stay out of analytics.
        </p>
        <p>
          Turn off location estimates to stop using both sources for future pageviews. Turning off
          website analytics also turns off location estimates. They stay off until you turn them back
          on.
        </p>
        <p>
          Separately, we use Vercel’s country and US state estimates to decide which privacy settings
          apply, even when location estimates for analytics are off.
        </p>
        <h2>Where optional information is processed</h2>
        <p>
          Google Analytics and PostHog may process the selected public-page usage information outside
          your country, including in the United States. Website analytics can include an anonymous
          browser identifier, device information, page visits, and selected clicks. Heatmaps and masked
          recordings are processed by PostHog. The provider privacy links above explain how to contact
          each provider and exercise your rights; you can also contact MCC using the address below.
        </p>
        <p>
          When you turn on a category, you allow its providers to process that information abroad.
          You can use this website without enabling any category and
          withdraw each choice below. For Brazil, MCC uses your consent for these optional tools.
        </p>
        <AnalyticsConsentSettings />
        <h2>Staff and testing</h2>
        <p>Staff and developers can exclude this browser from optional analytics. The setting remains on this browser until you change it.</p>
        <AnalyticsTestingStatus />
        <p><a href="/privacy?mcc_analytics=off">Exclude this browser from analytics</a>{" · "}<a href="/privacy?mcc_analytics=on">Remove this browser’s testing exclusion</a></p>
        <h2>Questions</h2>
        <p>
          Privacy questions can be sent to contact@masonrycolorcorrections.com. This notice may be
          updated when website practices change.
        </p>
      </article>
    </>
  );
}
