import { motion } from "motion/react";
import { TankDiagram } from "../components/TankDiagram";
import { company } from "../data/content";
import { type ModuleId } from "../data/modules";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import styles from "./HeroDiagram.module.css";

type HeroDiagramProps = {
  onSelectModule: (id: ModuleId) => void;
};

export function HeroDiagram({ onSelectModule }: HeroDiagramProps) {
  const reduced = usePrefersReducedMotion();

  return (
    <section id="top" className={styles.hero} aria-label="SENTINEL overview">
      <div className={styles.atmosphere} aria-hidden="true">
        <span className={styles.orb} />
        <span className={styles.orbSoft} />
        {!reduced
          ? Array.from({ length: 18 }).map((_, i) => (
              <span
                key={i}
                className={styles.dot}
                style={{
                  left: `${8 + ((i * 37) % 84)}%`,
                  top: `${12 + ((i * 53) % 76)}%`,
                  animationDelay: `${(i % 9) * 0.35}s`,
                  animationDuration: `${5 + (i % 5)}s`,
                }}
              />
            ))
          : null}
      </div>

      <div className={styles.shell}>
        <div className={styles.copy}>
          <motion.p
            className="eyebrow"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            {company.name}
          </motion.p>

          <motion.h1
            className={styles.product}
            initial={reduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05 }}
          >
            {company.product}
          </motion.h1>

          <motion.p
            className={styles.tagline}
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
          >
            {company.tagline}
          </motion.p>
        </div>

        <motion.div
          className={styles.stage}
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.18 }}
        >
          <TankDiagram onSelect={onSelectModule} />
        </motion.div>
      </div>
    </section>
  );
}
