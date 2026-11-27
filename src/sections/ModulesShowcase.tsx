import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ModuleDock } from "../components/ModuleDock";
import { RevealText } from "../components/RevealText";
import { nsvtMarked } from "../components/dockEffects";
import { dockConfig } from "../data/dockConfig";
import { models as modelFiles } from "../data/models";
import { modules } from "../data/modules";
import styles from "./ModulesShowcase.module.css";

// On the home showcase NSVT is shown as the tank with its roof gun marked;
// the NSVT module page keeps the drives model from the shared config.
const homeDock: typeof dockConfig = {
  ...dockConfig,
  nsvt: {
    src: modelFiles.tank,
    fit: 1.0,
    rotation: [0.12, 3.6, 0],
    effect: nsvtMarked,
  },
};

const dockModels = modules.map((m) => homeDock[m.id]);

/**
 * Sticky 3D dock in the centre columns; module copy scrolls past on both
 * sides. The module nearest the viewport centre is in focus and its model
 * grows into the dock.
 */
export function ModulesShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    let frame = 0;
    let lastActive = -2;

    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (!section) return;
      const vh = window.innerHeight || 1;
      const sectionRect = section.getBoundingClientRect();
      const sectionVisible =
        sectionRect.bottom > vh * 0.08 && sectionRect.top < vh * 0.92;

      let next = -1;
      if (sectionVisible) {
        const focusY = vh * 0.5;
        let best = Infinity;
        itemRefs.current.forEach((el, index) => {
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const distance = Math.abs(rect.top + rect.height * 0.5 - focusY);
          if (distance < best) {
            best = distance;
            next = index;
          }
        });
      }

      if (next !== lastActive) {
        lastActive = next;
        setActive(next);
      }
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  return (
    <section
      id="modules"
      ref={sectionRef}
      className={styles.section}
      aria-label="SENTINEL modules"
    >
      <div className={styles.stage}>
        <div className={styles.media}>
          <ModuleDock models={dockModels} activeIndex={active} />
        </div>

        <div className={styles.content}>
          {modules.map((mod, index) => (
            <article
              key={mod.id}
              id={mod.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              className={styles.item}
              aria-labelledby={`${mod.id}-title`}
              data-active={index === active || undefined}
            >
              <div className={styles.heading}>
                <p className={styles.count}>
                  ({String(mod.index).padStart(2, "0")})
                </p>
                <RevealText as="h2" id={`${mod.id}-title`} className={styles.title}>
                  {mod.name}
                </RevealText>
                <p className={styles.services}>
                  {mod.callouts.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </p>
              </div>

              <div className={styles.descWrap}>
                <RevealText className={styles.description}>{mod.body}</RevealText>
                <Link to={`/modules/${mod.id}`} className={styles.explore}>
                  Explore
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
