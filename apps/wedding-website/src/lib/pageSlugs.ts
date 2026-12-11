/** Marketing routes and the content page each one is built from. Anything not listed (a couple's
 * own wedding site) isn't a marketing page. */
const PAGE_SLUGS: [prefix: string, slug: string][] = [
  ["/what-we-do", "what-we-do"],
  ["/our-planning-packages", "our-planning-packages"],
  ["/our-approach", "our-approach"],
  ["/our-journal", "our-journal"],
  ["/connect-with-us", "connect-with-us"],
];

export function marketingSlugFor(pathname: string): string | null {
  if (pathname === "/") return "home";
  return PAGE_SLUGS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] ?? null;
}
