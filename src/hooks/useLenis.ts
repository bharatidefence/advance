import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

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

  useEffect(() => {
    if (reducedMotion || !enabled) return;

    const phone = window.matchMedia("(max-width: 820px)");
    // Phone: keep native touch momentum — syncTouch fights iOS/Android and feels jittery.
    // Mild touch gain only; journey length (TOTAL_PHONE) already shortens the scrub.
    const lenis = new Lenis({
      lerp: phone.matches ? 0.12 : 0.1,
      wheelMultiplier: phone.matches ? 1.25 : 1.2,
      smoothWheel: true,
      touchMultiplier: phone.matches ? 1.45 : 1.35,
      syncTouch: false,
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

    const syncOpts = () => {
      lenis.options.touchMultiplier = phone.matches ? 1.45 : 1.35;
      lenis.options.wheelMultiplier = phone.matches ? 1.25 : 1.2;
      lenis.options.lerp = phone.matches ? 0.12 : 0.1;
      lenis.options.syncTouch = false;
    };
    phone.addEventListener("change", syncOpts);

    // Keyboard open + Lenis lerp fights the browser's scroll-into-view → form jitter.
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && el.matches("input, textarea, select, [role='combobox']");

    const onFocusIn = (e: FocusEvent) => {
      if (isField(e.target)) lenis.stop();
    };
    const onFocusOut = () => {
      requestAnimationFrame(() => {
        if (!isField(document.activeElement)) lenis.start();
      });
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      phone.removeEventListener("change", syncOpts);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      gsap.ticker.remove(ticker);
      lenis.destroy();
      if (lenisInstance === lenis) lenisInstance = null;
      ScrollTrigger.refresh();
    };
  }, [reducedMotion, enabled]);
}
