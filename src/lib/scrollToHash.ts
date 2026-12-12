import { getLenis } from "../hooks/useLenis";

/** Clear fixed nav + blur skirt when jumping to in-page anchors. */
export const NAV_SCROLL_OFFSET = -(5.75 * 16); // ~5.75rem in px at default root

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
    lenis.scrollTo(top, { offset: NAV_SCROLL_OFFSET });
  } else {
    window.scrollTo({ top: Math.max(0, top + NAV_SCROLL_OFFSET), behavior: "smooth" });
  }
  return true;
}
