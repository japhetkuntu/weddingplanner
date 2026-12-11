import { ApiError } from "@/lib/api";

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

interface ApiEnvelope<T> {
  message: string;
  code: number;
  data: T | null;
}

export interface MarketingImageDto {
  url?: string | null;
  label?: string | null;
  focalPoint?: string | null;
}

export interface MarketingHeroDto {
  eyebrow?: string | null;
  title?: string | null;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaTo?: string | null;
  media?: MarketingImageDto[] | null;
}

/** What We Do's black-and-white statement block. */
export interface MarketingStatementDto {
  heading?: string | null;
  body?: string | null;
  script?: string | null;
}

/** What We Do's 3-row "how we work" flow — a list field, replaced wholesale if the admin has
 * saved any items at all (same rule as hero.media). */
export interface MarketingFlowDto {
  items?: { title?: string | null; body?: string | null; meta?: string | null; image?: MarketingImageDto | null }[] | null;
}

/** A single block of plain text — Our Planning Packages' and Our Approach's intro paragraphs. */
export interface MarketingTextDto {
  title?: string | null;
  text?: string | null;
}

/** A single { image } block — Our Planning Packages' divider photo. */
export interface MarketingImageBlockDto {
  image?: MarketingImageDto | null;
  title?: string | null;
}

/** A heading + body pair — Our Planning Packages' pre-category heading. */
export interface MarketingHeadingBodyDto {
  heading?: string | null;
  body?: string | null;
}

/** Our Planning Packages' category list, each with its own bulleted sub-groups. */
export interface MarketingCategoriesDto {
  items?:
    | {
        name?: string | null;
        summary?: string | null;
        priceRange?: string | null;
        priceMin?: number | null;
        currency?: string | null;
        image?: MarketingImageDto | null;
        banner?: MarketingImageDto | null;
        background?: string | null;
        /** Package page: titled sections (Design, Planning, ...), each a row of tick-list cards. */
        sections?: { title?: string | null; cards?: { title?: string | null; bullets?: string[] | null }[] | null }[] | null;
        /** Older shape — a flat list of cards, shown as one untitled section when `sections` is empty. */
        groups?: { title?: string | null; bullets?: string[] | null }[] | null;
      }[]
    | null;
}

/** Editable wording shared by the packages listing and every package's own page. */
export interface MarketingPackageLabelsDto {
  startingFromLabel?: string | null;
  moreLabel?: string | null;
  backgroundTitle?: string | null;
  includedTitle?: string | null;
  ctaTitle?: string | null;
  ctaLabel?: string | null;
  allPackagesLabel?: string | null;
}

/** Our Approach's 4-step list. */
export interface MarketingStepsDto {
  items?: { title?: string | null; body?: string | null; image?: MarketingImageDto | null }[] | null;
}

/** Our Journal's entire post list, photo galleries included. */
export interface MarketingPostsDto {
  items?:
    | {
        slug?: string | null;
        title?: string | null;
        location?: string | null;
        excerpt?: string | null;
        date?: string | null;
        category?: string | null;
        media?: MarketingImageDto | null;
        body?: string[] | null;
        blocks?: { heading?: string | null; text?: string | null; image?: MarketingImageDto | null }[] | null;
        photos?: MarketingImageDto[] | null;
      }[]
    | null;
}

/** Header navigation (also reused by the footer) and the Log in button. */
export interface MarketingNavigationDto {
  links?: { label?: string | null; to?: string | null }[] | null;
  loginLabel?: string | null;
  loginUrl?: string | null;
}

/** Interface wording shared across pages; every key is optional. */
export type MarketingSiteLabelsDto = Partial<Record<
  | "readStory" | "numberPrefix" | "backToJournal" | "noPosts" | "enquiryHeading" | "name" | "email" | "weddingDate"
  | "location" | "guests" | "budget" | "message" | "send" | "sending" | "success" | "error",
  string | null
>>;

/** A page's browser tab title and search description. */
export interface MarketingSeoDto {
  title?: string | null;
  description?: string | null;
}

/** Connect with Us: the contact details in the top section. */
export interface MarketingContactDetailsDto {
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  hours?: string | null;
}

/** A free-standing section: heading, rich body and an optional image. */
export interface MarketingFeatureDto {
  /** True when the admin has switched the section off. */
  hidden?: boolean | null;
  heading?: string | null;
  body?: string | null;
  image?: MarketingImageDto | null;
}

/** Our Approach's process diagram: an uploaded picture, or circle labels as the fallback. */
export interface MarketingDiagramDto {
  image?: MarketingImageDto | null;
  items?: string[] | null;
}

/** Editable journal category tabs. */
export interface MarketingJournalCategoriesDto {
  items?: string[] | null;
}

/** Connect with Us's intro paragraphs and the note above the enquiry form. */
export interface MarketingParagraphsDto {
  paragraphs?: string[] | null;
  formNote?: string | null;
}

/** The studio's social links — lives under the page-independent "studio" slug rather than any
 * one real page, since the same handle is shown in the nav and footer on every page. */
export interface MarketingSocialDto {
  instagram?: string | null;
  email?: string | null;
  location?: string | null;
  tagline?: string | null;
}

export interface SubmitEnquiryPayload {
  name: string;
  email: string;
  weddingDate?: string;
  location?: string;
  guestCount?: number;
  budget?: string;
  message?: string;
  groomName?: string;
  contactingFrom?: string;
  isIntimate?: boolean;
  wantsConsultation?: boolean;
  consultationAt?: string;
}

export interface MarketingSectionDto {
  id: string;
  type: string;
  heading?: string | null;
  body?: string | null;
  image?: MarketingImageDto | null;
  layout: "text-only" | "image-left" | "image-right" | "image-full";
  background?: "gold" | "light-gold" | "pink" | "cream" | "white" | null;
  align?: "left" | "center" | null;
  width?: "narrow" | "medium" | "wide" | "full" | null;
  imageRatio?: "landscape" | "portrait" | "square" | null;
  columns?: number | null;
  buttonLabel?: string | null;
  buttonUrl?: string | null;
  gallery?: MarketingImageDto[] | null;
}

export interface MarketingPageDto {
  /** Every named fixed-content block saved for this page, keyed the same way the admin editor
   * names them ("hero", "statement", "categories", ...). Pull a typed slice out with
   * `getContentBlock`. A key with nothing saved for it simply isn't present. */
  content: Record<string, unknown>;
  sections: MarketingSectionDto[];
}

/** Type-asserts one named block out of a fetched page's `content` dictionary — `null` when the
 * admin hasn't saved anything for that key yet, which every merge helper in mergeMarketing.ts
 * already treats the same as "fall back to static". */
export function getContentBlock<T>(page: MarketingPageDto | null, key: string): T | null {
  return (page?.content[key] as T | undefined) ?? null;
}

/** Studio-authored content for one marketing page — the Ovutor studio's own site, not a couple's.
 * Never throws for "nothing admin-authored yet" (the backend returns an empty/null shape, which is
 * a normal state); throws only on a genuine network/server failure, which callers should treat the
 * same way as "nothing admin-authored" — fall back to static content, never break the page. */
const PAGE_CACHE_MS = 30_000;
const pageCache = new Map<string, { at: number; promise: Promise<MarketingPageDto>; data?: MarketingPageDto }>();

/** Several components on one page (nav, footer, the page itself, its SEO) ask for the same slug, so
 * they share one network call; a loaded page is reused for a short while after it arrives (counted
 * from when it settled, so PageGate's load and the page's own mount always hit the same response).
 * `cache: "no-store"` keeps the browser's HTTP cache out of it, so a refresh always gets fresh copy. */
export function getMarketingPage(pageSlug: string): Promise<MarketingPageDto> {
  const hit = pageCache.get(pageSlug);
  if (hit && Date.now() - hit.at < PAGE_CACHE_MS) return hit.promise;
  const entry: { at: number; promise: Promise<MarketingPageDto>; data?: MarketingPageDto } = {
    at: Number.POSITIVE_INFINITY, // in flight: always reuse
    promise: (async () => {
      const res = await fetch(`${BASE_URL}/api/public/marketing/pages/${pageSlug}`, { cache: "no-store" });
      const body: ApiEnvelope<MarketingPageDto> = await res.json();
      if (!res.ok || body.code >= 400 || !body.data) throw new ApiError(body.message, body.code);
      return body.data;
    })(),
  };
  entry.promise.then(
    (data) => {
      entry.data = data;
      entry.at = Date.now();
    },
    () => {
      if (pageCache.get(pageSlug) === entry) pageCache.delete(pageSlug);
    },
  );
  pageCache.set(pageSlug, entry);
  return entry.promise;
}

/** Puts already-fetched pages into the cache — the server does this before rendering, and the
 * browser does it with the copy the server embedded in the HTML, so both render the same content. */
export function seedMarketingPages(pages: Record<string, MarketingPageDto>) {
  for (const [slug, data] of Object.entries(pages)) {
    pageCache.set(slug, { at: Date.now(), promise: Promise.resolve(data), data });
  }
}

/** The already-loaded copy of a page, if there is one — lets components start from real content on
 * their first render instead of the built-in defaults. */
export function peekMarketingPage(pageSlug: string): MarketingPageDto | null {
  return pageCache.get(pageSlug)?.data ?? null;
}

/** Sends a "Connect with Us" form submission to the studio — it shows up in the Admin Portal's
 * Enquiries list. Throws on validation/network failure so the form can show an error instead of
 * the fake "sent" confirmation. */
export async function submitEnquiry(payload: SubmitEnquiryPayload): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/public/marketing/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body: ApiEnvelope<object> = await res.json();
  if (!res.ok || body.code >= 400) throw new ApiError(body.message, body.code);
}
