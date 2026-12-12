import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
};

export function Reveal({ children, className, delay = 0, y = 28 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduced) {
      gsap.set(el, { clearProps: "all", opacity: 1, y: 0 });
      return;
    }

    let played = false;
    const play = () => {
      if (played) return;
      played = true;
      gsap.fromTo(
        el,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay,
          ease: "power2.out",
          overwrite: true,
        },
      );
    };

    // Already on screen (route change, image layout shift, tall viewport).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      play();
      return () => gsap.killTweensOf(el);
    }

    // IO survives Lenis/ScrollTrigger races that left overview stuck at opacity 0.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { root: null, rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      gsap.killTweensOf(el);
    };
  }, [delay, reduced, y]);

  return (
    <div ref={ref} className={cn(className)} style={{ opacity: reduced ? 1 : 0 }}>
      {children}
    </div>
  );
}
