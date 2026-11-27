import { useEffect } from "react";
import { motion } from "motion/react";
import { company } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import styles from "./Splash.module.css";

type SplashProps = {
  onDone: () => void;
};

export function Splash({ onDone }: SplashProps) {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) {
      onDone();
      return;
    }
    const t = window.setTimeout(onDone, 2200);
    return () => window.clearTimeout(t);
  }, [onDone, reduced]);

  if (reduced) return null;

  return (
    <motion.div
      className={styles.splash}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className={styles.mark}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <img src="/logo.png" alt="" width={56} height={40} />
        <motion.p
          className={styles.name}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55 }}
        >
          {company.name}
        </motion.p>
        <motion.p
          className={styles.product}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
        >
          {company.product}
        </motion.p>
      </motion.div>
      <motion.div
        className={styles.wipe}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: 1.55, duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
        style={{ originY: 1 }}
      />
    </motion.div>
  );
}
