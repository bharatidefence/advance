import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { ExploreItem } from "../../data/moduleExplore";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { cn } from "../../lib/cn";
import styles from "./Explorer.module.css";

type ExplorerProps = {
  items: ExploreItem[];
};

/** A quiet two-column picker: a list on the left, the selected item's detail on the right. */
export function Explorer({ items }: ExplorerProps) {
  const [index, setIndex] = useState(0);
  const base = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const item = items[index];
  const compact = useMediaQuery("(max-width: 1099px)");

  const move = (to: number) => {
    const next = (to + items.length) % items.length;
    setIndex(next);
    tabs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      move(index + 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      move(index - 1);
    }
  };

  return (
    <div className={styles.explorer}>
      <div
        className={styles.list}
        role="tablist"
        aria-orientation={compact ? "horizontal" : "vertical"}
        onKeyDown={onKeyDown}
      >
        {items.map((it, i) => (
          <button
            key={it.label}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === index}
            aria-controls={`${base}-panel`}
            tabIndex={i === index ? 0 : -1}
            className={cn(styles.tab, i === index && styles.tabActive)}
            onClick={() => setIndex(i)}
            onPointerUp={(e) => (e.currentTarget as HTMLButtonElement).blur()}
          >
            <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.label}>{it.label}</span>
          </button>
        ))}
      </div>

      <div
        key={index}
        className={styles.panel}
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${index}`}
      >
        <p className={styles.count}>
          {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
        </p>
        <h3 className={styles.title}>{item.title}</h3>
        <p className={styles.text}>{item.text}</p>
        {item.facts?.length ? (
          <dl className={styles.facts}>
            {item.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </div>
  );
}
