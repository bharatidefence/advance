/**
 * Smooth-scroll to an in-page anchor. "#modules" is a marker inside the pinned tank story
 * (the start of the first chapter), so it lands with the tank already following the scroll.
 */
export function scrollToHash(hash: string): boolean {
  const target = document.querySelector(hash);
  if (!target) return false;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}
