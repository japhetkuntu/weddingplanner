import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@ovutor/ui";

/** Fades and slides an element up into place the first time it scrolls into view — the animation
 * a long photo-heavy page needs to feel alive rather than just dumping every image on load.
 * Starts fully visible (that's what the server-rendered HTML, search engines and browsers without
 * script get); once the page is running, anything still below the fold is tucked away and revealed
 * on scroll. IntersectionObserver-based, fires once per element, respects `prefers-reduced-motion`. */
export function RevealOnScroll({
  children,
  delayMs = 0,
  className,
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "shown">("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen: leave it as it is rather than hiding something the visitor can see.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    setState("hidden");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        state !== "static" && "transition-all duration-700 ease-out",
        state === "hidden" ? "translate-y-8 opacity-0" : "translate-y-0 opacity-100",
        className,
      )}
      style={{ transitionDelay: state === "shown" ? `${delayMs}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}
