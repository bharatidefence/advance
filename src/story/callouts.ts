import { healthParams, type HealthParam } from "../data/healthParams";

/**
 * Public callouts for the scroll story. Keep figures high-level — no private design detail.
 * Anchors are points on the T-72 model.
 */

/** A point on the tank in the GLB's own coordinates, or a named dynamic anchor. */
export type Anchor = [number, number, number] | "gun" | "drone";

export type StepDef = { title: string; text: string; from: number };

export type Callout = {
  id: string;
  /** Index into CHAPTERS. */
  chapter: number;
  kind: "spec" | "live" | "steps" | "feed" | "alert";
  /** Share of the chapter's hold at which it appears (0 … 1). */
  at: number;
  tag: string;
  title: string;
  /** Headline figure shown on the right of the title row. */
  big?: string;
  lines?: string[];
  anchor?: Anchor;
  /** HealthParam id for live readings. */
  live?: string;
  steps?: StepDef[];
};

/** Which screen edge carries each chapter's column of callouts (opposite the copy). */
export const COLUMN_SIDE: ("left" | "right")[] = ["right", "left", "right", "left", "right"];

/**
 * Card entrance is packed into a short cascade at the start of each chapter hold
 * so one scroll reveals the full sequence (same fade/slide per card).
 */
const C = (i: number, gap = 0.028, start = 0.02) => start + i * gap;

export const CALLOUTS: Callout[] = [
  /* ---- 01 Drive-by-Wire: the seven actuators ---- */
  { id: "dbw-engine", chapter: 0, kind: "spec", at: C(0), tag: "01", title: "Engine start / stop", big: "20 s", lines: ["Remote start and stop", "Shutdown time · idle 800 RPM"], anchor: [-60, 31, 6] },
  { id: "dbw-clutch", chapter: 0, kind: "spec", at: C(1), tag: "02", title: "Clutch", big: "65°", lines: ["Held steady for consistent engagement", "Full travel"], anchor: [38, 26, -2] },
  { id: "dbw-brake", chapter: 0, kind: "spec", at: C(2), tag: "03", title: "Brake", big: "75°", lines: ["Full remote braking authority", "Strongest control in the kit"], anchor: [38, 26, 14] },
  { id: "dbw-throttle", chapter: 0, kind: "spec", at: C(3), tag: "04", title: "Throttle", big: "60°", lines: ["Steady engine speed", "Holds over rough ground"], anchor: [30, 29, 6] },
  { id: "dbw-steer", chapter: 0, kind: "spec", at: C(4), tag: "05", title: "Steering L + R", big: "2 × 90°", lines: ["Independent left and right tracks", "Clean remote turns"], anchor: [44, 24, 6] },
  { id: "dbw-gear", chapter: 0, kind: "spec", at: C(5), tag: "06", title: "Gear selection", big: "350 mm", lines: ["Shifts with clutch interlock", "Highway and top gears"], anchor: [22, 30, 0] },
  { id: "dbw-turret", chapter: 0, kind: "spec", at: C(6), tag: "07", title: "Main gun turret", big: "Aim", lines: ["Fine aim and rapid traverse", "Remote from the console"], anchor: [-13, 40, 6] },

  /* ---- 02 Health Monitoring: live readings from the real parameters ---- */
  { id: "hm-gps", chapter: 1, kind: "live", at: C(0), tag: "10", title: "GPS position & heading", live: "gps", anchor: [-30, 58, 0] },
  { id: "hm-coolant", chapter: 1, kind: "live", at: C(1), tag: "01", title: "Coolant temperature", live: "coolant", anchor: [-46, 32, 6] },
  { id: "hm-oilp", chapter: 1, kind: "live", at: C(2), tag: "03", title: "Engine oil pressure", live: "oilp", anchor: [-54, 30, 14] },
  { id: "hm-rpm", chapter: 1, kind: "live", at: C(3), tag: "05", title: "Engine RPM", live: "rpm", anchor: [-38, 31, -2] },
  { id: "hm-transp", chapter: 1, kind: "live", at: C(4), tag: "04", title: "Transmission oil pressure", live: "transp", anchor: [-66, 27, 6] },
  { id: "hm-fuel", chapter: 1, kind: "live", at: C(5), tag: "09", title: "Fuel level (L / R)", live: "fuel", anchor: [-30, 26, 32] },
  { id: "hm-alert", chapter: 1, kind: "alert", at: C(6), tag: "11", title: "Emergency alert", lines: ["Transmission oil pressure low", "Sent to operator console + formation BMS"] },

  /* ---- 03 360° Awareness: the sensor suite ---- */
  { id: "aw-cam01", chapter: 2, kind: "spec", at: C(0), tag: "CAM-01", title: "EO/IR PTZ", big: "360°", lines: ["Commander's cupola · long range", "Auto-zooms on small FPV drones"], anchor: [-13, 52, 16] },
  { id: "aw-cam02", chapter: 2, kind: "spec", at: C(1), tag: "CAM-02", title: "FLIR DVE", big: "~60°", lines: ["Hull front, driver's compartment", "Night driving, obstacle avoidance"], anchor: [40, 27, 6] },
  { id: "aw-cam03", chapter: 2, kind: "spec", at: C(2), tag: "CAM-03", title: "Wide-angle", big: "4 × 120°", lines: ["Front, rear, left and right of hull", "AI reads all four feeds"], anchor: [8, 25, 36] },
  { id: "aw-cam04", chapter: 2, kind: "spec", at: C(3), tag: "CAM-04", title: "Zoom CCTV", big: "ZOOM", lines: ["Turret / commander position", "Check a target before engaging"], anchor: [-28, 45, -2] },
  { id: "aw-lidar", chapter: 2, kind: "spec", at: C(4), tag: "LiDAR", title: "Hull mount", big: "360°", lines: ["Full sphere · medium range", "Works in dust, smoke, darkness"], anchor: [14, 31, 6] },
  { id: "aw-radar", chapter: 2, kind: "spec", at: C(5), tag: "RADAR", title: "Optional air radar", big: "360°", lines: ["Commander's cupola · wide range", "All-weather tracking, cross-checks cameras"], anchor: [-13, 50, -6] },

  /* ---- 04 NSVT: roof gun ---- */
  { id: "ns-gun", chapter: 3, kind: "spec", at: C(0), tag: "01", title: "NSVT roof gun", big: "360°", lines: ["Continuous traverse", "Slews on target in < 2 s"], anchor: "gun" },
  {
    id: "ns-steps",
    chapter: 3,
    kind: "steps",
    at: 0.0,
    tag: "SEQ",
    title: "Engagement sequence",
    steps: [
      { title: "Detect", text: "AI classifies the drone", from: C(0) },
      { title: "Track", text: "Lead angle computed, gun slews", from: C(1) },
      { title: "Confirm target", text: "Operator step 1 of 2", from: C(2) },
      { title: "Authorise fire", text: "Operator step 2 of 2", from: C(3) },
      { title: "Log", text: "Time, target, operator, discharge", from: C(4) },
    ],
  },

  /* ---- 05 ISR drone ---- */
  { id: "isr-feed", chapter: 4, kind: "feed", at: C(0), tag: "ISR-1", title: "Live feed", anchor: "drone" },
  { id: "isr-range", chapter: 4, kind: "spec", at: C(1), tag: "01", title: "Radius", big: "5 km", lines: ["Line of sight", "Secure link to the vehicle"] },
  { id: "isr-time", chapter: 4, kind: "spec", at: C(2), tag: "02", title: "Endurance", big: "45 min", lines: ["~3 kg loaded · IP54", "Auto-return on signal loss or low battery"] },
  { id: "isr-payload", chapter: 4, kind: "spec", at: C(3), tag: "03", title: "Payload", big: "EO + IR", lines: ["Full HD day · thermal night", "Stabilised gimbal"] },
];

export const calloutsFor = (chapter: number) => CALLOUTS.filter((c) => c.chapter === chapter);

/* ------------------------------------------------------------------ */
/* Simulated live readings                                              */
/* ------------------------------------------------------------------ */

export const healthById = (id: string) => healthParams.find((p) => p.id === id) as HealthParam;

const seedOf = (id: string) => {
  let s = 0;
  for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 997;
  return s / 997 * 6.28;
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Demo reading for a health parameter at time t; `h` is the chapter hold progress. */
export function liveReading(p: HealthParam, t: number, h: number): number {
  const seed = seedOf(p.id);
  const mid = (p.min + p.max) / 2;
  const amp = (p.max - p.min) / 2;
  let v = mid + amp * (0.55 * Math.sin(t * 0.9 + seed) + 0.3 * Math.sin(t * 2.3 + seed * 1.7) + 0.15 * Math.sin(t * 5.1 + seed * 0.4));
  if (p.id === "transp") {
    // Pressure dips as the alert card joins the cascade.
    v = v + (7.2 + 0.15 * Math.sin(t * 3) - v) * smoothstep(0.12, 0.2, h);
  }
  return v;
}

export const isWarn = (id: string, h: number) => id === "transp" && h > 0.18;

export function formatReading(p: HealthParam, v: number): string {
  if (p.id === "gps") return `HDG ${String(Math.round(v)).padStart(3, "0")}`;
  return p.decimals ? v.toFixed(p.decimals) : String(Math.round(v));
}
