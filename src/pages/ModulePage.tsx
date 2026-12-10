import { Fragment, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Explorer } from "../components/module/Explorer";
import { ModelOrbit } from "../components/ModelOrbit";
import { Nav } from "../components/Nav";
import { Reveal } from "../components/Reveal";
import { HighlightVisual } from "../components/story/HighlightVisual";
import { SpecSheet } from "../components/story/SpecSheet";
import { company } from "../data/content";
import { models } from "../data/models";
import { aside, explore } from "../data/moduleExplore";
import { healthParams } from "../data/healthParams";
import { moduleStories, type SpecTableDef, type StatDef } from "../data/moduleStories";
import { modules, type ModuleId } from "../data/modules";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Closing } from "../sections/Closing";
import styles from "./ModulePage.module.css";

/** Second sticky tank only on wide layouts — mobile keeps a single hero model. */
const WIDE_MODULE = "(min-width: 1100px)";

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
      columns: ["#", "Parameter", "Unit", "Note"],
      rows: healthParams.map((p) => [String(p.n), p.name, p.unit || "—", p.note]),
    },
  ];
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
  const exp = explore[mod.id];
  const extra = aside[mod.id];
  const next = modules[mod.index % modules.length];
  const number = String(mod.index).padStart(2, "0");
  const src = modelFor(mod.id);

  return (
    <>
      <Nav />
      <main key={mod.id}>
        {!wide ? (
          <div className={`container-wide ${styles.stickyModel}`}>
            <ModelOrbit eager src={src} label={modelLabel(mod.id)} />
          </div>
        ) : null}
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
            {wide ? (
              <div className={styles.heroModel}>
                <ModelOrbit eager src={src} label={modelLabel(mod.id)} />
              </div>
            ) : null}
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

        <section className={styles.explore} aria-labelledby="explore-title">
          <div className="container-wide">
            <div className={styles.sectionHead}>
              <p className="eyebrow">{exp.eyebrow}</p>
              <h2 id="explore-title" className={styles.h2}>
                {exp.title}
              </h2>
              <p className={styles.hint}>{exp.hint}</p>
            </div>
            <div className={wide ? styles.exploreGrid : styles.exploreSolo}>
              <Explorer items={exp.items} />
              {wide ? (
                <ModelOrbit
                  eager
                  className={styles.exploreModel}
                  src={src}
                  label={modelLabel(mod.id)}
                />
              ) : null}
            </div>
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
