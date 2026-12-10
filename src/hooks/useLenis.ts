import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

gsap.registerPlugin(ScrollTrigger);

export function useLenis(enabled = true) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || !enabled) return;

    // Per-frame lerp scroll, matched to the earlier / Pixelismo feel (0.085 / 0.9).
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      touchMultiplier: 1.2,
      autoRaf: false,
    });

    if (!window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }

    // Keep GSAP pins in sync with Lenis so Platforms doesn't pin under the sticky journey.
    const scroller = document.documentElement;
    ScrollTrigger.scrollerProxy(scroller, {
      scrollTop(value) {
        if (arguments.length) {
          lenis.scrollTo(value as number, { immediate: true });
        }
        return lenis.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
          right: window.innerWidth,
          bottom: window.innerHeight,
        };
      },
    });
    ScrollTrigger.defaults({ scroller });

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
      ScrollTrigger.defaults({ scroller: window });
      ScrollTrigger.refresh();
    };
  }, [reducedMotion, enabled]);
}
