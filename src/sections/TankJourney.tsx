import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { company, credibility, heroBadges } from "../data/content";
import { modules, type ModuleDef, type ModuleId } from "../data/modules";
import { moduleStories } from "../data/moduleStories";
import { getLenis } from "../hooks/useLenis";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import { CALLOUTS, COLUMN_SIDE, calloutsFor, healthById, type Callout } from "../story/callouts";
import { CHAPTERS, chapterScrollUnit, timelineFor } from "../story/journey";
import { createJourney, type JourneyState } from "../story/journeyScene";
import styles from "./TankJourney.module.css";

gsap.registerPlugin(ScrollTrigger);

type TankJourneyProps = {
  /** True once the splash is gone: the tank rolls in. */
  ready: boolean;
};

const byId = (id: ModuleId) => modules.find((m) => m.id === id) as ModuleDef;
const chapterModules = CHAPTERS.map(byId);
const PHONE_MQ = "(max-width: 820px)";

function Card({ c }: { c: Callout }) {
  const live = c.live ? healthById(c.live) : null;
  return (
    <div data-callout data-id={c.id} className={cn(styles.card, c.kind === "alert" && styles.cardAlert)}>
      <div className={styles.cardHead}>
        <span className={styles.cardTag}>{c.tag}</span>
        <span className={styles.cardTitle}>{live ? live.name : c.title}</span>
        {c.big ? <span className={styles.cardBig}>{c.big}</span> : null}
        {c.kind === "alert" ? <span data-alert-time className={styles.cardBig} /> : null}
      </div>

      {live ? (
        <div className={styles.live}>
          <b data-live className={styles.liveValue}>
            --
          </b>
          <small className={styles.liveUnit}>{live.unit}</small>
          <svg data-spark className={styles.spark} viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
            <polyline points="" fill="none" />
          </svg>
        </div>
      ) : null}

      {live ? <p className={styles.cardLine}>{live.chain.join(" → ")}</p> : null}
      {c.lines?.map((line) => (
        <p key={line} className={styles.cardLine}>
          {line}
        </p>
      ))}
    </div>
  );
}

function Steps({ c }: { c: Callout }) {
  return (
    <div data-callout data-id={c.id} className={cn(styles.card, styles.cardSteps)}>
      <div className={styles.cardHead}>
        <span className={styles.cardTag}>{c.tag}</span>
        <span className={styles.cardTitle}>{c.title}</span>
      </div>
      <ol className={styles.steps}>
        {c.steps?.map((s, i) => (
          <li key={s.title} data-step={i} data-state="idle">
            <i>{i + 1}</i>
            <span>
              <b>{s.title}</b>
              <small>{s.text}</small>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Feed({ c }: { c: Callout }) {
  return (
    <div data-callout data-id={c.id} className={cn(styles.card, styles.feed)}>
      <div className={styles.feedBar}>
        <span>
          <i className={styles.rec} /> {c.tag} · LIVE
        </span>
        <span data-feed-mode>DAY</span>
      </div>
      <div data-feed-view className={styles.feedView}>
        <canvas data-feed-canvas className={styles.feedCanvas} aria-hidden="true" />
        <span className={styles.feedCross} aria-hidden="true" />
        <span data-feed-time className={styles.feedTime}>
          00:00:00
        </span>
      </div>
      <div className={styles.feedBar}>
        <span>ALT 120 m</span>
        <span data-feed-extra>BAT 82%</span>
      </div>
    </div>
  );
}

/**
 * The hero and the module story in one pinned scene: the T-72 rolls in from the right, then
 * follows the scroll through Drive-by-Wire, Health Monitoring, 360° Awareness, NSVT and the
 * ISR drone. Each chapter pins public capability callouts to points on the model.
 */
export function TankJourney({ ready }: TankJourneyProps) {
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [chapter, setChapter] = useState(-1);
  const [phone, setPhone] = useState(
    () => typeof window !== "undefined" && window.matchMedia(PHONE_MQ).matches,
  );
  const stateRef = useRef<JourneyState>({ ready, reduced });
  const timeline = timelineFor(phone);

  useEffect(() => {
    stateRef.current.ready = ready;
  }, [ready]);
  useEffect(() => {
    stateRef.current.reduced = reduced;
  }, [reduced]);

  useEffect(() => {
    const mq = window.matchMedia(PHONE_MQ);
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Lock pin height in px. On phone: freeze once — do NOT follow visualViewport
  // growth when the URL bar hides (that was expanding the sticky stage to
  // "fullscreen" mid-scroll).
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let width = window.innerWidth;
    let phoneLocked = false;
    const lock = (force = false) => {
      const phone = window.matchMedia("(max-width: 820px)").matches;
      if (phone) {
        if (phoneLocked && !force) return;
        const h = Math.round(window.visualViewport?.height || window.innerHeight);
        section.style.setProperty("--pin-h", `${h}px`);
        phoneLocked = true;
        return;
      }
      phoneLocked = false;
      const vv = Math.round(window.visualViewport?.height || window.innerHeight);
      section.style.setProperty("--pin-h", `${Math.max(vv, window.innerHeight)}px`);
    };
    lock(true);
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      phoneLocked = false;
      lock(true);
    };
    const onOrient = () => {
      phoneLocked = false;
      // Wait a tick for the new visual viewport after rotate.
      window.setTimeout(() => lock(true), 120);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onOrient, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrient);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const destroy = createJourney(section, stateRef.current, setChapter);
    // Platforms ScrollTrigger may have measured the Suspense fallback height — refresh.
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return destroy;
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [phone]);

  const jumpTo = (c: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const unit = section.querySelector<HTMLElement>("[data-pin]")?.clientHeight ?? window.innerHeight;
    const top =
      window.scrollY + section.getBoundingClientRect().top + chapterScrollUnit(c, phone) * unit;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: reduced, force: true });
    else window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      className={styles.journey}
      style={{ ["--journey-units" as string]: timeline.TOTAL + 1 }}
      aria-label="SENTINEL overview and modules"
    >
      <span
        id="modules"
        className={styles.anchor}
        style={{ top: `calc(${timeline.MODULES_ANCHOR} * var(--pin-h))` }}
        aria-hidden="true"
      />

      <div data-pin className={styles.pin}>
        <div className={styles.atmosphere} aria-hidden="true">
          <span className={styles.orb} />
          <span className={styles.orbSoft} />
        </div>

        <div
          data-stage
          className={styles.stage}
          role="img"
          aria-label="3D model of a T-72 tank fitted with the SENTINEL modules"
        />

        {/* Leader lines from the real points on the tank to their cards. */}
        <svg data-leaders className={styles.leaders} aria-hidden="true">
          {CALLOUTS.filter((c) => c.anchor).map((c) => (
            <g key={c.id} data-lead={c.id} opacity="0">
              <polyline data-halo className={styles.leadHalo} pathLength={1} fill="none" />
              <polyline data-line className={styles.leadLine} pathLength={1} fill="none" />
              <circle data-ring className={styles.leadRing} r="8" fill="none" />
              <circle data-dot className={styles.leadDot} r="2.6" />
            </g>
          ))}
          <line data-sight className={styles.sight} />
        </svg>

        <div data-reticle data-state="acquiring" className={styles.reticle} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <span data-reticle-label />
        </div>

        <div data-hero className={styles.heroShell}>
          {credibility.map((c) => (
            <figure
              key={c.id}
              className={cn(styles.mark, c.side === "left" ? styles.markLeft : styles.markRight)}
            >
              <img src={c.src} alt="" className={styles.markLogo} width={220} height={80} decoding="async" />
              <figcaption className={styles.markCaption}>
                <strong>{c.label}</strong>
                <span>{c.caption}</span>
              </figcaption>
            </figure>
          ))}
          <div className={styles.hero}>
            <p className="eyebrow">{company.name}</p>
            <h1 className={styles.product}>{company.product}</h1>
            <p className={styles.tagline}>{company.tagline}</p>
            <dl className={styles.heroBadges}>
              {heroBadges.map((b) => (
                <div key={b.label}>
                  <dt>{b.value}</dt>
                  <dd>{b.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {chapterModules.map((mod, c) => (
          <article
            key={mod.id}
            id={mod.id}
            data-chapter
            className={cn(styles.chapter, c % 2 === 1 && styles.chapterRight)}
            aria-labelledby={`${mod.id}-title`}
          >
            <p className={styles.count}>({String(c + 1).padStart(2, "0")})</p>
            <h2 id={`${mod.id}-title`} className={styles.title}>
              {mod.name}
            </h2>
            <p className={styles.lead}>{mod.headline}</p>
            <p className={styles.body}>{mod.body}</p>
            <dl className={styles.stats}>
              {moduleStories[mod.id].stats.slice(0, 4).map((s) => (
                <div key={s.label}>
                  <dt
                    data-stat
                    data-value={typeof s.value === "number" ? String(s.value) : ""}
                    data-text={typeof s.value === "string" ? s.value : ""}
                    data-prefix={s.prefix ?? ""}
                    data-suffix={s.suffix ?? ""}
                  >
                    {typeof s.value === "string" ? s.value : `${s.prefix ?? ""}${s.value}${s.suffix ?? ""}`}
                  </dt>
                  <dd>{s.label}</dd>
                </div>
              ))}
            </dl>
            {/* Explore CTA hidden for now — restore Link to `/modules/${mod.id}` when ready */}
          </article>
        ))}

        {CHAPTERS.map((id, c) => (
          <div
            key={id}
            data-col={c}
            className={cn(
              styles.col,
              COLUMN_SIDE[c] === "left" ? styles.colLeft : styles.colRight,
              c === 4 && styles.colWide,
            )}
          >
            {calloutsFor(c).map((co) =>
              co.kind === "steps" ? (
                <Steps key={co.id} c={co} />
              ) : co.kind === "feed" ? (
                <Feed key={co.id} c={co} />
              ) : (
                <Card key={co.id} c={co} />
              ),
            )}
          </div>
        ))}

        <nav data-rail className={styles.rail} aria-label="Module story">
          {chapterModules.map((mod, c) => (
            <button
              key={mod.id}
              type="button"
              className={cn(styles.railItem, chapter === c && styles.railActive)}
              onClick={() => jumpTo(c)}
              aria-label={`Go to ${mod.name}`}
              aria-current={chapter === c || undefined}
            >
              <span className={styles.railIndex}>{String(c + 1).padStart(2, "0")}</span>
              <span className={styles.railName}>{mod.short}</span>
            </button>
          ))}
        </nav>

        <div data-cue className={styles.cue} aria-hidden="true">
          <span>Scroll</span>
          <i />
        </div>
      </div>
    </section>
  );
}
