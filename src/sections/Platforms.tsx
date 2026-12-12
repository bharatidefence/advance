import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { platforms, platformsCopy } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { cn } from "../lib/cn";
import styles from "./Platforms.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Kill the journey sticky pin so it cannot paint over Platforms. */
function hideJourneyPin() {
  const journeyPin = document.querySelector<HTMLElement>("#top [data-pin]");
  if (!journeyPin || journeyPin.hasAttribute("data-inactive")) return;
  journeyPin.setAttribute("data-inactive", "");
  journeyPin.style.display = "none";
  journeyPin.style.visibility = "hidden";
  journeyPin.style.opacity = "0";
  journeyPin.style.pointerEvents = "none";
}

export function Platforms() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery("(max-width: 820px)");
  const [active, setActive] = useState<(typeof platforms)[number]["id"]>(
    platforms[0].id,
  );

  // Always hide the journey sticky once Platforms approaches — avoids full-screen flash.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const sync = () => {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.99) {
        hideJourneyPin();
      }
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  // Desktop only: pinned horizontal scrub. Phone: native swipe (no GSAP transform).
  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!section || !pin || !track) return;
    if (reduced || phone) {
      gsap.set(track, { clearProps: "transform" });
      return;
    }

    const distance = () =>
      Math.max(window.innerWidth * 0.55, track.scrollWidth - window.innerWidth);

    const tween = gsap.fromTo(
      track,
      { x: 0 },
      {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin,
          pinType: "fixed",
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          fastScrollEnd: true,
          onUpdate: () => {
            if (section.getBoundingClientRect().top < window.innerHeight * 0.99) {
              hideJourneyPin();
            }
          },
        },
      },
    );

    const refresh = () => ScrollTrigger.refresh();
    requestAnimationFrame(refresh);
    const imgs = Array.from(track.querySelectorAll("img"));
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
    window.addEventListener("load", refresh, { once: true });

    return () => {
      window.removeEventListener("load", refresh);
      imgs.forEach((img) => img.removeEventListener("load", refresh));
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(track, { clearProps: "transform" });
    };
  }, [reduced, phone]);

  return (
    <section
      id="platforms"
      ref={sectionRef}
      className={styles.section}
      aria-label="Compatible platforms"
    >
      <div
        ref={pinRef}
        className={cn(styles.pin, (reduced || phone) && styles.pinStatic)}
      >
        <div className="container-wide">
          <p className="eyebrow">{platformsCopy.eyebrow}</p>
          <h2 className={styles.headline}>{platformsCopy.headline}</h2>
          <p className={styles.body}>{platformsCopy.body}</p>
        </div>

        <div
          className={cn(styles.viewport, (reduced || phone) && styles.viewportScroll)}
        >
          <ul ref={trackRef} className={styles.track}>
            {platforms.map((p) => (
              <li key={p.id} className={styles.item}>
                <button
                  type="button"
                  className={cn(styles.tile, active === p.id && styles.tileActive)}
                  onMouseEnter={() => {
                    if (window.matchMedia("(hover: hover)").matches) setActive(p.id);
                  }}
                  onFocus={() => setActive(p.id)}
                  onClick={() => setActive(p.id)}
                >
                  <img
                    className={styles.tileImage}
                    src={p.image}
                    alt={`Indian Army ${p.name}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className={styles.tileShade} aria-hidden="true" />
                  <span className={styles.tileText}>
                    <span className={styles.tileName}>{p.name}</span>
                    <span className={styles.tileMeta}>{p.meta}</span>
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
