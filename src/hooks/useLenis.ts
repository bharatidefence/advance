import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { useMediaQuery } from "./useMediaQuery";

gsap.registerPlugin(ScrollTrigger);
// iPhone URL/tab bar show-hide fires a vertical resize — refreshing ScrollTrigger
// there reflows sticky pins and makes the whole page shake.
ScrollTrigger.config({ ignoreMobileResize: true });

/** Live Lenis instance for hash scrolling / ScrollTrigger-friendly jumps. */
let lenisInstance: Lenis | null = null;

export function getLenis() {
  return lenisInstance;
}

export function useLenis(enabled = true) {
  const reducedMotion = usePrefersReducedMotion();
  const phone = useMediaQuery("(max-width: 820px)");

  useEffect(() => {
    if (reducedMotion || !enabled) return;

    // Phone: native scroll only — smoother, less sticky/journey jitter.
    if (phone) {
      lenisInstance = null;
      requestAnimationFrame(() => ScrollTrigger.refresh());
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1.2,
      smoothWheel: true,
      touchMultiplier: 1.35,
      syncTouch: false,
      autoRaf: false,
    });
    lenisInstance = lenis;

    if (!window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }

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
  }, [reducedMotion, enabled, phone]);
}
