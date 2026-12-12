import { useEffect, useRef, useState, type ReactElement } from "react";
import { ModelOrbit } from "../ModelOrbit";
import type { ModuleId } from "../../data/modules";
import { useFrame } from "../story/visuals/shared";
import { cn } from "../../lib/cn";
import styles from "./ModuleStage.module.css";

type ModuleStageProps = {
  id: ModuleId;
  src: string;
  label: string;
  className?: string;
  eager?: boolean;
};

const DBW_CONTROLS = [
  "Engine start / stop",
  "Clutch",
  "Brake",
  "Throttle",
  "Steering",
  "Gear select",
  "Turret",
];

const HMPS_VITALS = [
  { k: "Coolant", unit: "°C", base: 84, amp: 2.5 },
  { k: "Oil", unit: "bar", base: 4.4, amp: 0.35 },
  { k: "RPM", unit: "", base: 1850, amp: 220 },
  { k: "Fuel", unit: "%", base: 62, amp: 3 },
];

const AWARE_SENSORS = ["EO/IR", "FLIR", "Wide ×4", "LiDAR", "AI"];

const NSVT_STEPS = ["Detect", "Track", "Confirm", "Authorise"];

function DbwChrome() {
  const [i, setI] = useState(0);
  const speed = useRef<HTMLSpanElement>(null);
  const link = useRef<HTMLSpanElement>(null);

  const frame = useFrame((t) => {
    const v = 10 + 16 * Math.abs(Math.sin(t * 0.5));
    if (speed.current) speed.current.textContent = `${v.toFixed(0)} km/h`;
    if (link.current) link.current.textContent = `${(8 + 4 * Math.sin(t * 2.2)).toFixed(0)} ms`;
  });

  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % DBW_CONTROLS.length), 1600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={styles.chrome} ref={frame}>
      <div className={styles.top}>
        <span className={styles.mode}>Remote drive</span>
        <span className={styles.sep} />
        <span>
          Link <b ref={link}>11 ms</b>
        </span>
        <span className={styles.sep} />
        <span>
          Speed <b ref={speed}>0 km/h</b>
        </span>
      </div>

      <div className={styles.dock}>
        <p className={styles.dockLabel}>
          <span className={styles.dockIndex}>{String(i + 1).padStart(2, "0")}</span>
          {DBW_CONTROLS[i]}
        </p>
        <div className={styles.pips} aria-hidden="true">
          {DBW_CONTROLS.map((name, n) => (
            <span key={name} className={cn(styles.pip, n === i && styles.pipOn)} />
          ))}
        </div>
        <p className={styles.dockHint}>Clamp-on actuator · no wires cut</p>
      </div>
    </div>
  );
}

function HmpsChrome() {
  const values = useRef<(HTMLSpanElement | null)[]>([]);
  const warn = useRef<HTMLSpanElement>(null);

  const frame = useFrame((t) => {
    const alert = t % 9 > 6.5;
    HMPS_VITALS.forEach((v, idx) => {
      const el = values.current[idx];
      if (!el) return;
      let n = v.base + v.amp * Math.sin(t * (0.6 + idx * 0.15));
      if (idx === 1 && alert) n = 2.1;
      el.textContent =
        v.unit === ""
          ? `${Math.round(n)}`
          : `${v.unit === "bar" ? n.toFixed(1) : Math.round(n)}${v.unit ? ` ${v.unit}` : ""}`;
    });
    if (warn.current) warn.current.dataset.on = alert ? "1" : "0";
  });

  return (
    <div className={styles.chrome} ref={frame}>
      <div className={styles.top}>
        <span className={styles.mode}>Health bus</span>
        <span className={styles.sep} />
        <span>13 parameters live</span>
        <span className={styles.warn} ref={warn} data-on="0">
          Pressure low
        </span>
      </div>

      <div className={styles.dock}>
        <ul className={styles.vitals}>
          {HMPS_VITALS.map((v, idx) => (
            <li key={v.k}>
              <span>{v.k}</span>
              <b
                ref={(el) => {
                  values.current[idx] = el;
                }}
              >
                —
              </b>
            </li>
          ))}
        </ul>
        <p className={styles.dockHint}>Analog gauges digitised · alert to console + BMS</p>
      </div>
    </div>
  );
}

function AwareChrome() {
  const sweep = useRef<HTMLDivElement>(null);
  const [sensor, setSensor] = useState(0);

  const frame = useFrame((t) => {
    if (sweep.current) sweep.current.style.transform = `rotate(${(t * 55) % 360}deg)`;
  });

  useEffect(() => {
    const id = window.setInterval(
      () => setSensor((n) => (n + 1) % AWARE_SENSORS.length),
      1800,
    );
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={styles.chrome} ref={frame}>
      <div className={styles.radar} aria-hidden="true">
        <span />
        <span />
        <div className={styles.sweep} ref={sweep} />
      </div>

      <div className={styles.top}>
        <span className={styles.mode}>360° awareness</span>
        <span className={styles.sep} />
        <span>
          Active <b>{AWARE_SENSORS[sensor]}</b>
        </span>
      </div>

      <div className={styles.dock}>
        <div className={styles.pips}>
          {AWARE_SENSORS.map((name, n) => (
            <span key={name} className={cn(styles.chip, n === sensor && styles.chipOn)}>
              {name}
            </span>
          ))}
        </div>
        <p className={styles.dockHint}>Surround cameras + LiDAR · AI tags threats onboard</p>
      </div>
    </div>
  );
}

function NsvtChrome() {
  const drone = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(0);

  const frame = useFrame((t) => {
    const u = (t % 7) / 7;
    if (drone.current) {
      drone.current.style.left = `${18 + u * 58}%`;
      drone.current.style.top = `${20 + Math.sin(u * Math.PI) * 12}%`;
    }
  });

  useEffect(() => {
    const id = window.setInterval(() => setStep((n) => (n + 1) % NSVT_STEPS.length), 1500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={styles.chrome} ref={frame}>
      <span className={styles.track} ref={drone} aria-hidden="true">
        <i />
      </span>

      <div className={styles.top}>
        <span className={styles.mode}>NSVT track</span>
        <span className={styles.sep} />
        <span className={styles.hold}>Fire safe · human in loop</span>
      </div>

      <div className={styles.dock}>
        <div className={styles.pips}>
          {NSVT_STEPS.map((name, n) => (
            <span key={name} className={cn(styles.chip, n === step && styles.chipOn)}>
              {String(n + 1).padStart(2, "0")} {name}
            </span>
          ))}
        </div>
        <p className={styles.dockHint}>Roof gun slews in under 2 s — two confirms before fire</p>
      </div>
    </div>
  );
}

function IsrChrome() {
  const [thermal, setThermal] = useState(false);
  const alt = useRef<HTMLSpanElement>(null);

  const frame = useFrame((t) => {
    if (alt.current)
      alt.current.textContent = `${(95 + 35 * Math.abs(Math.sin(t * 0.35))).toFixed(0)} m`;
  });

  useEffect(() => {
    const id = window.setInterval(() => setThermal((v) => !v), 3500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={styles.chrome} ref={frame}>
      <div className={cn(styles.feed, thermal && styles.feedIr)} aria-hidden="true">
        <img src="/images/platform-t72.jpg" alt="" loading="lazy" decoding="async" />
        <span>{thermal ? "Thermal" : "Day EO"}</span>
      </div>

      <div className={styles.top}>
        <span className={styles.mode}>ISR orbit</span>
        <span className={styles.sep} />
        <span>
          Alt <b ref={alt}>120 m</b>
        </span>
        <span className={styles.sep} />
        <span>
          Reach <b>5 km</b>
        </span>
      </div>

      <div className={styles.dock}>
        <p className={styles.dockLabel}>Live scout feed · auto-return armed</p>
        <p className={styles.dockHint}>Launch from the deck · day and night · share with the squadron</p>
      </div>
    </div>
  );
}

const CHROME: Record<ModuleId, () => ReactElement> = {
  dbw: DbwChrome,
  hmps: HmpsChrome,
  aware: AwareChrome,
  nsvt: NsvtChrome,
  isr: IsrChrome,
};

/** Clean per-module stage: 3D model stays primary; chrome is a slim dock, not floating cards. */
export function ModuleStage({ id, src, label, className, eager }: ModuleStageProps) {
  const Chrome = CHROME[id];
  return (
    <div className={cn(styles.stage, className)} data-module={id}>
      <ModelOrbit
        eager={eager}
        src={src}
        label={label}
        className={styles.model}
        showHint={false}
      />
      <Chrome />
    </div>
  );
}
