import { useRef } from "react";
import { Tag, Tile, W, H, box, clamp, cx, lerp, useFrame } from "./shared";
import s from "./visuals.module.css";

/* ------------------------------------------------------------------ */
/* Remote drive: ground control station → tank, with live telemetry     */
/* ------------------------------------------------------------------ */
export function RemoteDrive() {
  const speed = useRef<HTMLSpanElement>(null);
  const gear = useRef<HTMLSpanElement>(null);
  const steer = useRef<HTMLSpanElement>(null);
  const lat = useRef<HTMLSpanElement>(null);
  const tankRef = useRef<HTMLImageElement>(null);

  const frame = useFrame((t) => {
    const v = 14 + 11 * Math.sin(t * 0.7) + 3 * Math.sin(t * 2.1);
    const g = v < 9 ? 1 : v < 17 ? 2 : v < 24 ? 3 : 4;
    const st = 9 * Math.sin(t * 0.9 + 0.6);
    if (speed.current) speed.current.textContent = `${Math.max(0, v).toFixed(0)}`;
    if (gear.current) gear.current.textContent = `${g}`;
    if (steer.current) steer.current.textContent = `${st >= 0 ? "R" : "L"} ${Math.abs(st).toFixed(0)}°`;
    if (lat.current) lat.current.textContent = `${(11 + 2 * Math.sin(t * 3.1)).toFixed(0)} ms`;
    if (tankRef.current) tankRef.current.style.transform = `translateX(${Math.sin(t * 0.7) * 1.5}px)`;
  }, 3);

  return (
    <Tile tone="light" frameRef={frame}>
      <div className={s.gridBg} />
      <img
        className={s.abs}
        style={box(138, 38, 176)}
        src="/images/hero-tank.png"
        alt=""
        loading="lazy"
        decoding="async"
        ref={tankRef}
      />
      <img
        className={cx(s.abs, s.card)}
        style={box(10, 62, 108)}
        src="/images/modules/gcs-render.webp"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <path className={cx(s.linkLine, s.flow)} d="M118 96 C 128 96, 130 112, 150 112" />
        <circle className={s.linkDot} cx={118} cy={96} r={2.6} />
        <circle className={s.linkDot} cx={150} cy={112} r={2.6} />
      </svg>
      <Tag at="tl">GCS-MOD1</Tag>
      <Tag at="tr">
        <span className={s.ok}>●</span> LINK <span ref={lat}>11 ms</span>
      </Tag>
      <div className={s.readouts}>
        <span>
          SPEED <b ref={speed}>0</b> <em>km/h</em>
        </span>
        <span>
          GEAR <b ref={gear}>1</b>
        </span>
        <span>
          STEER <b ref={steer}>R 0°</b>
        </span>
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Self-driving ready: top-view tank following a waypoint route         */
/* ------------------------------------------------------------------ */
const PATH: Array<[number, number]> = [[26, 150], [84, 128], [128, 138], [170, 92], [232, 82], [286, 44]];
const SEG = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const TOTAL = SEG.reduce((a, b) => a + b, 0);

function pathAt(d: number): { x: number; y: number; a: number; wp: number } {
  let rest = clamp(d, 0, TOTAL);
  for (let i = 0; i < SEG.length; i++) {
    if (rest <= SEG[i] || i === SEG.length - 1) {
      const f = rest / SEG[i];
      const [x0, y0] = PATH[i];
      const [x1, y1] = PATH[i + 1];
      return { x: lerp(x0, x1, f), y: lerp(y0, y1, f), a: Math.atan2(y1 - y0, x1 - x0), wp: i };
    }
    rest -= SEG[i];
  }
  return { x: PATH[0][0], y: PATH[0][1], a: 0, wp: 0 };
}

const OBSTACLES: Array<[number, number, number]> = [[104, 112, 7], [150, 128, 6], [208, 98, 5]];

export function AutoRoute() {
  const tank = useRef<SVGGElement>(null);
  const sweep = useRef<SVGPathElement>(null);
  const done = useRef<SVGPolylineElement>(null);
  const hud = useRef<HTMLSpanElement>(null);
  const wps = useRef<SVGGElement>(null);
  const smoothA = useRef<number | null>(null);

  const frame = useFrame((t) => {
    const loop = 15;
    const p = (t % loop) / loop;
    const d = clamp((p / 0.9) * TOTAL, 0, TOTAL);
    const here = pathAt(d);
    // ease the heading so turns look like a vehicle, not a pivot
    const target = here.a;
    const prev = smoothA.current ?? target;
    let diff = target - prev;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const a = prev + diff * 0.08;
    smoothA.current = a;
    // the drawing's nose points left, so add 180°
    tank.current?.setAttribute(
      "transform",
      `translate(${here.x.toFixed(1)} ${here.y.toFixed(1)}) rotate(${((a + Math.PI) * 180) / Math.PI})`,
    );
    sweep.current?.setAttribute("transform", `translate(${here.x.toFixed(1)} ${here.y.toFixed(1)}) rotate(${(t * 140) % 360})`);
    const pts = [PATH[0].join(",")];
    for (let i = 1; i <= here.wp; i++) pts.push(PATH[i].join(","));
    pts.push(`${here.x.toFixed(1)},${here.y.toFixed(1)}`);
    done.current?.setAttribute("points", pts.join(" "));
    if (wps.current) {
      Array.from(wps.current.children).forEach((el, i) => {
        el.setAttribute("class", i < here.wp || d >= TOTAL ? s.wpDone : s.wpTodo);
      });
    }
    if (hud.current) hud.current.textContent = d >= TOTAL ? "ROUTE COMPLETE" : `WP ${Math.min(here.wp + 1, 5)}/5`;
  }, 6);

  return (
    <Tile tone="light" frameRef={frame}>
      <div className={s.gridBg} />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <polyline className={s.planned} points={PATH.map((p) => p.join(",")).join(" ")} />
        <polyline ref={done} className={s.driven} points="" />
        {OBSTACLES.map(([x, y, r]) => (
          <g key={`${x}${y}`}>
            <circle className={s.obstacleHalo} cx={x} cy={y} r={r + 7} />
            <circle className={s.obstacle} cx={x} cy={y} r={r} />
          </g>
        ))}
        <g ref={wps}>
          {PATH.slice(1).map(([x, y]) => (
            <circle key={`${x}${y}`} className={s.wpTodo} cx={x} cy={y} r={3.4} />
          ))}
        </g>
        <path
          ref={sweep}
          className={s.lidar}
          d="M0 0 L52 -18 A55 55 0 0 1 52 18 Z"
        />
        <g ref={tank}>
          <image
            className={s.multiply}
            href="/images/modules/tank-top.webp"
            x={-36}
            y={-14.1}
            width={72}
            height={28.1}
          />
        </g>
      </svg>
      <Tag at="tl">
        <span className={s.acc}>AUTONOMY</span> <span ref={hud}>WP 1/5</span>
      </Tag>
      <Tag at="bl">LIDAR · OBSTACLE AVOIDANCE</Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Bolt-on: the clamp-on actuator pack on the real tank drawing         */
/* ------------------------------------------------------------------ */
const ACTUATORS = ["Engine start/stop", "Clutch", "Brake", "Throttle", "Steering L + R", "Gear selector", "Turret drive"];

export function BoltOn() {
  return (
    <Tile tone="light">
      <div className={s.gridBg} />
      <img
        className={s.abs}
        style={{ left: "30%", width: "70%", bottom: "5%" }}
        src="/images/modules/hero-dbw.webp"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <path className={s.bracketLine} d="M104 42 Q98 42 98 50 V84 Q98 92 92 92 Q98 92 98 100 V134 Q98 142 104 142" />
        <path className={cx(s.leaderHot, s.draw)} pathLength={1} d="M98 92 H128 L150 128" />
        <circle className={s.ping} cx={150} cy={128} r={9} />
        <circle className={s.pingDot} cx={150} cy={128} r={2.4} />
      </svg>
      <div className={s.list}>
        {ACTUATORS.map((a, i) => (
          <p key={a}>
            <i>{String(i + 1).padStart(2, "0")}</i>
            {a}
          </p>
        ))}
      </div>
      <Tag at="tl">
        <span className={s.hot}>7 CLAMP-ON ACTUATORS</span>
      </Tag>
      <Tag at="br">NO WIRES CUT · NO WELDING</Tag>
    </Tile>
  );
}
