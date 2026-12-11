import { useEffect, useState } from "react";
import { NAV_LINKS, STUDIO } from "@/content/marketing";
import { pick } from "@/content/mergeMarketing";
import { PAGE_SEO, canonicalOrigin } from "@/lib/seo";
import { getContentBlock, getMarketingPage, peekMarketingPage, type MarketingPageDto, type MarketingNavigationDto, type MarketingSiteLabelsDto, type MarketingSocialDto, type MarketingSeoDto } from "@/lib/marketingApi";

export interface SiteLabels {
  readStory: string;
  numberPrefix: string;
  backToJournal: string;
  noPosts: string;
  enquiryHeading: string;
  name: string;
  email: string;
  weddingDate: string;
  location: string;
  guests: string;
  budget: string;
  message: string;
  send: string;
  sending: string;
  success: string;
  error: string;
}

export const DEFAULT_LABELS: SiteLabels = {
  readStory: "Read the story",
  numberPrefix: "No.",
  backToJournal: "Back to Our Journal",
  noPosts: "No posts in this category yet.",
  enquiryHeading: "Enquiry Form",
  name: "Name*",
  email: "Email*",
  weddingDate: "Wedding date",
  location: "Wedding location",
  guests: "Number of guests",
  budget: "Budget",
  message: "Your message",
  send: "Send enquiry",
  sending: "Sending…",
  success: "Thank you — your enquiry has been received. We'll be in touch within a few days.",
  error: "Something went wrong sending your enquiry — please try again, or email us directly.",
};

export interface SiteSettings {
  links: { label: string; to: string }[];
  loginLabel: string;
  loginUrl: string;
  labels: SiteLabels;
  instagram: string;
  email: string;
  location: string;
  tagline: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  links: NAV_LINKS,
  loginLabel: "Log in",
  loginUrl: "https://couples.ovutor.com",
  labels: DEFAULT_LABELS,
  instagram: STUDIO.instagram,
  email: STUDIO.email,
  location: STUDIO.location,
  tagline: STUDIO.tagline,
};

function toSettings(data: MarketingPageDto): SiteSettings {
  const nav = getContentBlock<MarketingNavigationDto>(data, "navigation");
  const lab = getContentBlock<MarketingSiteLabelsDto>(data, "labels");
  const social = getContentBlock<MarketingSocialDto>(data, "social");
  const links = (nav?.links ?? []).filter((l) => l.label?.trim() && l.to?.trim()).map((l) => ({ label: l.label as string, to: l.to as string }));
  const labels = { ...DEFAULT_LABELS };
  (Object.keys(DEFAULT_LABELS) as (keyof SiteLabels)[]).forEach((k) => {
    labels[k] = pick((lab as Record<string, string | null | undefined> | null)?.[k], DEFAULT_LABELS[k]);
  });
  return {
    links: links.length ? links : NAV_LINKS,
    loginLabel: pick(nav?.loginLabel, DEFAULT_SETTINGS.loginLabel),
    loginUrl: pick(nav?.loginUrl, DEFAULT_SETTINGS.loginUrl),
    labels,
    instagram: pick(social?.instagram, STUDIO.instagram),
    email: pick(social?.email, STUDIO.email),
    location: pick(social?.location, STUDIO.location),
    tagline: pick(social?.tagline, STUDIO.tagline),
  };
}

/** Site-wide editable settings (navigation, the Log in button, interface wording, studio contact
 * line) — one shared "studio" content page, fetched once and reused by every component. PageGate
 * loads it before any marketing page renders, so this normally starts from the real settings; the
 * built-in defaults only fill fields the admin left blank (or a couple's site, which isn't gated). */
export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(() => {
    const cached = peekMarketingPage("studio");
    return cached ? toSettings(cached) : DEFAULT_SETTINGS;
  });

  useEffect(() => {
    let alive = true;
    getMarketingPage("studio")
      .then((data) => alive && setSettings(toSettings(data)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return settings;
}

/** Sets the browser tab title and search description for a marketing page from its editable "seo"
 * block, falling back to the built-in defaults. The server render writes the same tags into the
 * HTML (see entry-server.tsx), so this only keeps them right during in-app navigation. */
export function usePageSeo(pageSlug: string) {
  useEffect(() => {
    const fallback = PAGE_SEO[pageSlug] ?? { title: "Ovutor", description: "" };
    const apply = (data: MarketingPageDto | null) => {
      const seo = getContentBlock<MarketingSeoDto>(data, "seo");
      document.title = pick(seo?.title, fallback.title);
      setMeta(pick(seo?.description, fallback.description));
    };
    apply(peekMarketingPage(pageSlug));
    setCanonical();
    let alive = true;
    getMarketingPage(pageSlug)
      .then((data) => {
        if (alive) apply(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pageSlug]);
}

/** Points search engines at the one real URL for this page (apex host, no query string), so the
 * www copy and tracking-parameter variants are folded into it rather than indexed separately. */
function setCanonical() {
  const origin = canonicalOrigin(window.location.origin);
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = `${origin}${window.location.pathname}`;
}

function setMeta(description: string) {
  let el = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  if (!description) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.name = "description";
    document.head.appendChild(el);
  }
  el.content = description;
}
