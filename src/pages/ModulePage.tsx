import { Fragment, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Explorer } from "../components/module/Explorer";
import { ModuleStage } from "../components/module/ModuleStage";
import { Nav } from "../components/Nav";
import { Reveal } from "../components/Reveal";
import { HighlightVisual } from "../components/story/HighlightVisual";
import { company } from "../data/content";
import { models } from "../data/models";
import { aside, explore } from "../data/moduleExplore";
import { moduleStories, type StatDef } from "../data/moduleStories";
import { modules, type ModuleId } from "../data/modules";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Closing } from "../sections/Closing";
import styles from "./ModulePage.module.css";

/** Second sticky tank only on wide layouts — mobile keeps a single hero model. */
const WIDE_MODULE = "(min-width: 1100px)";

type Picture = { src: string; alt: string };

const hero: Record<ModuleId, Picture> = {
  dbw: { src: "/images/modules/hero-dbw.webp", alt: "Tank with its drive controls highlighted" },
  hmps: { src: "/images/modules/hero-hmps.webp", alt: "Tank with its monitored systems highlighted" },
  aware: { src: "/images/modules/hero-aware.webp", alt: "Tank with its cameras and sensors highlighted" },
  nsvt: { src: "/images/modules/hero-nsvt.webp", alt: "Tank with its roof-mounted NSVT gun highlighted" },
  isr: { src: "/images/modules/isr-drone.webp", alt: "The SENTINEL ISR quadcopter drone" },
};

type Scene = { title: string; text: string; image: Picture };

const scenes: Record<ModuleId, Scene[]> = {
  dbw: [],
  hmps: [
    {
      title: "Live condition at the console.",
      text: "HPMS converts analog engine and vehicle data into digital readings for real-time monitoring, enabling early fault detection and timely action. Available parameters vary by platform configuration.",
      image: {
        src: "/images/modules/hero-hmps.webp",
        alt: "Tank with its monitored systems highlighted",
      },
    },
  ],
  aware: [
    {
      title: "One panoramic picture.",
      text: "Day and thermal cameras fuse into a continuous panoramic view. Edge AI detects and tracks activity onboard, with no cloud link.",
      image: {
        src: "/images/modules/tank-top.webp",
        alt: "Top view line drawing of the tank",
      },
    },
  ],
  nsvt: [
    {
      title: "Lay from the console.",
      text: "Motorised actuation enables console-based NSVT gun positioning with human-in-the-loop firing control, automatic safe-state response on link loss, and full manual override.",
      image: {
        src: "/images/modules/nsvt-gun.webp",
        alt: "NSVT heavy machine gun shown from two angles",
      },
    },
  ],
  isr: [
    {
      title: "Eyes beyond the next ridge.",
      text: "A vehicle-launched ISR drone enhances battlefield awareness through aerial surveillance, threat alerts, and airborne network relay. Availability depends on platform configuration.",
      image: {
        src: "/images/modules/isr-drone.webp",
        alt: "The SENTINEL ISR quadcopter drone",
      },
    },
  ],
};

function formatStat(s: StatDef) {
  if (typeof s.value === "string") return s.value;
  return `${s.prefix ?? ""}${s.value}${s.suffix ?? ""}`;
}

/** Words wrapped in *asterisks* are set in the ink colour; the rest stays muted. */
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*([^*]+)\*/g).map((part, i) =>
        i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

function modelFor(id: ModuleId) {
  return id === "isr" ? models.drone : models.tank;
}

function modelLabel(id: ModuleId) {
  return id === "isr" ? "ISR drone — drag to turn" : "SENTINEL tank — drag to turn";
}

export function ModulePage() {
  const { id } = useParams();
  const mod = modules.find((m) => m.id === id);
  const wide = useMediaQuery(WIDE_MODULE);

  useEffect(() => {
    if (mod) document.title = `${mod.name} — ${company.product} · ${company.name}`;
  }, [mod]);

  if (!mod) return <Navigate to="/" replace />;

  const story = moduleStories[mod.id];
  const picture = hero[mod.id];
  const exp = explore[mod.id];
  const extra = aside[mod.id];
  const next = modules[mod.index % modules.length];
  const number = String(mod.index).padStart(2, "0");
  const src = modelFor(mod.id);

  return (
    <>
      <Nav />
      <main key={mod.id}>
        <header className={styles.hero}>
          <div className={`container-wide ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <Link to="/#modules" className={styles.back}>
                <ChevronLeft size={16} aria-hidden="true" />
                All modules
              </Link>
              <p className="eyebrow">
                Module {number} · {mod.name}
              </p>
              <h1 className={styles.title}>{story.headline}</h1>
              <p className={styles.lede}>{story.lede}</p>
            </div>
            <img
              className={styles.heroImage}
              src={picture.src}
              alt={picture.alt}
              width={1024}
              height={mod.id === "isr" ? 584 : 576}
              fetchPriority="high"
            />
          </div>
        </header>

        <section className={styles.facts} aria-label="Key numbers">
          <div className="container-wide">
            <ul className={styles.factGrid}>
              {story.stats.map((s) => (
                <li key={s.label}>
                  <span className={styles.factValue}>{formatStat(s)}</span>
                  <span className={styles.factLabel}>{s.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.overview} aria-label="Overview">
          <div className={`container-wide ${styles.overviewGrid}`}>
            <p className="eyebrow">Overview</p>
            <Reveal y={12}>
              <p className={styles.statement}>
                <Emphasis text={story.beat} />
              </p>
            </Reveal>
          </div>
        </section>

        {scenes[mod.id].map((scene, i) => (
          <section key={scene.title} className={styles.scene}>
            <div
              className={`container-wide ${styles.sceneGrid}`}
              data-flip={i % 2 === 1 || undefined}
            >
              <Reveal y={12} className={styles.sceneCopy}>
                <h2 className={styles.sceneTitle}>{scene.title}</h2>
                <p className={styles.sceneText}>{scene.text}</p>
              </Reveal>
              <Reveal y={12} className={styles.sceneImage}>
                <img
                  src={scene.image.src}
                  alt={scene.image.alt}
                  loading="lazy"
                  decoding="async"
                />
              </Reveal>
            </div>
          </section>
        ))}

        <section className={styles.explore} aria-labelledby="explore-title">
          <div className="container-wide">
            <div className={styles.sectionHead}>
              <p className="eyebrow">{exp.eyebrow}</p>
              <h2 id="explore-title" className={styles.h2}>
                {exp.title}
              </h2>
              <p className={styles.hint}>{exp.hint}</p>
            </div>
            {wide ? (
              <div className={styles.exploreGrid}>
                <Explorer items={exp.items} />
                <ModuleStage
                  id={mod.id}
                  eager
                  className={styles.exploreModel}
                  src={src}
                  label={modelLabel(mod.id)}
                />
              </div>
            ) : (
              /* Sticky only while the explorer list scrolls — wrapper bounds the pin. */
              <div className={styles.mobileExplore}>
                <div className={styles.stickyModel}>
                  <ModuleStage id={mod.id} eager src={src} label={modelLabel(mod.id)} />
                </div>
                <div className={styles.exploreSolo}>
                  <Explorer items={exp.items} />
                </div>
              </div>
            )}
          </div>
        </section>

        {extra ? (
          <section className={styles.aside} aria-labelledby="aside-title">
            <div className="container-wide">
              <h2 id="aside-title" className={styles.h2}>
                {extra.title}
              </h2>
              {extra.kind === "tags" ? (
                <ul className={styles.tags}>
                  {extra.items.map((it) => (
                    <li key={it.title}>{it.title}</li>
                  ))}
                </ul>
              ) : (
                <ol className={styles.rows}>
                  {extra.items.map((it, i) => (
                    <li key={it.title}>
                      <span className={styles.rowNum}>{String(i + 1).padStart(2, "0")}</span>
                      <span className={styles.rowTitle}>{it.title}</span>
                      <span className={styles.rowText}>{it.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        ) : null}

        <section className={styles.highlights} aria-label="Highlights">
          <div className="container-wide">
            <ul className={styles.cols}>
              {story.highlights.map((h, i) => (
                <li key={h.title}>
                  <span className={styles.colNum}>{String(i + 1).padStart(2, "0")}</span>
                  <HighlightVisual visual={h.visual} />
                  <h3 className={styles.colTitle}>{h.title}</h3>
                  <p className={styles.colText}>{h.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.next} aria-label="Next module">
          <div className="container-wide">
            <Link to={`/modules/${next.id}`} className={styles.nextLink}>
              <span>
                <span className={styles.nextKicker}>
                  Next · Module {String(next.index).padStart(2, "0")}
                </span>
                <span className={styles.nextName}>{next.name}</span>
              </span>
              <ArrowRight size={28} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <Closing wide />
      </main>
    </>
  );
}
