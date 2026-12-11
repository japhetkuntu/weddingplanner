import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Logo } from "@ovutor/ui";
import { getContentBlock, getMarketingPage, peekMarketingPage, type MarketingHeroDto } from "@/lib/marketingApi";
import { marketingSlugFor } from "@/lib/pageSlugs";

const FIRST_VISIT_MS = 1100;
const REVISIT_MS = 400;
const FADE_MS = 600;
const RETRY_DELAYS_MS = [800, 2000, 4000];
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

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Loads a page and the shared site settings, retrying a few times on a network/server failure. */
async function loadWithRetry(slug: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      const [page] = await Promise.all([getMarketingPage(slug), getMarketingPage("studio")]);
      return page;
    } catch (err) {
      if (attempt >= RETRY_DELAYS_MS.length) throw err;
      await wait(RETRY_DELAYS_MS[attempt]);
    }
  }
}

const isLoaded = (slug: string) => !!peekMarketingPage(slug) && !!peekMarketingPage("studio");

/** Holds back a marketing page until its admin-authored content (and the shared site settings) are
 * in hand. Normally they already are: the server renders every marketing page with its content and
 * embeds that content in the HTML, so the first visit shows the real page straight away with no
 * loader. The loader only appears when moving to a page whose content isn't loaded yet, or when the
 * server couldn't reach the API; the page isn't mounted until the content arrives, so the built-in
 * placeholder copy is never shown. If the API stays unreachable after a few retries, a "try again"
 * screen is shown instead. */
export function PageGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const slug = marketingSlugFor(pathname);
  const loadedAtStart = !!slug && isLoaded(slug);
  // Which slug's data is loaded and its page is allowed to render.
  const [readyFor, setReadyFor] = useState<string | null>(loadedAtStart ? slug : null);
  const [phase, setPhase] = useState<"loading" | "leaving" | "done" | "failed">(!slug || loadedAtStart ? "done" : "loading");
  const [attempt, setAttempt] = useState(0);
  const shownFor = useRef<string | null>(loadedAtStart ? slug : null);

  useEffect(() => {
    if (!slug) {
      setPhase("done");
      return;
    }
    // Same page (e.g. one package → another), or rendered with its content already: nothing to wait for.
    if (shownFor.current === slug && readyFor === slug && phase === "done") return;
    shownFor.current = slug;
    // Content already in hand (visited moments ago): switch straight to the page.
    if (attempt === 0 && isLoaded(slug)) {
      setReadyFor(slug);
      setPhase("done");
      return;
    }
    setReadyFor(null);
    setPhase("loading");

    let cancelled = false;
    const minimum = wait(seen.has(slug) ? REVISIT_MS : FIRST_VISIT_MS);
    loadWithRetry(slug)
      .then(async (page) => {
        await preloadHero(getContentBlock<MarketingHeroDto>(page, "hero")?.media?.[0]?.url);
        await minimum;
        if (cancelled) return;
        seen.add(slug);
        setReadyFor(slug);
        await wait(150); // let the page mount and paint under the curtain
        if (cancelled) return;
        setPhase("leaving");
        await wait(FADE_MS);
        if (!cancelled) setPhase("done");
      })
      .catch(() => !cancelled && setPhase("failed"));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, attempt]);

  useEffect(() => {
    if (phase !== "loading" && phase !== "failed") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  const pageReady = !slug || readyFor === slug;
  const showCurtain = !!slug && (phase !== "done" || !pageReady);

  return (
    <>
      {pageReady ? children : null}
      {showCurtain ? (
        <div
          role="status"
          aria-live="polite"
          aria-label={phase === "failed" ? "Could not load this page" : "Loading"}
          style={{ transitionDuration: `${FADE_MS}ms` }}
          className={`fixed inset-0 z-[100] grid place-items-center bg-bg transition-opacity ease-out ${phase === "leaving" && pageReady ? "pointer-events-none opacity-0" : "opacity-100"}`}
        >
          <div className="flex flex-col items-center px-6 text-center">
            <Logo className="ovutor-loader-logo h-24 sm:h-28" />
            {phase === "failed" ? (
              <>
                <p className="mt-8 max-w-xs text-sm text-ink/70">We couldn&rsquo;t load this page. Please check your connection and try again.</p>
                <button
                  type="button"
                  onClick={() => setAttempt((n) => n + 1)}
                  className="mt-6 border border-ink px-6 py-3 text-xs font-bold uppercase tracking-[.14em] text-ink hover:bg-ink hover:text-white"
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <div className="ovutor-loader-bar relative mt-8 h-px w-40 overflow-hidden bg-ink/10" />
                <p className="sr-only">Loading</p>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
