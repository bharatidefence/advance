import { Fragment, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Explorer } from "../components/module/Explorer";
import { Nav } from "../components/Nav";
import { Reveal } from "../components/Reveal";
import { HighlightVisual } from "../components/story/HighlightVisual";
import { SpecSheet } from "../components/story/SpecSheet";
import { company } from "../data/content";
import { aside, explore } from "../data/moduleExplore";
import { healthParams } from "../data/healthParams";
import { moduleStories, type SpecTableDef, type StatDef } from "../data/moduleStories";
import { modules, type ModuleId } from "../data/modules";
import { Closing } from "../sections/Closing";
import styles from "./ModulePage.module.css";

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
  dbw: [
    {
      title: "One box. Every motor.",
      text: "The motors on the clutch, brake, throttle and steering all report to a single driver box, powered by the tank's own 24 V battery.",
      image: { src: "/images/modules/dbw-block.webp", alt: "Block diagram of the control motors, motor driver box and battery" },
    },
    {
      title: "One console to drive.",
      text: "Joysticks, arm and disarm buttons, and a safety interlock key. All from the ground control station.",
      image: { src: "/images/modules/gcs-render.webp", alt: "Ground control station and its power supply" },
    },
  ],
  hmps: [],
  aware: [
    {
      title: "Seen from above.",
      text: "A PTZ camera on the cupola, four wide-angle cameras round the hull, and LiDAR underneath. Together they close every blind spot.",
      image: { src: "/images/modules/tank-top.webp", alt: "Top view line drawing of the tank" },
    },
  ],
  nsvt: [
    {
      title: "The gun you already have.",
      text: "SENTINEL adds a motorised drive to the tank's roof-mounted NSVT machine gun. It turns 360° and the operator keeps the final say.",
      image: { src: "/images/modules/nsvt-gun.webp", alt: "NSVT heavy machine gun shown from two angles" },
    },
  ],
  isr: [],
};

function formatStat(s: StatDef) {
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

function specTables(id: ModuleId): SpecTableDef[] {
  if (id !== "hmps") return moduleStories[id].specs;
  return [
    {
      title: "13 monitored parameters",
      columns: ["#", "Parameter", "Signal path", "Note"],
      rows: healthParams.map((p) => [String(p.n), p.name, p.chain.join(" → "), p.note]),
    },
  ];
}

export function ModulePage() {
  const { id } = useParams();
  const mod = modules.find((m) => m.id === id);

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
            <div className={`container-wide ${styles.sceneGrid}`} data-flip={i % 2 === 1 || undefined}>
              <Reveal y={12} className={styles.sceneCopy}>
                <h2 className={styles.sceneTitle}>{scene.title}</h2>
                <p className={styles.sceneText}>{scene.text}</p>
              </Reveal>
              <Reveal y={12} className={styles.sceneImage}>
                <img src={scene.image.src} alt={scene.image.alt} loading="lazy" decoding="async" />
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
            <Explorer items={exp.items} />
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
                  <HighlightVisual icon={h.icon} />
                  <h3 className={styles.colTitle}>{h.title}</h3>
                  <p className={styles.colText}>{h.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.specs} aria-labelledby="specs-title">
          <div className="container-wide">
            <h2 id="specs-title" className={styles.h2}>
              Specifications
            </h2>
            <SpecSheet tables={specTables(mod.id)} />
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
