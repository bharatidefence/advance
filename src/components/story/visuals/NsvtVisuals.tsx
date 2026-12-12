import { useRef } from "react";
import { PhotoFigure, Tag, Tile, W, H, cx, useFrame } from "./shared";
import s from "./visuals.module.css";

/* ------------------------------------------------------------------ */
/* Remote laying: the existing roof gun, pointed from the console       */
/* ------------------------------------------------------------------ */
export function GunLay() {
  return (
    <PhotoFigure
      src="/images/modules/hero-nsvt.webp"
      badge="EXISTING NSVT"
      foot="MOTORISED LAY FROM THE CONSOLE"
      callouts={[{ label: "Laid from console", sub: "Azimuth + elevation", x: 68, y: 32 }]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Fail-safe: on link loss the weapon returns to a safe state           */
/* ------------------------------------------------------------------ */
export function FailSafe() {
  const state = useRef<HTMLSpanElement>(null);
  const frame = useFrame((t) => {
    const lost = t % 8 >= 3.4 && t % 8 < 7;
    if (state.current) {
      state.current.textContent = lost ? "SAFE STATE" : "ON STATION";
      state.current.className = lost ? s.ok : s.acc;
    }
  }, 5);

  return (
    <PhotoFigure
      src="/images/modules/nsvt-gun.webp"
      fit="contain"
      tone="light"
      veil={false}
      badge="LINK LOSS RESPONSE"
      foot="MANUAL OPERATION RETAINED"
      frameRef={frame}
      callouts={[{ label: "Returns to safe", sub: "When the link drops", x: 52, y: 78 }]}
    >
      <Tag at="tr">
        WEAPON <span ref={state} className={s.acc}>ON STATION</span>
      </Tag>
    </PhotoFigure>
  );
}

/* ------------------------------------------------------------------ */
/* Faster than reaction: lead-angle solution on a bearing scope         */
/* ------------------------------------------------------------------ */
const GUN = { x: 160, y: 176 };
const UNIT_M = 5.4; // metres per board unit
const VP = 185; // projectile speed in board units per second

export function LeadAngle() {
  const dTrail = useRef<SVGPolylineElement>(null);
  const drone = useRef<SVGGElement>(null);
  const los = useRef<SVGLineElement>(null);
  const aim = useRef<SVGLineElement>(null);
  const hit = useRef<SVGGElement>(null);
  const wedge = useRef<SVGPathElement>(null);
  const az = useRef<HTMLSpanElement>(null);
  const lead = useRef<HTMLSpanElement>(null);
  const rng = useRef<HTMLSpanElement>(null);
  const sweep = useRef<SVGLineElement>(null);

  const frame = useFrame((t) => {
    const loop = 8;
    const u = (t % loop) / loop;
    // drone crosses in front of the gun, slightly diving
    const x0 = 296;
    const y0 = 40;
    const vx = -26;
    const vy = 3.2;
    const tt = u * 9.2;
    const dx = x0 + vx * tt;
    const dy = y0 + vy * tt;

    // intercept: |D + v τ − G| = VP τ
    const rx = dx - GUN.x;
    const ry = dy - GUN.y;
    const a = vx * vx + vy * vy - VP * VP;
    const b = 2 * (rx * vx + ry * vy);
    const c = rx * rx + ry * ry;
    const disc = Math.max(0, b * b - 4 * a * c);
    const tau = Math.min(...[(-b + Math.sqrt(disc)) / (2 * a), (-b - Math.sqrt(disc)) / (2 * a)].filter((r) => r > 0));
    const ix = dx + vx * tau;
    const iy = dy + vy * tau;

    const angTo = (px: number, py: number) => Math.atan2(px - GUN.x, GUN.y - py);
    const aLos = angTo(dx, dy);
    const aAim = angTo(ix, iy);
    const leadDeg = ((aLos - aAim) * 180) / Math.PI;

    drone.current?.setAttribute("transform", `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    const trail: string[] = [];
    for (let k = 0; k <= 18; k++) {
      const q = Math.max(0, tt - k * 0.22);
      trail.push(`${(x0 + vx * q).toFixed(1)},${(y0 + vy * q).toFixed(1)}`);
    }
    dTrail.current?.setAttribute("points", trail.join(" "));
    los.current?.setAttribute("x2", dx.toFixed(1));
    los.current?.setAttribute("y2", dy.toFixed(1));
    aim.current?.setAttribute("x2", ix.toFixed(1));
    aim.current?.setAttribute("y2", iy.toFixed(1));
    hit.current?.setAttribute("transform", `translate(${ix.toFixed(1)} ${iy.toFixed(1)})`);
    // lead-angle wedge
    const r = 46;
    const p0 = [GUN.x + Math.sin(aLos) * r, GUN.y - Math.cos(aLos) * r];
    const p1 = [GUN.x + Math.sin(aAim) * r, GUN.y - Math.cos(aAim) * r];
    wedge.current?.setAttribute(
      "d",
      `M${GUN.x} ${GUN.y} L${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r} ${r} 0 0 ${aAim < aLos ? 0 : 1} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Z`,
    );
    if (az.current) az.current.textContent = `${(((aAim * 180) / Math.PI + 360) % 360).toFixed(1).padStart(5, "0")}°`;
    if (lead.current) lead.current.textContent = `${Math.abs(leadDeg).toFixed(1)}°`;
    if (rng.current) rng.current.textContent = `${(Math.hypot(rx, ry) * UNIT_M).toFixed(0)} m`;
    const sa = (t * 1.6) % (Math.PI * 2);
    sweep.current?.setAttribute("x2", (GUN.x + Math.sin(sa) * 150).toFixed(1));
    sweep.current?.setAttribute("y2", (GUN.y - Math.cos(sa) * 150).toFixed(1));
  }, 3.2);

  const rings = [40, 80, 120, 160];
  return (
    <Tile frameRef={frame}>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <rect width={W} height={H} fill="#0a1519" />
        {rings.map((r) => (
          <circle key={r} className={s.scopeRing} cx={GUN.x} cy={GUN.y} r={r} />
        ))}
        {Array.from({ length: 13 }, (_, i) => {
          const a = ((i - 6) * 15 * Math.PI) / 180;
          const r1 = 160;
          const r2 = i % 3 === 0 ? 152 : 156;
          return (
            <line
              key={i}
              className={s.scopeTick}
              x1={GUN.x + Math.sin(a) * r1}
              y1={GUN.y - Math.cos(a) * r1}
              x2={GUN.x + Math.sin(a) * r2}
              y2={GUN.y - Math.cos(a) * r2}
            />
          );
        })}
        <line ref={sweep} className={s.scopeSweep} x1={GUN.x} y1={GUN.y} x2={GUN.x} y2={GUN.y - 150} />
        <path ref={wedge} className={s.leadWedge} d="" />
        <polyline ref={dTrail} className={s.dTrail} points="" />
        <line ref={los} className={s.losLine} x1={GUN.x} y1={GUN.y} x2={GUN.x} y2={GUN.y} />
        <line ref={aim} className={s.aimLine} x1={GUN.x} y1={GUN.y} x2={GUN.x} y2={GUN.y} />
        <g ref={hit}>
          <circle className={s.hitRing} r={6} />
          <path className={s.hitCross} d="M-9 0 H-3 M3 0 H9 M0 -9 V-3 M0 3 V9" />
        </g>
        <g ref={drone}>
          <rect className={s.dTarget} x={-6} y={-6} width={12} height={12} />
          <path className={s.dMark} d="M-4 -2 H4 M0 -5 V3" />
        </g>
        <g transform={`translate(${GUN.x} ${GUN.y})`}>
          <path className={s.gunBase} d="M-9 6 H9 L6 -4 H-6 Z" />
          <circle className={s.gunPivot} r={3.2} />
        </g>
      </svg>
      <div className={s.vignette} />
      <Tag at="tl">
        AZ <span ref={az} className={s.warn}>000.0°</span>
      </Tag>
      <Tag at="tr">
        LEAD <span ref={lead} className={s.warn}>0.0°</span> · RNG <span ref={rng} className={s.acc}>0 m</span>
      </Tag>
      <Tag at="bl">
        <i className={s.swLos} /> LINE OF SIGHT <i className={s.swAim} /> AIM POINT
      </Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Human in the loop: fire only after the operator authorises it        */
/* ------------------------------------------------------------------ */
export function TwoStep() {
  return (
    <PhotoFigure
      src="/images/modules/gcs-render.webp"
      fit="contain"
      tone="light"
      veil={false}
      badge="HUMAN IN THE LOOP"
      foot="NO AUTONOMOUS FIRE"
      callouts={[
        { label: "1 · Confirm target", x: 30, y: 72 },
        { label: "2 · Authorise fire", x: 70, y: 72 },
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Everything logged: onboard engagement record                         */
/* ------------------------------------------------------------------ */
const ROWS = [
  ["14:02:11", "FPV 0.96", "OP-07", "2-STEP ✓", "DISCHARGE"],
  ["14:02:34", "FPV 0.93", "OP-07", "2-STEP ✓", "DISCHARGE"],
  ["14:03:02", "UNKNOWN 0.58", "OP-07", "REFUSED", "HELD"],
  ["14:03:40", "FPV 0.97", "OP-09", "2-STEP ✓", "DISCHARGE"],
];

export function EngagementLog() {
  return (
    <Tile>
      <div className={s.logHead}>
        <span>TIME</span>
        <span>TARGET</span>
        <span>OP</span>
        <span>AUTH</span>
        <span>RESULT</span>
      </div>
      <div className={s.logBody}>
        {ROWS.map((r, i) => (
          <div key={r[0]} className={s.logRow} style={{ animationDelay: `${i * 0.8}s` }}>
            {r.map((c, k) => (
              <span key={k} className={cx(k === 4 && (c === "HELD" ? s.dim : s.warn), k === 1 && s.acc, k === 3 && c === "REFUSED" && s.dim)}>
                {c}
              </span>
            ))}
          </div>
        ))}
      </div>
      <Tag at="tl">
        <i className={s.dot} /> ENGAGEMENT LOG
      </Tag>
      <Tag at="br">STORED ONBOARD</Tag>
    </Tile>
  );
}
