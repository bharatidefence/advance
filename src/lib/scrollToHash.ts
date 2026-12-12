import { getLenis } from "../hooks/useLenis";

/**
 * Smooth-scroll to an in-page anchor. "#modules" is a marker inside the pinned tank story
 * (the start of the first chapter), so it lands with the tank already following the scroll.
 * Prefer Lenis when active so ScrollTrigger pins stay in sync.
 */
export function scrollToHash(hash: string): boolean {
  const target = document.querySelector(hash);
  if (!target) return false;
  const top = target.getBoundingClientRect().top + window.scrollY;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(top, { offset: 0 });
  } else {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return true;
}
