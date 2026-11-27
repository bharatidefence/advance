import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { images } from "../data/images";
import { modules, type ModuleId } from "../data/modules";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./TankDiagram.module.css";

type TankDiagramProps = {
  activeId?: ModuleId | null;
  onSelect?: (id: ModuleId) => void;
  className?: string;
};

export function TankDiagram({
  activeId = null,
  onSelect,
  className,
}: TankDiagramProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<ModuleId | null>(null);
  const reduced = usePrefersReducedMotion();
  const highlight = hovered ?? activeId;
  const hoverArt: Partial<Record<ModuleId, string>> = {
    dbw: images.heroTankDbw,
    hmps: images.heroTankHmps,
    aware: images.heroTankAware,
    nsvt: images.heroTankNsvt,
  };
  const hoverSrc = highlight ? hoverArt[highlight] : undefined;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        root.querySelector("[data-tank-stage]"),
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" },
      );
      gsap.fromTo(
        root.querySelectorAll("[data-line]"),
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: 1.05,
          stagger: 0.1,
          ease: "power2.out",
          delay: 0.3,
        },
      );
      gsap.fromTo(
        root.querySelectorAll("[data-node]"),
        { opacity: 0, scale: 0.7 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
          delay: 0.65,
        },
      );
    }, root);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={rootRef} className={cn(styles.root, className)}>
      <div className={styles.stage} data-tank-stage>
        <div className={styles.art}>
          {/* Sits behind the tank art; pops up from behind the hull on ISR hover */}
          <div className={styles.droneBox} aria-hidden="true">
            <div className={cn(styles.drone, highlight === "isr" && styles.droneUp)}>
              <img
                className={styles.droneImg}
                src={images.isrDrone}
                alt=""
                width={1000}
                height={565}
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
          <img
            className={cn(styles.tankImg, !hoverSrc && styles.tankVisible)}
            src={images.heroTank}
            alt="Technical line drawing of a main battle tank with SENTINEL modules"
            width={1024}
            height={576}
            fetchPriority="high"
          />
          {(Object.entries(hoverArt) as [ModuleId, string][]).map(([id, src]) => (
            <img
              key={id}
              className={cn(
                styles.tankImg,
                styles.tankOverlay,
                hoverSrc === src && styles.tankVisible,
              )}
              src={src}
              alt=""
              width={1024}
              height={576}
              decoding="async"
              loading="eager"
              aria-hidden="true"
            />
          ))}
        </div>

        <svg
          className={styles.overlay}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {modules.map((mod) => {
            const { x: x1, y: y1 } = mod.tankPoint;
            const { x: x2, y: y2 } = mod.labelOffset;
            const path = `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`;
            const active = highlight === mod.id;

            return (
              <g key={mod.id}>
                <path
                  data-line
                  d={path}
                  fill="none"
                  stroke={active ? "#087ea4" : "rgba(17,17,17,0.55)"}
                  strokeWidth={active ? 2.5 : 2}
                  pathLength={1}
                  /* "1 0" = solid; a lone "1" becomes "1 1" (dashed) in SVG */
                  strokeDasharray="1 0"
                  strokeDashoffset={reduced ? 0 : 1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  className={styles.line}
                />
                <circle
                  cx={x1}
                  cy={y1}
                  r={active ? 1.35 : 1.05}
                  fill={active ? "#087ea4" : "#111111"}
                  className={styles.anchor}
                />
                {active ? (
                  <circle
                    cx={x1}
                    cy={y1}
                    r="2.6"
                    fill="none"
                    stroke="#087ea4"
                    strokeWidth="0.35"
                    opacity="0.45"
                    className={styles.pulse}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div className={styles.labels} aria-label="SENTINEL modules">
        {modules.map((mod) => {
          const active = highlight === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              data-node
              className={cn(styles.node, active && styles.nodeActive)}
              style={{
                left: `${mod.labelOffset.x}%`,
                top: `${mod.labelOffset.y}%`,
                opacity: reduced ? 1 : undefined,
              }}
              onMouseEnter={() => setHovered(mod.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(mod.id)}
              onBlur={() => setHovered(null)}
              onClick={() => onSelect?.(mod.id)}
              aria-label={`${mod.name} — open module page`}
            >
              <span className={styles.nodeIndex}>{mod.index}</span>
              <span className={styles.nodeText}>
                <span className={styles.nodeShort}>{mod.short}</span>
                <span className={styles.nodeName}>{mod.name}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className={styles.mobileList}>
        {modules.map((mod) => (
          <button
            key={mod.id}
            type="button"
            className={cn(
              styles.mobileItem,
              highlight === mod.id && styles.nodeActive,
            )}
            onMouseEnter={() => setHovered(mod.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(mod.id)}
            onBlur={() => setHovered(null)}
            onClick={() => onSelect?.(mod.id)}
          >
            <span className={styles.nodeIndex}>{mod.index}</span>
            <span>{mod.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
