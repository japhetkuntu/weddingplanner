import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Logo } from "@ovutor/ui";
import { getContentBlock, getMarketingPage, type MarketingHeroDto } from "@/lib/marketingApi";

/** Marketing routes and the content page each one is built from. Anything not listed (a couple's
 * own wedding site) isn't gated. */
const PAGE_SLUGS: [prefix: string, slug: string][] = [
  ["/what-we-do", "what-we-do"],
  ["/our-planning-packages", "our-planning-packages"],
  ["/our-approach", "our-approach"],
  ["/our-journal", "our-journal"],
  ["/connect-with-us", "connect-with-us"],
];

function slugFor(pathname: string): string | null {
  if (pathname === "/") return "home";
  return PAGE_SLUGS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] ?? null;
}

const FIRST_VISIT_MS = 1100;
const REVISIT_MS = 400;
const GIVE_UP_MS = 8000;
const FADE_MS = 600;
const seen = new Set<string>();

/** Resolves once the first hero picture has downloaded (or after a short wait), so the page doesn't
 * pop in picture by picture behind the loader. */
function preloadHero(src?: string | null): Promise<void> {
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
    setTimeout(resolve, 2500);
  });
}

/** Covers a marketing page with the Ovutor loader until its admin-authored content has arrived, so
 * visitors never see the built-in placeholder copy swap out for the real thing. The page underneath
 * mounts and fetches straight away (the requests are shared and cached), the loader just holds the
 * curtain until the data, the shared site settings and the first hero picture are in. If the API is
 * slow or down it gives up after a few seconds and lets the built-in content show. */
export function PageGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const slug = slugFor(pathname);
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">(slug ? "loading" : "done");
  const shownFor = useRef<string | null>(slug);

  useEffect(() => {
    if (!slug) {
      setPhase("done");
      return;
    }
    // Same page (e.g. one package → another): nothing to wait for.
    if (shownFor.current === slug && phase === "done") return;
    shownFor.current = slug;
    setPhase("loading");

    let cancelled = false;
    const minimum = new Promise<void>((r) => setTimeout(r, seen.has(slug) ? REVISIT_MS : FIRST_VISIT_MS));
    const data = Promise.allSettled([getMarketingPage(slug), getMarketingPage("studio")]).then(async ([page]) => {
      if (page.status === "fulfilled") {
        const hero = getContentBlock<MarketingHeroDto>(page.value, "hero");
        await preloadHero(hero?.media?.[0]?.url);
      }
      await new Promise((r) => setTimeout(r, 150)); // let the page apply what it just received
    });
    const giveUp = new Promise<void>((r) => setTimeout(r, GIVE_UP_MS));

    Promise.all([minimum, Promise.race([data, giveUp])]).then(() => {
      if (cancelled) return;
      seen.add(slug);
      setPhase("leaving");
      setTimeout(() => !cancelled && setPhase("done"), FADE_MS);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (phase !== "loading") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  return (
    <>
      {children}
      {slug && (phase !== "done" || slug !== shownFor.current) ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading"
          style={{ transitionDuration: `${FADE_MS}ms` }}
          className={`fixed inset-0 z-[100] grid place-items-center bg-bg transition-opacity ease-out ${phase === "leaving" && slug === shownFor.current ? "pointer-events-none opacity-0" : "opacity-100"}`}
        >
          <div className="flex flex-col items-center">
            <Logo className="ovutor-loader-logo h-24 sm:h-28" />
            <div className="ovutor-loader-bar relative mt-8 h-px w-40 overflow-hidden bg-ink/10" />
            <p className="sr-only">Loading</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
