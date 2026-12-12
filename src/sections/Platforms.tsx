import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { platforms, platformsCopy } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./Platforms.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Kill the journey sticky pin so chapter UI cannot paint over this section. */
function setJourneyPinHidden(hidden: boolean) {
  const journeyPin = document.querySelector<HTMLElement>("#top [data-pin]");
  if (!journeyPin) return;
  if (hidden) {
    journeyPin.setAttribute("data-inactive", "");
    journeyPin.style.display = "none";
    journeyPin.style.visibility = "hidden";
    journeyPin.style.opacity = "0";
    journeyPin.style.pointerEvents = "none";
  } else {
    journeyPin.removeAttribute("data-inactive");
    journeyPin.style.display = "";
    journeyPin.style.visibility = "";
    journeyPin.style.opacity = "";
    journeyPin.style.pointerEvents = "";
  }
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
      setJourneyPinHidden(top < window.innerHeight * 0.99);
    };

    syncJourneyHide();
    window.addEventListener("scroll", syncJourneyHide, { passive: true });
    window.addEventListener("resize", syncJourneyHide);

    if (reduced) {
      return () => {
        window.removeEventListener("scroll", syncJourneyHide);
        window.removeEventListener("resize", syncJourneyHide);
        setJourneyPinHidden(false);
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

    // Phone: scrub without pin — keeps the right→left motion, no empty blue band.
    mm.add("(max-width: 820px)", () => {
      const tween = gsap.fromTo(
        track,
        { x: 0 },
        {
          x: () => -distancePhone(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            end: "bottom top",
            scrub: 0.55,
            invalidateOnRefresh: true,
            fastScrollEnd: true,
            onUpdate: syncJourneyHide,
            onRefresh: syncJourneyHide,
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
      setJourneyPinHidden(false);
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
