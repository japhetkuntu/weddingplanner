/** Built-in tab title and search description per marketing page, used only for whatever the admin
 * leaves blank in a page's "seo" block. Shared by the browser (usePageSeo) and the server render. */
export const PAGE_SEO: Record<string, { title: string; description: string }> = {
  home: { title: "Ovutor — Thoughtfully planned. Beautifully celebrated.", description: "A boutique studio designing intimate, unforgettable weddings." },
  "what-we-do": { title: "What We Do — Ovutor", description: "The studio behind your wedding day." },
  "our-planning-packages": { title: "Our Planning Packages — Ovutor", description: "Destination weddings, designed with intention." },
  "our-approach": { title: "Our Approach — Ovutor", description: "A process built around you." },
  "our-journal": { title: "Our Journal — Ovutor", description: "Real weddings, destination guides and planning advice." },
  "connect-with-us": { title: "Connect with Us — Ovutor", description: "Tell us about your wedding and we'll be in touch." },
};

/** The one public host for the site — canonical links always point here, never at www. */
export function canonicalOrigin(origin: string): string {
  return origin.replace("://www.", "://");
}
