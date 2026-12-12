import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

gsap.registerPlugin(ScrollTrigger);

/** Live Lenis instance for hash scrolling / ScrollTrigger-friendly jumps. */
let lenisInstance: Lenis | null = null;

export function getLenis() {
  return lenisInstance;
}

export function useLenis(enabled = true) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || !enabled) return;

    // Snappier wheel response so one flick covers a chapter's card cascade.
    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1.2,
      smoothWheel: true,
      touchMultiplier: 1.35,
      autoRaf: false,
    });
    lenisInstance = lenis;

    if (!window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }

    // Lenis scrolls the real window — do NOT scrollerProxy documentElement.
    // Proxy + defaults({ scroller: html }) forced transform pins and froze the
    // Platforms horizontal scrub (track stuck at end, pin never fixed).
    lenis.on("scroll", ScrollTrigger.update);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      if (lenisInstance === lenis) lenisInstance = null;
      ScrollTrigger.refresh();
    };
  }, [reducedMotion, enabled]);
}
