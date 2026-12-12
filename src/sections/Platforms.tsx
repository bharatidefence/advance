import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { platforms, platformsCopy } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./Platforms.module.css";

gsap.registerPlugin(ScrollTrigger);

const MOBILE_MQ = "(max-width: 820px)";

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
  const viewportRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState<(typeof platforms)[number]["id"]>(
    platforms[0].id,
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(MOBILE_MQ).matches : false,
  );
  const [showScrollHint, setShowScrollHint] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* Mobile / reduced-motion: native horizontal swipe — hide hint once scrolled. */
  useEffect(() => {
    if (!isMobile && !reduced) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const onScroll = () => {
      if (viewport.scrollLeft > 24) setShowScrollHint(false);
    };
    onScroll();
    viewport.addEventListener("scroll", onScroll, { passive: true });
    return () => viewport.removeEventListener("scroll", onScroll);
  }, [isMobile, reduced]);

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

    /* Phone: no GSAP pin — swipe the strip instead. */
    if (reduced || isMobile) {
      return () => {
        window.removeEventListener("scroll", syncJourneyHide);
        window.removeEventListener("resize", syncJourneyHide);
        setJourneyPinHidden(false);
      };
    }

    // Distance the strip must travel so the last tile ends near the right edge.
    const distance = () =>
      Math.max(window.innerWidth * 0.55, track.scrollWidth - window.innerWidth);

    const ctx = gsap.context(() => {
      gsap.fromTo(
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
    }, section);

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

    // Journey mounts via Suspense after this effect — remeasure when #top grows
    // or Platforms pin stays stuck at the end of its scrub (blank / cut-off UI).
    // Ignore height-only iOS toolbar resizes — those shake sticky pins.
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
      ctx.revert();
    };
  }, [reduced, isMobile]);

  const swipeMode = reduced || isMobile;

  return (
    <section
      id="platforms"
      ref={sectionRef}
      className={styles.section}
      aria-label="Compatible platforms"
    >
      <div
        ref={pinRef}
        className={cn(styles.pin, swipeMode && styles.pinStatic)}
      >
        <div className="container-wide">
          <p className="eyebrow">{platformsCopy.eyebrow}</p>
          <h2 className={styles.headline}>{platformsCopy.headline}</h2>
          <p className={styles.body}>{platformsCopy.body}</p>
          {swipeMode ? (
            <p
              className={cn(
                styles.scrollHint,
                !showScrollHint && styles.scrollHintHidden,
              )}
              aria-hidden={!showScrollHint}
            >
              Scroll
              <span className={styles.scrollArrow} aria-hidden="true">
                →
              </span>
            </p>
          ) : null}
        </div>

        <div
          ref={viewportRef}
          className={cn(styles.viewport, swipeMode && styles.viewportScroll)}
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
