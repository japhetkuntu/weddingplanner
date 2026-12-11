import { useMemo } from "react";
import { useMarketingPage } from "@/lib/useMarketingPage";
import { RichText } from "@/components/RichText";
import { usePageSeo } from "@/lib/siteSettings";
import { Link } from "react-router-dom";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { HeroMedia } from "@/components/marketing/HeroMedia";
import { orderPage } from "@/lib/pageLayout";
import { DynamicContentBlock } from "@/components/marketing/DynamicContentBlock";
import { HOME } from "@/content/marketing";
import { mergeHero } from "@/content/mergeMarketing";
import { getContentBlock, type MarketingHeroDto } from "@/lib/marketingApi";

/** The landing page is deliberately a single section by default — a full-bleed image/video hero
 * (the thedestinationwedding.co inspiration), nothing else competing for attention. Every field
 * comes from the admin-authored content (rendered on the server, or loaded by PageGate before the
 * page mounts); the static `HOME.hero` copy only fills fields the admin left blank — see mergeHero. Admin-added extra sections, if any, render
 * after the hero. */
export default function HomePage() {
  usePageSeo("home");
  const layoutPage = useMarketingPage("home");
  const hero = useMemo(() => mergeHero(getContentBlock<MarketingHeroDto>(layoutPage, "hero"), HOME.hero), [layoutPage]);
  const sections = layoutPage?.sections ?? [];

  return (
    <div className="ovutor-fade-in bg-bg font-sans text-ink">
      <MarketingNav />

      <HeroMedia media={hero.media} heightClassName="min-h-screen">
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-24 pt-32 text-center text-white sm:px-10">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-white/70">{hero.eyebrow}</p>
          <h1 className="mt-5 max-w-3xl whitespace-pre-line font-display text-5xl font-normal leading-[1.05] [text-shadow:0_2px_24px_rgba(0,0,0,0.5)] sm:text-7xl">
            {hero.title}
          </h1>
          <div className="mt-6 max-w-md bg-primary px-6 py-4 shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
            <RichText html={hero.subtitle} align="center" className="!text-base text-white" />
          </div>
          <Link
            to={hero.ctaTo}
            className="mt-9 border border-gold bg-gold px-8 py-4 text-xs font-bold uppercase tracking-[.14em] text-ink shadow-[0_10px_30px_rgba(0,0,0,0.25)] hover:brightness-95"
          >
            {hero.ctaLabel}
          </Link>
        </div>
      </HeroMedia>

      {orderPage(layoutPage, sections, ["sections"]).map((item) =>
        item.section ? <DynamicContentBlock key={item.id} section={item.section} /> : null,
      )}

      <MarketingFooter />
    </div>
  );
}
