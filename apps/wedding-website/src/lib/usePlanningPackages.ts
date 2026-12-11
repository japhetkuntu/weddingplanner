import { useMemo } from "react";
import { useMarketingPage } from "@/lib/useMarketingPage";
import { PLANNING_PACKAGES, type MarketingMedia } from "@/content/marketing";
import { pick, pickList, toMarketingMedia } from "@/content/mergeMarketing";
import { getContentBlock, type MarketingCategoriesDto, type MarketingPackageLabelsDto, type MarketingPageDto } from "@/lib/marketingApi";
import type { PackageItem } from "@/components/marketing/PackageShowcase";

export interface PackageLabels {
  startingFromLabel: string;
  moreLabel: string;
  backgroundTitle: string;
  includedTitle: string;
  ctaTitle: string;
  ctaLabel: string;
  allPackagesLabel: string;
}

export const DEFAULT_PACKAGE_LABELS: PackageLabels = {
  startingFromLabel: "Starting from",
  moreLabel: "More",
  backgroundTitle: "Background information",
  includedTitle: "What's included",
  ctaTitle: "Ready to begin?",
  ctaLabel: "Inquire for availability",
  allPackagesLabel: "All packages",
};

function toPackages(data: MarketingPageDto | null): PackageItem[] {
  return pickList(getContentBlock<MarketingCategoriesDto>(data, "categories")?.items, PLANNING_PACKAGES.categories as PackageItem[], (item) => ({
    name: item.name ?? "",
    summary: item.summary ?? "",
    background: item.background ?? "",
    priceRange: item.priceRange ?? "",
    priceMin: item.priceMin ?? undefined,
    currency: item.currency ?? undefined,
    media: (item.image ? toMarketingMedia(item.image) : { label: "", focalPoint: "center" }) as MarketingMedia,
    banner: item.banner ? toMarketingMedia(item.banner) : undefined,
    sections: (item.sections ?? []).map((s) => ({
      title: s.title ?? "",
      cards: (s.cards ?? []).map((c) => ({ title: c.title ?? "", bullets: c.bullets ?? [] })),
    })),
    groups: (item.groups ?? []).map((g) => ({ title: g.title ?? "", bullets: g.bullets ?? [] })),
  }));
}

function toLabels(data: MarketingPageDto | null): PackageLabels {
  const l = getContentBlock<MarketingPackageLabelsDto>(data, "package-labels");
  const d = DEFAULT_PACKAGE_LABELS;
  return {
    startingFromLabel: pick(l?.startingFromLabel, d.startingFromLabel),
    moreLabel: pick(l?.moreLabel, d.moreLabel),
    backgroundTitle: pick(l?.backgroundTitle, d.backgroundTitle),
    includedTitle: pick(l?.includedTitle, d.includedTitle),
    ctaTitle: pick(l?.ctaTitle, d.ctaTitle),
    ctaLabel: pick(l?.ctaLabel, d.ctaLabel),
    allPackagesLabel: pick(l?.allPackagesLabel, d.allPackagesLabel),
  };
}

/** The package list (static copy, replaced wholesale once the admin has saved any) plus the shared
 * wording — used by the packages listing page and each package's own page so both always agree. */
export function usePlanningPackages() {
  const data = useMarketingPage("our-planning-packages");
  const categories = useMemo(() => toPackages(data), [data]);
  const labels = useMemo(() => toLabels(data), [data]);
  return { categories, labels, loaded: data !== null };
}

/** The same packages and wording, computed directly from a loaded page (no hook) — the server
 * render uses it to look a package up before rendering. */
export function planningPackagesFor(data: MarketingPageDto | null) {
  return { categories: toPackages(data), labels: toLabels(data) };
}
