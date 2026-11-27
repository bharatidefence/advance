import { useRef } from "react";
import { Tag, Tile, W, H, clamp, cx, smooth, useFrame } from "./shared";
import s from "./visuals.module.css";

/* ------------------------------------------------------------------ */
/* Analog to digital: an oil-pressure dial becomes a live digital read  */
/* ------------------------------------------------------------------ */
const GC = { x: 84, y: 104, r: 66 };
const GMAX = 8; // bar
const ang = (v: number) => -135 + (clamp(v, 0, GMAX) / GMAX) * 270; // degrees, 0 = straight up
const pt = (a: number, r: number): [number, number] => {
  const rad = (a * Math.PI) / 180;
  return [GC.x + Math.sin(rad) * r, GC.y - Math.cos(rad) * r];
};
const arc = (a0: number, a1: number, r: number) => {
  const [x0, y0] = pt(a0, r);
  const [x1, y1] = pt(a1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

const pressure = (t: number) => 4.65 + 0.42 * Math.sin(t * 0.9) + 0.16 * Math.sin(t * 2.7) + 0.05 * Math.sin(t * 9);

export function AnalogToDigital() {
  const needle = useRef<SVGGElement>(null);
  const value = useRef<HTMLElement>(null);
  const spark = useRef<SVGPolylineElement>(null);
  const fill = useRef<SVGRectElement>(null);

  const frame = useFrame((t) => {
    const v = pressure(t);
    // a real needle lags and overshoots a little
    const lag = pressure(t - 0.12);
    needle.current?.setAttribute("transform", `rotate(${ang(lag).toFixed(2)} ${GC.x} ${GC.y})`);
    if (value.current) value.current.textContent = v.toFixed(2);
    const pts: string[] = [];
    for (let i = 0; i < 48; i++) {
      const vv = pressure(t - (47 - i) * 0.09);
      pts.push(`${(i / 47) * 118 + 176},${(134 - ((vv - 3.8) / 1.7) * 22).toFixed(1)}`);
    }
    spark.current?.setAttribute("points", pts.join(" "));
    fill.current?.setAttribute("width", String(clamp((v / GMAX) * 118, 0, 118).toFixed(1)));
  }, 2);

  const majors = Array.from({ length: GMAX + 1 }, (_, i) => i);
  const minors = Array.from({ length: GMAX * 5 + 1 }, (_, i) => i / 5);

  return (
    <Tile frameRef={frame}>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <radialGradient id="hv-bezel" cx="40%" cy="30%" r="80%">
            <stop offset="0" stopColor="#5a666d" />
            <stop offset="0.6" stopColor="#2a3338" />
            <stop offset="1" stopColor="#12181b" />
          </radialGradient>
          <radialGradient id="hv-face" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#1c2429" />
            <stop offset="1" stopColor="#0a0f12" />
          </radialGradient>
        </defs>
        <circle cx={GC.x} cy={GC.y} r={GC.r + 7} fill="url(#hv-bezel)" />
        <circle cx={GC.x} cy={GC.y} r={GC.r} fill="url(#hv-face)" />
        <path className={s.gaugeRed} d={arc(ang(6.5), ang(8), GC.r - 7)} />
        <path className={s.gaugeGreen} d={arc(ang(3.5), ang(6), GC.r - 7)} />
        {minors.map((v) => {
          const [x0, y0] = pt(ang(v), GC.r - 4);
          const [x1, y1] = pt(ang(v), GC.r - 9);
          return <line key={v} className={s.tickMinor} x1={x0} y1={y0} x2={x1} y2={y1} />;
        })}
        {majors.map((v) => {
          const [x0, y0] = pt(ang(v), GC.r - 4);
          const [x1, y1] = pt(ang(v), GC.r - 14);
          const [tx, ty] = pt(ang(v), GC.r - 23);
          return (
            <g key={v}>
              <line className={s.tickMajor} x1={x0} y1={y0} x2={x1} y2={y1} />
              <text className={s.gaugeNum} x={tx} y={ty + 3} textAnchor="middle">
                {v}
              </text>
            </g>
          );
        })}
        <text className={s.gaugeLabel} x={GC.x} y={GC.y + 22} textAnchor="middle">OIL PRESSURE</text>
        <text className={s.gaugeUnit} x={GC.x} y={GC.y + 31} textAnchor="middle">bar</text>
        <g ref={needle}>
          <path className={s.needleHand} d={`M${GC.x - 1.6} ${GC.y + 12} L${GC.x} ${GC.y - GC.r + 8} L${GC.x + 1.6} ${GC.y + 12} Z`} />
        </g>
        <circle cx={GC.x} cy={GC.y} r={5.5} fill="#2c353a" stroke="#6c7a82" strokeWidth={0.8} />
        <circle cx={GC.x} cy={GC.y} r={1.8} fill="#9aa8b0" />
        {/* signal arrow */}
        <path className={cx(s.signalLine, s.flow)} d="M156 104 H172" />
        <path className={s.signalHead} d="M170 99 L176 104 L170 109" />
        {/* digital panel */}
        <rect className={s.panel} x={176} y={44} width={134} height={128} rx={9} />
        <text className={s.panelLabel} x={186} y={60}>ENGINE OIL PRESSURE</text>
        <rect x={186} y={96} width={118} height={3} rx={1.5} fill="rgba(255,255,255,0.1)" />
        <rect ref={fill} className={s.meterFill} x={186} y={96} width={0} height={3} rx={1.5} />
        <text className={s.panelUnit} x={298} y={90} textAnchor="end">bar</text>
        <polyline ref={spark} className={s.spark} points="" transform="translate(10 0)" />
        <text className={s.panelFoot} x={186} y={150}>BOSCH PR15 · 32-BIT ADC</text>
        <circle cx={190} cy={163} r={2.4} className={s.okDot} />
        <text className={s.panelOk} x={197} y={166}>NORMAL</text>
      </svg>
      <div className={s.bigRead}>
        <i ref={value}>4.65</i>
      </div>
      <Tag at="tl">ANALOG</Tag>
      <Tag at="tr">DIGITAL</Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Instant alerts: a reading crosses its limit and goes out twice       */
/* ------------------------------------------------------------------ */
const LIMIT = 105;
const coolant = (t: number) => {
  const p = t % 10;
  return 86 + 2.2 * Math.sin(t * 1.3) + 0.8 * Math.sin(t * 4.1) + 24 * smooth(3.4, 5.6, p) * (1 - smooth(7.4, 9.4, p));
};
const CX0 = 12;
const CX1 = 308;
const CY0 = 70;
const CY1 = 150;
const yOf = (v: number) => CY1 - ((v - 70) / 50) * (CY1 - CY0);

export function ThresholdAlert() {
  const line = useRef<SVGPolylineElement>(null);
  const over = useRef<SVGPolylineElement>(null);
  const head = useRef<SVGCircleElement>(null);
  const val = useRef<HTMLElement>(null);
  const toast = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const c1 = useRef<HTMLSpanElement>(null);
  const c2 = useRef<HTMLSpanElement>(null);
  const fired = useRef(false);

  const frame = useFrame((t) => {
    const pts: string[] = [];
    const hot: string[] = [];
    const N = 90;
    for (let i = 0; i < N; i++) {
      const tt = t - (N - 1 - i) * 0.07;
      const v = coolant(tt);
      const x = CX0 + (i / (N - 1)) * (CX1 - CX0 - 6);
      const y = yOf(v);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      hot.push(v > LIMIT ? `${x.toFixed(1)},${y.toFixed(1)}` : "");
    }
    line.current?.setAttribute("points", pts.join(" "));
    // red segments only where the limit is exceeded
    const segs: string[] = [];
    let cur: string[] = [];
    pts.forEach((p, i) => {
      if (hot[i]) cur.push(p);
      else if (cur.length) {
        segs.push(cur.join(" "));
        cur = [];
      }
    });
    if (cur.length) segs.push(cur.join(" "));
    over.current?.setAttribute("points", segs.length ? segs[segs.length - 1] : "");
    const v = coolant(t);
    const last = pts[N - 1].split(",");
    head.current?.setAttribute("cx", last[0]);
    head.current?.setAttribute("cy", last[1]);
    head.current?.setAttribute("class", v > LIMIT ? s.headHot : s.headOk);
    if (val.current) {
      val.current.textContent = v.toFixed(0);
      val.current.className = v > LIMIT ? s.hotText : "";
    }

    const p = t % 10;
    const crossed = v > LIMIT;
    if (crossed && !fired.current && stamp.current) {
      fired.current = true;
      const d = new Date();
      stamp.current.textContent = d.toTimeString().slice(0, 8);
    }
    if (!crossed && p > 8) fired.current = false;
    toast.current?.classList.toggle(s.toastOn, crossed || (p > 5 && p < 7.6));
    c1.current?.classList.toggle(s.chipOn, crossed && p > 4.6);
    c2.current?.classList.toggle(s.chipOn, crossed && p > 5.1);
  }, 4.9);

  return (
    <Tile frameRef={frame}>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {[70, 80, 90, 100, 110, 120].map((v) => (
          <g key={v}>
            <line className={s.chartGrid} x1={CX0} x2={CX1} y1={yOf(v)} y2={yOf(v)} />
          </g>
        ))}
        <line className={s.limitLine} x1={CX0} x2={CX1} y1={yOf(LIMIT)} y2={yOf(LIMIT)} />
        <text className={s.limitText} x={CX0 + 2} y={yOf(LIMIT) - 3}>LIMIT {LIMIT} °C</text>
        <polyline ref={line} className={s.chartLine} points="" />
        <polyline ref={over} className={s.chartHot} points="" />
        <circle ref={head} className={s.headOk} r={3.2} cx={0} cy={0} />
      </svg>
      <div className={s.chartHead}>
        <span>COOLANT TEMP</span>
        <b>
          <em ref={val}>86</em> °C
        </b>
      </div>
      <div ref={toast} className={s.toast}>
        <strong>⚠ COOLANT TEMPERATURE HIGH</strong>
        <span ref={stamp}>--:--:--</span>
      </div>
      <div className={s.dest}>
        <span ref={c1} className={s.chip}>
          ✓ GCS CONSOLE
        </span>
        <span ref={c2} className={s.chip}>
          ✓ FORMATION BMS
        </span>
      </div>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* No wire cutting: signals tapped from the driver-panel socket         */
/* ------------------------------------------------------------------ */
const TAPS = [
  { pin: 3, label: "SPEED · PIN 3", sub: "24 V pulse → 1.2 kΩ", y: 58 },
  { pin: 8, label: "RPM", sub: "AC → filter → regulator", y: 86 },
  { pin: 15, label: "BATTERY", sub: "10 A bridge monitor", y: 114 },
  { pin: 22, label: "HORN / SMOKE", sub: "relay-switched", y: 142 },
];

export function SocketTap() {
  const px = (n: number) => 26 + ((n - 1) % 6) * 15;
  const py = (n: number) => 60 + Math.floor((n - 1) / 6) * 19;
  return (
    <Tile>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <text className={s.sockTitle} x={16} y={40}>DRIVER PANEL SOCKET</text>
        <rect className={s.shell} x={16} y={50} width={98} height={100} rx={12} />
        <path className={s.keyway} d="M56 50 V45 H74 V50" />
        {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => {
          const tap = TAPS.find((t) => t.pin === n);
          return <circle key={n} className={tap ? s.pinHot : s.pin} cx={px(n)} cy={py(n)} r={tap ? 3.8 : 3.2} />;
        })}
        <rect className={s.monitor} x={184} y={46} width={128} height={110} rx={9} />
        {TAPS.map((t, i) => (
          <g key={t.pin}>
            <path
              className={cx(s.wire, s.flow)}
              style={{ animationDelay: `${i * 0.2}s` }}
              d={`M${px(t.pin)} ${py(t.pin)} C ${px(t.pin) + 70} ${py(t.pin)}, 150 ${t.y}, 188 ${t.y}`}
            />
            <circle className={s.junction} cx={188} cy={t.y} r={2.4} />
            <text className={s.tapLabel} x={196} y={t.y - 1}>{t.label}</text>
            <text className={s.tapSub} x={196} y={t.y + 8}>{t.sub}</text>
          </g>
        ))}
        <text className={s.sockTitle} x={192} y={168}>FILTER → ADC → MCU</text>
      </svg>
      <Tag at="tl">
        <span className={s.ok}>●</span> TAPPED · NOT CUT
      </Tag>
      <Tag at="tr">SENTINEL</Tag>
    </Tile>
  );
}
