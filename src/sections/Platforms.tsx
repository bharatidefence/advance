import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { platforms, platformsCopy } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./Platforms.module.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Only kill the journey sticky pin when Platforms is near the viewport.
 * Never force-show it — journeyScene owns reactivation. Restoring here while
 * Promise is still on screen made mobile scroll flash a full-screen sticky stage.
 */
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
  const [active, setActive] = useState<(typeof platforms)[number]["id"]>(
    platforms[0].id,
  );

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!section || !pin || !track) return;

    const syncJourneyHide = () => {
      const top = section.getBoundingClientRect().top;
      // Hide early so the sticky full-viewport stage cannot cover Platforms.
      if (top < window.innerHeight * 0.99) hideJourneyPin();
    };

    syncJourneyHide();
    window.addEventListener("scroll", syncJourneyHide, { passive: true });
    window.addEventListener("resize", syncJourneyHide);

    if (reduced) {
      return () => {
        window.removeEventListener("scroll", syncJourneyHide);
        window.removeEventListener("resize", syncJourneyHide);
      };
    }

    const distance = () =>
      Math.max(window.innerWidth * 0.55, track.scrollWidth - window.innerWidth);
    const distancePhone = () =>
      Math.max(window.innerWidth * 0.9, track.scrollWidth - window.innerWidth);

    const mm = gsap.matchMedia();

    // Desktop: pin + scrub (full-viewport composition).
    mm.add("(min-width: 821px)", () => {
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
            onUpdate: syncJourneyHide,
            onRefresh: syncJourneyHide,
            onToggle: syncJourneyHide,
          },
        },
      );
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(track, { clearProps: "transform" });
      };
    });

    // Phone: scrub without pin. Keep x=0 (T-72 fully on screen) until the section
    // has settled under the nav — starting earlier was already showing T-90.
    mm.add("(max-width: 820px)", () => {
      gsap.set(track, { x: 0 });
      const tween = gsap.fromTo(
        track,
        { x: 0 },
        {
          x: () => -distancePhone(),
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: section,
            // Nav sits ~64–72px; progress stays 0 while Platforms is being read.
            start: "top 72px",
            end: () => `+=${distancePhone()}`,
            scrub: 0.45,
            invalidateOnRefresh: true,
            fastScrollEnd: true,
            onUpdate: (self) => {
              syncJourneyHide();
              // Hard clamp: never drift the strip before the start line.
              if (self.progress <= 0) gsap.set(track, { x: 0 });
            },
            onRefresh: (self) => {
              syncJourneyHide();
              if (self.progress <= 0) gsap.set(track, { x: 0 });
            },
            onEnter: () => gsap.set(track, { x: 0 }),
            onLeaveBack: () => gsap.set(track, { x: 0 }),
          },
        },
      );
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(track, { clearProps: "transform" });
      };
    });

    const refresh = () => {
      ScrollTrigger.refresh();
      syncJourneyHide();
    };
    requestAnimationFrame(refresh);
    const imgs = Array.from(track.querySelectorAll("img"));
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
    window.addEventListener("load", refresh, { once: true });

    const journey = document.getElementById("top");
    let journeyW = journey?.offsetWidth ?? 0;
    const ro = journey
      ? new ResizeObserver((entries) => {
          const w = entries[0]?.contentRect.width ?? 0;
          if (Math.abs(w - journeyW) < 1) return;
          journeyW = w;
          refresh();
        })
      : null;
    if (journey && ro) ro.observe(journey);

    return () => {
      window.removeEventListener("scroll", syncJourneyHide);
      window.removeEventListener("resize", syncJourneyHide);
      window.removeEventListener("load", refresh);
      imgs.forEach((img) => img.removeEventListener("load", refresh));
      ro?.disconnect();
      mm.revert();
    };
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
          <p className="eyebrow">{platformsCopy.eyebrow}</p>
          <h2 className={styles.headline}>{platformsCopy.headline}</h2>
          <p className={styles.body}>{platformsCopy.body}</p>
        </div>

        <div className={cn(styles.viewport, reduced && styles.viewportScroll)}>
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
