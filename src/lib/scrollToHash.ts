/**
 * Smooth-scroll to an in-page anchor. "#modules" lands on the first module
 * centred in the viewport so the sticky 3D dock lines up with its copy.
 */
export function scrollToHash(hash: string): boolean {
  const isModules = hash === "#modules";
  const target = document.querySelector(isModules ? "#modules article" : hash);
  if (!target) return false;
  target.scrollIntoView({
    behavior: "smooth",
    block: isModules ? "center" : "start",
  });
  return true;
}