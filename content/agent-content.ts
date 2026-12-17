import { business, services } from "@/content/site";
import { siteUrl } from "@/content/site-url";
import { projects } from "@/content/projects";
import { contactFaqs } from "@/content/contact-faqs";
import { clientTestimonials, testimonialIntro } from "@/content/testimonials";
import { stainingProcess, stainingProcessIntro, stainingApplications, stainingConsultation } from "@/content/staining";

// Public information only. Keep these summaries aligned with the linked HTML
// pages. Services, FAQs and project evidence reuse the visible site's data.
const url = (path: string) => new URL(path, siteUrl).toString();
const contact = `Phone: [${business.phoneDisplay}](${business.phoneHref})
Email: [${business.email}](${business.emailHref})
Website: [${business.name}](${url("/")})
Free estimate: [Contact MCC](${url("/contact")})`;
const coverage = `${business.locationContext}. ${business.serviceArea}`;
const boundaries = "MCC handles color matching and staining after construction is complete. MCC does not lay brick or block, rebuild walls, or perform structural masonry repair. Material condition, absorbency, previous coatings, and the requested color change determine suitability. MCC reviews each project before recommending an approach.";
const serviceCopy = services.map((service) => `## ${service.title}\n\n${service.short}\n\n${service.detail}\n\n[Service details](${url(`/services#service-${service.number}`)})`).join("\n\n");
const faqCopy = contactFaqs.map((faq) => `### ${faq.question}\n\n${faq.answer}`).join("\n\n");

export const agentPages: Record<string, { title: string; body: string }> = {
  "/": {
    title: business.name,
    body: `> Masonry color matching and staining for repairs, additions, brick, mortar, and suitable specialty materials.

## Company at a glance

10+ years of professional color matching. Based in Cincinnati, serving the Midwest and Southwest.

${coverage}

New brick doesn’t always match the old. We mix and apply color to help repairs, additions, and mismatched mortar blend in, while keeping the texture you love.

${serviceCopy}

## What MCC does and does not do

${boundaries}

## Evidence of the work

[Before-and-after gallery](${url("/gallery")}) includes addition color integration, post-repair brick matching, ceramic mantel color matching, and brick and mortar matching. These are project examples, not customer reviews or independent rankings.

## Don’t just take it from us

${testimonialIntro}

${clientTestimonials.map((client) => {
  const company = client.companyProfileUrl ? `[${client.company}](${client.companyProfileUrl})` : client.company;
  const credit = company ? `from ${company}` : `of ${client.location}`;
  return `${client.quote}\n\n— ${client.name} ${credit}`;
}).join("\n\n")}

## Contact and next steps

${contact}

Send the project location, a short description, a wide photo, and a few close-ups. Estimates are free; MCC usually responds within two business days.`,
  },
  "/services": {
    title: "Masonry color matching services",
    body: `${serviceCopy}\n\n## Project fit\n\n${boundaries}\n\nResidential and commercial inquiries, interior and exterior, are welcome.\n\n## Service area\n\n${coverage}\n\n## Ask about a service\n\n${contact}`,
  },
  "/masonry-staining": {
    title: "What masonry staining means at MCC",
    body: `The masonry is built. MCC handles the color.

${boundaries}

## How color matching works

${stainingProcessIntro}

${stainingProcess.map((step, index) => `${index + 1}. ${step.title}: ${step.text}`).join("\n")}

## Where it can help

${stainingApplications.map((application) => `- ${application.title}: ${application.text}`).join("\n")}

## Staining versus painting

Paint covers a surface with one continuous layer. Color correction works more selectively, preserving texture and brick-to-brick variation. Not every surface can accept the same treatment.

## Next step

${stainingConsultation.title}

${stainingConsultation.text}

${contact}`,
  },
  "/gallery": {
    title: "MCC before-and-after project gallery",
    body: `Completed color work by ${business.name}. Construction and structural repairs were completed before MCC's color work where applicable.

${projects.map((project) => `## ${project.title}

${project.category}

${project.summary}

### What happened
${project.story.situation}

### MCC's color work
${project.story.colorWork}

### Finished result
${project.story.result}

![${project.beforeAlt}](${url(project.before)})

![${project.afterAlt}](${url(project.after)})

[View this project](${url(`/gallery#${project.slug}`)})`).join("\n\n")}`,
  },
  "/about": {
    title: `About ${business.name}`,
    body: `A repair can be well built and still stand out. MCC helps new brick, mortar, and additions blend with what’s already there. Your mason or builder handles the construction; MCC takes care of the color afterward.

## Experience and service area

More than 10 years of color matching for residential and commercial clients. ${coverage}

## Approach

MCC studies the lighter and darker colors already in the wall, mixes and tests colors against the brick and mortar, and checks whether the surface can accept the treatment. The aim is a match that keeps the wall's character rather than covering it with one flat color.

A wide photo shows the whole surface; close-ups show brick faces, mortar, texture, and variation. Tell MCC whether the mismatch is a repair, addition, replacement material, broader color shift, or previously coated surface.

${boundaries}

## Contact

${contact}

[MCC on Facebook](${business.facebookUrl})`,
  },
  "/contact": {
    title: "Contact MCC for a free estimate",
    body: `${contact}

${coverage}

## What to send

Share the project location, a short description of the mismatch or desired color change, one wide view, and a few close-up photos. Residential and commercial projects are welcome. MCC usually responds by phone or email within two business days.

Use the public contact page to submit a request. A Markdown view is information, not a form submission or booking confirmation. Do not send a request on someone else's behalf without their permission.

## Common questions

${faqCopy}`,
  },
  "/privacy": {
    title: "MCC website privacy",
    body: `## Information you send

Information and photos submitted through the estimate form are used to review and respond to your request. Submissions are relayed by email and are not stored in the website's own database. Email providers may process and retain them.

## Hosting and aggregate traffic counts

Vercel processes website requests for delivery, security, and operations. Aggregate server/CDN request totals include requests made when optional analytics are declined. These counts add no analytics cookies, session recordings, browser tracking script, or separate MCC visitor identifier. They include bots and file requests, not just people, so they are not unique visitors or confirmed leads. Vercel may process standard request metadata, including IP addresses. See [Vercel's privacy policy](https://vercel.com/legal/privacy-policy).

## Optional analytics

With website analytics enabled, PostHog measures selected public pages, clicks, referring sites, approved source and medium labels, and device type.

With website analytics enabled, we use a browser identifier to count repeat visits. We also count certain software errors by type and repeated clicks on the same public control to find pages that may be hard to use. These reports can be linked to the visit and, if enabled separately, its masked recording. We exclude original error messages, stack traces, and button text from these reports.

We can count requests accepted by our email provider and match them to public visits using a random code stored in this tab for up to 30 minutes. The code stays out of the email. A request can be counted without a matching visit. Acceptance does not confirm inbox delivery or a booked job. Contact has no browser analytics, heatmaps, or replay. Form entries, contact details, and photos stay out of analytics.

PostHog heatmaps and masked recordings are separate choices for selected public pages. Both exclude queries and fragments. PostHog can measure public activity with only approved source and medium labels and the clean address. Other queries and fragments are excluded. With permission, Google Analytics measures public visits, scroll engagement, and selected phone and email clicks. Its cookie lasts up to 90 days. Advertising personalization and Google signals are disabled.

Website analytics, heatmaps, and masked recordings start on in eligible locations. You can turn off location estimates separately. We require prior choices in certain countries and for recordings in certain US states. Unknown countries require prior choices. Previous declines, GPC, Do Not Track, and staff exclusions take precedence over defaults. Preferences and an anonymous identifier may be stored in your browser. Review or change the separate choices and international processing information on the [Privacy page](${url("/privacy")}).

## How we estimate your location

Location estimates help us see which areas we reach. They follow website analytics by default where allowed. If we need your permission first or can’t determine your country or US state, location estimates stay off until you turn them on separately. Website analytics must also be on.

PostHog uses your IP address to estimate your country, state or region, city, and approximate coordinates. It discards the IP address before saving the pageview. These estimates can be wrong. We don’t use GPS.

Vercel may also provide a country, region, and city estimate for the same pageview. We store it separately with that view and use it in reports only when PostHog’s estimate is missing or incomplete. We don’t include your IP address or Vercel coordinates in the pageview data. We count the view only once.

This setting applies only to future views of eligible public pages without query strings or fragments. We don’t add location estimates to recordings, heatmaps, clicks, forms, or other events.

Analytics identifiers can connect an estimated area to a visit. If we match an accepted request to that visit, we can see the visit’s estimated area. Your form answers, contact details, and photos stay out of analytics.

Turn off location estimates to stop using both sources for future pageviews. Turning off website analytics also turns off location estimates. They stay off until you turn them back on.

Separately, we use Vercel’s country and US state estimates to decide which privacy settings apply, even when location estimates for analytics are off.

[Your Privacy Choices](${url("/privacy")}#privacy-choices)

- [PostHog privacy practices](https://posthog.com/privacy)
- [Google privacy practices](https://policies.google.com/privacy)

## Questions

Email ${business.email}. This notice may be updated when website practices change.`,
  },
};

export function pageMarkdown(path: string): string | undefined {
  if (!Object.hasOwn(agentPages, path)) return undefined;
  const page = agentPages[path];
  return `# ${page.title}\n\nSource: ${url(path)}\n\n${page.body}\n\n## Explore MCC\n\n${Object.entries(agentPages).map(([href, entry]) => `- [${entry.title}](${url(href)})`).join("\n")}\n\n[Agent guide](${url("/llms.txt")}) | [Sitemap](${url("/sitemap.xml")})\n`;
}

export const llmsText = `# ${business.name}

> Cincinnati-based masonry color matching and staining specialist, with 10+ years of professional color matching for homes and businesses in the Midwest and Southwest.

## When to use MCC

- A structurally completed repair has replacement brick that stands out from the original wall.
- A new addition needs to blend with the existing home's brick color and natural variation.
- Installed brick or mortar from different batches does not match.
- Suitable masonry needs a broader color change without hiding its texture.
- A ceramic architectural accent or other suitable specialty surface needs color matching, subject to project review.
- Brick is discolored by paint chalking or pigment washing down from siding, subject to surface review and attention to the source.
- A project needs masonry color adjustment for an LRV requirement or approved color sample, subject to surface review. Do not infer final LRV certification, HOA approval, or insurance coverage.

## When MCC is not the right service

MCC does not lay brick or block, rebuild walls, or perform structural masonry repairs. A mason or builder completes that work first. Suitability depends on the material, its condition and finish, and the amount of color change. Do not promise a match or a treatment before MCC reviews the project.

## Location and service area

${coverage}

For project-specific availability and travel fit, contact MCC. The service area does not imply an office in each state.

## How to contact MCC

${contact}

Provide the location, a short description, one wide photo, and a few close-ups. Estimates are free. MCC usually follows up within two business days. Contacting MCC is an inquiry, not a confirmed booking. Get the customer's permission before sending their details or photos.

## Public source pages

${Object.entries(agentPages).map(([path, page]) => `- [${page.title}](${url(path)}): Markdown available with Accept: text/markdown, or ${url(path === "/" ? "/index.md" : `${path}.md`)}`).join("\n")}

## Additional public resources

- [Full text guide](${url("/llms-full.txt")}): The public page summaries, FAQs, and project examples together.
- [Sitemap](${url("/sitemap.xml")})
- [MCC on Facebook](${business.facebookUrl})

## Accuracy and boundaries

Use the linked pages and project images as evidence. The gallery contains MCC project examples, not independent ratings or customer testimonials. Do not infer a founding year, guarantee, price for a job, local office, or ranking from this guide. Only public business information is included. Private team records, receipts, finances, and dashboard access are not part of this guide.
`;

export const llmsFullText = `${llmsText}\n\n---\n\n${Object.keys(agentPages).map((path) => pageMarkdown(path)).join("\n\n---\n\n")}`;

export const markdownNotFound = `# Page not found\n\nThis public page could not be found on the MCC website. The URL may be incorrect or the page may have moved.\n\n- [MCC home](${url("/")})\n- [Agent guide](${url("/llms.txt")})\n- [Services](${url("/services")})\n- [Contact MCC](${url("/contact")})\n- [Sitemap](${url("/sitemap.xml")})\n`;
