import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { parseHTML } from "linkedom";
import App from "./App";
import { JOURNAL_POSTS } from "@/content/marketing";
import { mergeJournalPosts, pick } from "@/content/mergeMarketing";
import { getContentBlock, seedMarketingPages, type MarketingHeroDto, type MarketingPageDto, type MarketingPostsDto, type MarketingSeoDto } from "@/lib/marketingApi";
import { marketingSlugFor } from "@/lib/pageSlugs";
import { packageSlug } from "@/lib/packageSlug";
import { setHtmlParser } from "@/lib/richText";
import { PAGE_SEO, canonicalOrigin } from "@/lib/seo";
import { planningPackagesFor } from "@/lib/usePlanningPackages";

// Admin rich text is sanitised with a DOM parser; on the server that's linkedom instead of the browser's.
setHtmlParser((html) => parseHTML(html).document as unknown as Document);

const FRESH_MS = 15_000;
const TIMEOUT_MS = 4_000;
const apiCache = new Map<string, { at: number; data: MarketingPageDto }>();

/** One page's content from the API, shared between requests for a few seconds. If the API can't be
 * reached, the last copy it gave us (however old) is still the real content, so it's used instead. */
async function fetchPage(apiBase: string, slug: string): Promise<MarketingPageDto> {
  const hit = apiCache.get(slug);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.data;
  try {
    const res = await fetch(`${apiBase}/api/public/marketing/pages/${slug}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = (await res.json()) as { code: number; data: MarketingPageDto | null };
    if (!res.ok || body.code >= 400 || !body.data) throw new Error(`API answered ${res.status}`);
    apiCache.set(slug, { at: Date.now(), data: body.data });
    return body.data;
  } catch (err) {
    if (hit) return hit.data;
    throw err;
  }
}

export interface RenderResult {
  status: number;
  /** Server-rendered page markup for #root — empty when the browser should render the page itself. */
  html: string;
  /** Tags for <head>: title, description, canonical, social preview. */
  head: string;
  /** The content the page was rendered from, handed to the browser so it picks up the same page. */
  state: Record<string, MarketingPageDto> | null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function headTags(o: { title: string; description: string; url: string; image?: string }): string {
  const tags = [
    `<title>${esc(o.title)}</title>`,
    `<link rel="canonical" href="${esc(o.url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Ovutor" />`,
    `<meta property="og:title" content="${esc(o.title)}" />`,
    `<meta property="og:url" content="${esc(o.url)}" />`,
    `<meta name="twitter:card" content="${o.image ? "summary_large_image" : "summary"}" />`,
  ];
  if (o.description) {
    tags.push(`<meta name="description" content="${esc(o.description)}" />`, `<meta property="og:description" content="${esc(o.description)}" />`);
  }
  if (o.image) tags.push(`<meta property="og:image" content="${esc(o.image)}" />`);
  return tags.join("\n    ");
}

/** Renders one request. Marketing pages come back fully rendered with their live content; anything
 * else (a couple's own site) — or a marketing page while the API is unreachable — comes back empty,
 * and the browser renders it, showing the loader and retrying rather than any placeholder copy. */
export async function render(url: string, apiBase: string, siteOrigin: string): Promise<RenderResult> {
  const origin = canonicalOrigin(siteOrigin);
  const pathname = new URL(url, origin).pathname;
  const slug = marketingSlugFor(pathname);
  const shell = (status = 200): RenderResult => ({ status, html: "", head: "", state: null });
  if (!slug) return shell();

  let page: MarketingPageDto;
  let studio: MarketingPageDto;
  try {
    [page, studio] = await Promise.all([fetchPage(apiBase, slug), fetchPage(apiBase, "studio")]);
  } catch (err) {
    console.error(`[ssr] content for "${slug}" unavailable, sending the shell:`, err);
    return shell();
  }

  const absolute = (src?: string | null) => (src ? new URL(src, origin).href : undefined);
  const seo = getContentBlock<MarketingSeoDto>(page, "seo");
  const fallback = PAGE_SEO[slug] ?? { title: "Ovutor", description: "" };
  let title = pick(seo?.title, fallback.title);
  let description = pick(seo?.description, fallback.description);
  let image = absolute(getContentBlock<MarketingHeroDto>(page, "hero")?.media?.find((m) => m.url)?.url);

  // A post's or package's own page: its own title/description, and a real 404 when it doesn't exist.
  const detail = pathname.match(/^\/(our-journal|our-planning-packages)\/([^/]+)\/?$/);
  if (detail) {
    const key = decodeURIComponent(detail[2]);
    if (detail[1] === "our-journal") {
      const post = mergeJournalPosts(getContentBlock<MarketingPostsDto>(page, "posts")?.items, JOURNAL_POSTS).find((p) => p.slug === key);
      if (!post) return shell(404);
      title = `${post.title} — Ovutor`;
      description = clip(plain(post.excerpt)) || description;
      image = absolute(post.media?.src) ?? image;
    } else {
      const pkg = planningPackagesFor(page).categories.find((c) => packageSlug(c.name) === key);
      if (!pkg) return shell(404);
      title = `${pkg.name} — Ovutor`;
      description = clip(plain(pkg.summary ?? "")) || description;
      image = absolute(pkg.banner?.src ?? pkg.media?.src) ?? image;
    }
  }

  const state = { [slug]: page, studio };
  seedMarketingPages(state);
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  return { status: 200, html, head: headTags({ title, description, url: `${origin}${pathname}`, image }), state };
}
