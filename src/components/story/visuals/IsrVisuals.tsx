import { useId, useRef } from "react";
import { H, PhotoFigure, Tag, ThermalDefs, Tile, W, clamp, cover, cx, lerp, smooth, useFrame } from "./shared";
import s from "./visuals.module.css";

const T90 = "/images/India-OshoCorp-T90.jpg";

/* ------------------------------------------------------------------ */
/* Aerial ISR: day / thermal picture from beyond the next ridge         */
/* ------------------------------------------------------------------ */
export function AerialIsr() {
  return <DayThermal />;
}

/* ------------------------------------------------------------------ */
/* Threat cue: the aerial picture flags what the formation should see   */
/* ------------------------------------------------------------------ */
export function ThreatCue() {
  return (
    <PhotoFigure
      src={T90}
      tone="dark"
      badge="FROM THE ISR DRONE"
      foot="CUED TO THE FORMATION CONSOLE"
      callouts={[{ label: "Threat flagged", sub: "Early warning to the formation", x: 52, y: 55 }]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Data relay: the drone bridges two platforms when ground link is weak */
/* ------------------------------------------------------------------ */
export function DataRelay() {
  return (
    <PhotoFigure
      src="/images/modules/isr-drone.webp"
      fit="contain"
      tone="light"
      veil={false}
      badge="AIRBORNE RELAY"
      foot="WHEN THE GROUND LINK IS WEAK"
      callouts={[{ label: "Network hop", sub: "Extends the fleet link", x: 50, y: 82 }]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Day and thermal: the same frame from the EO and the IR camera        */
/* ------------------------------------------------------------------ */
export function DayThermal() {
  const id = useId().replace(/:/g, "");
  const c = cover(1024, 684);
  const [bx0, by0] = c.map(80, 178);
  const [bx1, by1] = c.map(978, 640);

  return (
    <Tile>
      <ThermalDefs id={id} />
      <img className={s.photo} src={T90} alt="" loading="lazy" decoding="async" />
      <div className={s.wipeClip}>
        <img
          className={s.photo}
          style={{ filter: `url(#${id}-iron)` }}
          src={T90}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className={s.wipeBar}>
        <span />
      </div>
      <div className={s.vignette} />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <g className={s.trackBox}>
          <path
            className={s.hudWhite}
            d={`M${bx0} ${by0 + 14} V${by0} H${bx0 + 14} M${bx1 - 14} ${by0} H${bx1} V${by0 + 14} M${bx1} ${by1 - 14} V${by1} H${bx1 - 14} M${bx0 + 14} ${by1} H${bx0} V${by1 - 14}`}
          />
        </g>
        <path className={s.hudWhite} d="M160 92 V108 M152 100 H168" />
        <circle className={s.hudWhite} cx={160} cy={100} r={14} />
      </svg>
      <Tag at="tl">
        <i className={s.dot} /> ISR-01 · GIMBAL STAB
      </Tag>
      <Tag at="tr">
        <span className={s.acc}>TRACK 01</span>
      </Tag>
      <Tag at="bl">DAY CAMERA</Tag>
      <Tag at="br">THERMAL</Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Jam resistant: frequency-hopping waterfall                           */
/* ------------------------------------------------------------------ */
const CH = 8;
const jamPos = (t: number) => 4.5 + 3.1 * Math.sin(t * 0.55);

export function HopWaterfall() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const linkRef = useRef<HTMLSpanElement>(null);
  const jamRef = useRef<HTMLSpanElement>(null);
  const keyRef = useRef<HTMLSpanElement>(null);
  const state = useRef({ last: 0, active: 2, hopAt: 0, hexAt: 0, dpr: 1, ctx: null as CanvasRenderingContext2D | null });

  const frame = useFrame((t) => {
    const cv = canvas.current;
    if (!cv) return;
    const st = state.current;
    if (!st.ctx) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = 320 * dpr;
      cv.height = 200 * dpr;
      st.ctx = cv.getContext("2d");
      if (st.ctx) {
        st.ctx.scale(dpr, dpr);
        st.ctx.fillStyle = "#08141a";
        st.ctx.fillRect(0, 0, 320, 200);
      }
      st.dpr = dpr;
    }
    const ctx = st.ctx;
    if (!ctx) return;
    const dpr = st.dpr;

    // advance the waterfall in ~30 fps steps
    if (t - st.last < 1 / 30) return;
    const steps = Math.max(1, Math.round((t - st.last) * 30));
    st.last = t;

    const top = 30;
    const chW = 320 / CH;
    const jam = jamPos(t);

    // pick a clear channel; hop every 0.9 s or when the jammer lands on us
    if (t - st.hopAt > 0.9 || Math.abs(st.active + 0.5 - jam) < 1.1) {
      let best = st.active;
      let bestScore = -1;
      for (let i = 0; i < CH; i++) {
        const d = Math.abs(i + 0.5 - jam);
        const score = d + ((i * 7 + Math.floor(t * 1.7)) % 5) * 0.35;
        if (i !== st.active && d > 1.5 && score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      if (best !== st.active) {
        st.active = best;
        st.hopAt = t;
      }
    }

    // scroll the existing image down
    const shift = steps * 2;
    ctx.drawImage(cv, 0, top * dpr, 320 * dpr, (200 - top - shift) * dpr, 0, top + shift, 320, 200 - top - shift);

    for (let r = 0; r < steps; r++) {
      const y = top + r * 2;
      for (let x = 0; x < 320; x += 2) {
        const u = x / chW;
        // receiver noise floor
        const floor = 0.07 + Math.random() * 0.16;
        ctx.fillStyle = `rgba(48,120,165,${floor})`;
        ctx.fillRect(x, y, 2.2, 2);
        // wide-band jammer
        const jv = Math.exp(-((u - jam) ** 2) / (2 * 0.6 * 0.6)) * (0.55 + Math.random() * 0.45);
        if (jv > 0.04) {
          ctx.fillStyle = `rgba(255,${Math.round(105 + jv * 90)},45,${Math.min(0.95, jv)})`;
          ctx.fillRect(x, y, 2.2, 2);
        }
        // narrow-band link carrier
        const off = Math.abs(u - (st.active + 0.5));
        if (off < 0.34) {
          const edge = 1 - smooth(0.2, 0.34, off);
          ctx.fillStyle = `rgba(110,225,255,${(0.55 + Math.random() * 0.45) * edge})`;
          ctx.fillRect(x, y, 2.2, 2);
        }
      }
    }

    // header: channel strip
    ctx.fillStyle = "#08141a";
    ctx.fillRect(0, 0, 320, top);
    ctx.font = "600 8.5px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < CH; i++) {
      const on = i === st.active;
      const jammed = Math.abs(i + 0.5 - jam) < 1.25;
      ctx.fillStyle = on ? "#5fd0f2" : jammed ? "#ff9a4d" : "rgba(255,255,255,0.42)";
      ctx.fillText(`CH${i + 1}`, i * chW + chW / 2, 20);
      if (on) {
        ctx.beginPath();
        ctx.moveTo(i * chW + chW / 2 - 4, 26);
        ctx.lineTo(i * chW + chW / 2 + 4, 26);
        ctx.lineTo(i * chW + chW / 2, 30);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < CH; i++) {
      ctx.moveTo(i * chW, top);
      ctx.lineTo(i * chW, 200);
    }
    ctx.stroke();

    if (linkRef.current) linkRef.current.textContent = `CH${st.active + 1}`;
    if (jamRef.current) jamRef.current.textContent = `CH${Math.min(CH, Math.max(1, Math.round(jam + 0.5)))}`;
    if (t - st.hexAt > 0.12 && keyRef.current) {
      st.hexAt = t;
      keyRef.current.textContent = Array.from({ length: 4 }, () =>
        Math.floor(Math.random() * 65535)
          .toString(16)
          .toUpperCase()
          .padStart(4, "0"),
      ).join(" ");
    }
  }, 6);

  return (
    <Tile frameRef={frame}>
      <canvas ref={canvas} className={s.canvas} />
      <div className={s.vignette} />
      <Tag at="tl">
        <span className={s.ok}>●</span> LINK <span ref={linkRef} className={s.acc}>CH3</span>
      </Tag>
      <Tag at="tr">
        <span className={s.warn}>▲ JAM</span> <span ref={jamRef} className={s.warn}>CH5</span>
      </Tag>
      <Tag at="bl">
        SECURE LINK <span ref={keyRef} className={s.dim}>PROTECTED</span>
      </Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Always comes home: tactical map with link-loss return-to-launch      */
/* ------------------------------------------------------------------ */
const HOME: [number, number] = [64, 150];
const ROUTE: Array<[number, number]> = [HOME, [112, 120], [166, 128], [212, 84], [262, 58]];
const LOST_AT = 0.86; // fraction of the outbound route when the link drops

function routePoint(u: number): [number, number] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const d = Math.hypot(ROUTE[i + 1][0] - ROUTE[i][0], ROUTE[i + 1][1] - ROUTE[i][1]);
    seg.push(d);
    total += d;
  }
  let dist = clamp(u) * total;
  for (let i = 0; i < seg.length; i++) {
    if (dist <= seg[i]) {
      const f = dist / seg[i];
      return [lerp(ROUTE[i][0], ROUTE[i + 1][0], f), lerp(ROUTE[i][1], ROUTE[i + 1][1], f)];
    }
    dist -= seg[i];
  }
  return ROUTE[ROUTE.length - 1];
}

/** Closed contour blob around (cx, cy). */
function contour(cx: number, cy: number, r: number, seed: number) {
  const pts: string[] = [];
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.16 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 3 + seed * 2.3) + 0.05 * Math.sin(a * 5 + seed * 0.7));
    pts.push(`${i ? "L" : "M"}${(cx + Math.cos(a) * rr * 1.25).toFixed(1)} ${(cy + Math.sin(a) * rr * 0.85).toFixed(1)}`);
  }
  return pts.join(" ") + "Z";
}

export function ReturnMap() {
  const droneRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPolylineElement>(null);
  const rtlRef = useRef<SVGLineElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const batRef = useRef<HTMLSpanElement>(null);
  const distRef = useRef<HTMLSpanElement>(null);
  const barsRef = useRef<SVGGElement>(null);
  const flashRef = useRef<HTMLSpanElement>(null);

  const frame = useFrame((t) => {
    const loop = 13;
    const p = t % loop;
    let pos: [number, number];
    let status = "OUTBOUND";
    let link = 1;
    let rtl = false;
    const outEnd = 5.4;
    const holdEnd = 6.6;
    const backEnd = 10.2;
    const trail: string[] = [];

    if (p < outEnd) {
      const u = (p / outEnd) * LOST_AT;
      pos = routePoint(u);
      const d = u / LOST_AT;
      link = d > 0.65 ? 1 - (d - 0.65) / 0.35 : 1;
      for (let k = 0; k <= 24; k++) trail.push(routePoint((k / 24) * u).join(","));
    } else if (p < holdEnd) {
      pos = routePoint(LOST_AT);
      status = "LINK LOST";
      link = 0;
      rtl = true;
      for (let k = 0; k <= 24; k++) trail.push(routePoint((k / 24) * LOST_AT).join(","));
    } else if (p < backEnd) {
      const lost = routePoint(LOST_AT);
      const f = smooth(0, 1, (p - holdEnd) / (backEnd - holdEnd));
      pos = [lerp(lost[0], HOME[0], f), lerp(lost[1], HOME[1], f)];
      status = "RETURN TO LAUNCH";
      link = 0;
      rtl = true;
      for (let k = 0; k <= 24; k++) trail.push(routePoint((k / 24) * LOST_AT).join(","));
    } else {
      pos = HOME;
      status = "LANDED";
      link = 1;
      for (let k = 0; k <= 24; k++) trail.push(routePoint((k / 24) * LOST_AT).join(","));
    }

    droneRef.current?.setAttribute("transform", `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)})`);
    trailRef.current?.setAttribute("points", trail.join(" "));
    if (rtlRef.current) {
      const lost = routePoint(LOST_AT);
      rtlRef.current.setAttribute("x1", String(lost[0]));
      rtlRef.current.setAttribute("y1", String(lost[1]));
      rtlRef.current.style.opacity = rtl ? "1" : "0";
    }
    if (statusRef.current) {
      statusRef.current.textContent = status;
      statusRef.current.className = cx(status === "LINK LOST" || status === "RETURN TO LAUNCH" ? s.warn : status === "LANDED" ? s.ok : s.acc);
    }
    const km = (Math.hypot(pos[0] - HOME[0], pos[1] - HOME[1]) / 150) * 5;
    if (distRef.current) distRef.current.textContent = `${km.toFixed(1)} km`;
    const flown = p < outEnd ? p / outEnd : p < holdEnd ? 1 : p < backEnd ? 1 + (p - holdEnd) / (backEnd - holdEnd) : 2;
    if (batRef.current) batRef.current.textContent = `${Math.round(100 - flown * 38)}%`;
    if (barsRef.current) {
      Array.from(barsRef.current.children).forEach((el, i) => {
        (el as SVGElement).style.opacity = link > (i + 0.5) / 4 || (link === 1 && p >= backEnd) ? "1" : "0.18";
      });
    }
    if (flashRef.current) flashRef.current.style.opacity = status === "LINK LOST" ? String(0.55 + 0.45 * Math.sin(t * 14)) : "0";
  }, 5.8);

  const contours = [
    [90, 130, 70, 1], [90, 130, 48, 1.4], [90, 130, 26, 2.1],
    [240, 70, 58, 3], [240, 70, 36, 3.6], [240, 70, 16, 4.2],
    [200, 160, 30, 5],
  ];

  return (
    <Tile frameRef={frame}>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <rect width={W} height={H} fill="#0b171c" />
        {Array.from({ length: 17 }, (_, i) => (
          <line key={`v${i}`} className={s.mapGrid} x1={i * 20} y1={0} x2={i * 20} y2={H} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`h${i}`} className={s.mapGrid} x1={0} y1={i * 20} x2={W} y2={i * 20} />
        ))}
        {contours.map(([x, y, r, seed], i) => (
          <path key={i} className={s.contour} d={contour(x, y, r, seed)} />
        ))}
        {[30, 60, 90, 120, 150].map((r) => (
          <circle key={r} className={s.range} cx={HOME[0]} cy={HOME[1]} r={r} />
        ))}
        <text className={s.mapText} x={HOME[0] + 152} y={HOME[1] + 11}>5 km</text>
        <polyline className={s.routePlan} points={ROUTE.map((p) => p.join(",")).join(" ")} />
        {ROUTE.slice(1).map(([x, y], i) => (
          <circle key={i} className={s.wp} cx={x} cy={y} r={2.6} />
        ))}
        <polyline ref={trailRef} className={s.trail} points="" />
        <line ref={rtlRef} className={s.rtl} x2={HOME[0]} y2={HOME[1]} style={{ opacity: 0 }} />
        <g transform={`translate(${HOME[0]} ${HOME[1]})`}>
          <circle className={s.pad} r={8} />
          <text className={s.padText} y={3.2} textAnchor="middle">H</text>
        </g>
        <g ref={droneRef}>
          <circle className={s.droneHalo} r={9} />
          <path className={s.droneArm} d="M-6 -6 L6 6 M6 -6 L-6 6" />
          {[[-6, -6], [6, -6], [-6, 6], [6, 6]].map(([x, y]) => (
            <circle key={`${x}${y}`} className={s.droneRotor} cx={x} cy={y} r={3.2} />
          ))}
          <rect className={s.droneBody} x={-3} y={-3} width={6} height={6} rx={1.6} />
        </g>
        <g ref={barsRef} transform="translate(0 0)">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} className={s.bar4} x={292 + i * 5} y={27 - (i + 1) * 4} width={3} height={(i + 1) * 4} rx={0.8} />
          ))}
        </g>
      </svg>
      <div className={s.vignette} />
      <Tag at="tl">
        <span ref={statusRef} className={s.acc}>OUTBOUND</span>
      </Tag>
      <Tag at="bl">
        DIST <span ref={distRef} className={s.acc}>0.0 km</span> · BATT <span ref={batRef} className={s.ok}>100%</span>
      </Tag>
      <span ref={flashRef} className={s.alertFlash} style={{ opacity: 0 }}>
        SIGNAL LOST · AUTO-RETURN
      </span>
    </Tile>
  );
}
