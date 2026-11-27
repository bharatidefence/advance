import { useId } from "react";
import { Brackets, H, Tag, ThermalDefs, Tile, W, cover, cx } from "./shared";
import s from "./visuals.module.css";

/* ------------------------------------------------------------------ */
/* Sees in the dark: night-vision view with AI detections               */
/* ------------------------------------------------------------------ */
export function NightDetect() {
  const id = useId().replace(/:/g, "");
  const c = cover(1024, 667);
  const rect = (x0: number, y0: number, x1: number, y1: number) => {
    const [ax, ay] = c.map(x0, y0);
    const [bx, by] = c.map(x1, y1);
    return { x: ax, y: ay, w: bx - ax, h: by - ay };
  };
  const tank = rect(26, 128, 944, 504);
  const crew = rect(606, 150, 700, 244);

  return (
    <Tile>
      <ThermalDefs id={id} />
      <img
        className={s.photo}
        style={{ filter: `url(#${id}-nv) brightness(1.05)` }}
        src="/images/platform-t72.jpg"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div className={s.scanlines} />
      <div className={s.vignetteStrong} />
      <div className={s.sweep} />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <g className={cx(s.detect, s.detectA)}>
          <rect className={s.detBox} x={tank.x} y={tank.y} width={tank.w} height={tank.h} />
          <rect className={s.detLabelBg} x={tank.x} y={tank.y - 11} width={92} height={11} />
          <text className={s.detLabel} x={tank.x + 4} y={tank.y - 3}>ARMOURED VEH · 97%</text>
        </g>
        <g className={cx(s.detect, s.detectB)}>
          <rect className={s.detBox} x={crew.x} y={crew.y} width={crew.w} height={crew.h} />
          <rect className={s.detLabelBg} x={crew.x} y={crew.y - 11} width={64} height={11} />
          <text className={s.detLabel} x={crew.x + 4} y={crew.y - 3}>PERSON · 91%</text>
        </g>
      </svg>
      <Brackets />
      <Tag at="tl">
        <i className={s.dot} /> <span className={s.ok}>NV</span> · AI ON
      </Tag>
      <Tag at="br">2 TRACKS</Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Works offline: everything runs on the vehicle, the link can be cut   */
/* ------------------------------------------------------------------ */
const SENSORS = ["EO / IR PTZ", "FLIR DVE", "WIDE-ANGLE ×4", "ZOOM CCTV", "LiDAR"];

export function OfflineEdge() {
  const y0 = 38;
  const gap = 25;
  return (
    <Tile>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {SENSORS.map((n, i) => {
          const y = y0 + i * gap;
          return (
            <g key={n}>
              <rect className={s.node} x={10} y={y - 9} width={76} height={18} rx={4} />
              <text className={s.nodeText} x={48} y={y + 3} textAnchor="middle">{n}</text>
              <path
                className={cx(s.wire, s.flow)}
                style={{ animationDelay: `${i * 0.15}s` }}
                d={`M86 ${y} C 106 ${y}, 108 100, 128 100`}
              />
            </g>
          );
        })}
        <rect className={s.core} x={128} y={66} width={72} height={68} rx={8} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <line className={s.pinLine} x1={142 + i * 14} y1={60} x2={142 + i * 14} y2={66} />
            <line className={s.pinLine} x1={142 + i * 14} y1={134} x2={142 + i * 14} y2={140} />
          </g>
        ))}
        <text className={s.coreTitle} x={164} y={92} textAnchor="middle">EDGE</text>
        <text className={s.coreTitle} x={164} y={104} textAnchor="middle">COMPUTER</text>
        <text className={s.coreSub} x={164} y={120} textAnchor="middle">detect · classify · track</text>
        <path className={cx(s.wire, s.flow)} d="M200 88 H226" />
        <path className={cx(s.wire, s.flow)} d="M200 112 H226" />
        <rect className={s.node} x={226} y={74} width={84} height={18} rx={4} />
        <text className={s.nodeText} x={268} y={86} textAnchor="middle">OPERATOR DISPLAY</text>
        <rect className={s.node} x={226} y={102} width={84} height={18} rx={4} />
        <text className={s.nodeText} x={268} y={114} textAnchor="middle">NSVT CUE</text>
        {/* radio link, cut */}
        <path className={s.cutLine} d="M214 40 H302" />
        <text className={s.cutLabel} x={258} y={32} textAnchor="middle">RADIO LINK</text>
        <g className={s.jam}>
          <line className={s.cutX} x1={252} y1={34} x2={264} y2={46} />
          <line className={s.cutX} x1={264} y1={34} x2={252} y2={46} />
        </g>
        <text className={s.coreSub} x={258} y={58} textAnchor="middle" style={{ fill: "#ff9a4d" }}>JAMMED</text>
      </svg>
      <Tag at="tl">
        <span className={s.ok}>●</span> LOCAL AI · RUNNING
      </Tag>
      <Tag at="bl">NO DATALINK NEEDED FOR DETECTION</Tag>
    </Tile>
  );
}

/* ------------------------------------------------------------------ */
/* Fails gracefully: sensor coverage stays when the AI layer drops      */
/* ------------------------------------------------------------------ */
// The top-view drawing is 1280 × 500 with the nose on the left.
const TK = { x: 44, y: 54, k: 0.178 };
const tx = (x: number) => TK.x + x * TK.k;
const ty = (y: number) => TK.y + y * TK.k;

function cone(ax: number, ay: number, dirDeg: number, spanDeg: number, r: number) {
  const a0 = ((dirDeg - spanDeg / 2) * Math.PI) / 180;
  const a1 = ((dirDeg + spanDeg / 2) * Math.PI) / 180;
  return `M${ax} ${ay} L${ax + Math.cos(a0) * r} ${ay + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${ax + Math.cos(a1) * r} ${ay + Math.sin(a1) * r} Z`;
}

export function CoverageFallback() {
  const hullX = tx(640);
  const hullY = ty(250);
  const cupX = tx(825);
  const cupY = ty(340);
  return (
    <Tile tone="light">
      <div className={s.gridBg} />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {/* four wide-angle cameras, ~120° each */}
        <path className={s.coneWide} d={cone(tx(350), ty(250), 180, 120, 62)} />
        <path className={s.coneWide} d={cone(tx(1215), ty(250), 0, 120, 62)} />
        <path className={s.coneWide} d={cone(hullX, ty(455), 90, 120, 62)} />
        <path className={s.coneWide} d={cone(hullX, ty(40), 270, 120, 62)} />
        {/* FLIR driver camera, ~60° forward */}
        <path className={s.coneFlir} d={cone(tx(400), ty(215), 180, 60, 98)} />
        {/* PTZ on the cupola: 360° */}
        <circle className={s.ptz} cx={cupX} cy={cupY} r={74} />
        {/* LiDAR sphere */}
        <circle className={s.lidarRing} cx={hullX} cy={hullY} r={52} />
        <image className={s.multiply} href="/images/modules/tank-top.webp" x={TK.x} y={TK.y} width={1280 * TK.k} height={500 * TK.k} />
        <circle className={s.sensorDot} cx={cupX} cy={cupY} r={2.6} />
        <circle className={s.sensorDot} cx={tx(350)} cy={ty(250)} r={2} />
        <circle className={s.sensorDot} cx={tx(1215)} cy={ty(250)} r={2} />
        <circle className={s.sensorDot} cx={hullX} cy={ty(455)} r={2} />
        <circle className={s.sensorDot} cx={hullX} cy={ty(40)} r={2} />
        {/* AI layer: threat tags that disappear when the AI stops */}
        <g className={s.aiLayer}>
          {[
            [34, 38, "FPV"],
            [276, 150, "UAV"],
            [24, 150, "VEH"],
          ].map(([x, y, label]) => (
            <g key={String(label)}>
              <path className={s.threat} d={`M${x} ${Number(y) - 5} L${Number(x) + 5} ${Number(y) + 4} L${Number(x) - 5} ${Number(y) + 4} Z`} />
              <text className={s.threatText} x={Number(x) + 8} y={Number(y) + 3}>{label}</text>
            </g>
          ))}
        </g>
      </svg>
      <Tag at="tl" className={s.stack}>
        <span className={s.aiOn}>AI ON · THREATS TAGGED</span>
        <span className={s.aiOff}>AI OFF · SENSORS STILL LIVE</span>
      </Tag>
      <Tag at="bl">
        <i className={s.swatchWide} /> WIDE ×4 <i className={s.swatchFlir} /> FLIR <i className={s.swatchPtz} /> PTZ
      </Tag>
    </Tile>
  );
}
