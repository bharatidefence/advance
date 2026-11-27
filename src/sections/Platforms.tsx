import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { platforms } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./Platforms.module.css";

gsap.registerPlugin(ScrollTrigger);

export function Platforms() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState<(typeof platforms)[number]["id"]>(
    platforms[0].id,
  );

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!section || !pin || !track || reduced) return;

    // Distance the strip must travel so the last tile ends at the right edge.
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    const ctx = gsap.context(() => {
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="platforms"
      ref={sectionRef}
      className={styles.section}
      aria-label="Compatible platforms"
    >
      <div
        ref={pinRef}
        className={cn(styles.pin, reduced && styles.pinStatic)}
      >
        <div className="container-wide">
          <p className="eyebrow">Platform agnostic</p>
          <h2 className={styles.headline}>Same kit. Many platforms.</h2>
          <p className={styles.body}>
            Quick install on legacy armour — without cutting the vehicle apart.
          </p>
        </div>

        <div className={cn(styles.viewport, reduced && styles.viewportScroll)}>
          <ul ref={trackRef} className={styles.track}>
            {platforms.map((p) => (
              <li key={p.id} className={styles.item}>
                <button
                  type="button"
                  className={cn(styles.tile, active === p.id && styles.tileActive)}
                  onMouseEnter={() => setActive(p.id)}
                  onFocus={() => setActive(p.id)}
                  onClick={() => setActive(p.id)}
                >
                  <img
                    className={styles.tileImage}
                    src={p.image}
                    alt={`${p.name} main battle platform`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className={styles.tileShade} aria-hidden="true" />
                  <span className={styles.tileText}>
                    <span className={styles.tileName}>{p.name}</span>
                    <span className={styles.tileMeta}>SENTINEL ready</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
