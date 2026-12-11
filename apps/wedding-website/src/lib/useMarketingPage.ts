import { useEffect, useState } from "react";
import { getMarketingPage, peekMarketingPage, type MarketingPageDto } from "@/lib/marketingApi";

/** One marketing page's admin-authored content. Starts from the copy already loaded (by the server
 * render, or by PageGate before the page mounts), so the first render is the real content — then
 * refreshes in the background. `null` only when nothing has loaded at all. */
export function useMarketingPage(slug: string): MarketingPageDto | null {
  const [data, setData] = useState<MarketingPageDto | null>(() => peekMarketingPage(slug));

  useEffect(() => {
    let alive = true;
    getMarketingPage(slug)
      .then((fresh) => alive && setData(fresh))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);

  return data;
}
