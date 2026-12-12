import { MathUtils } from "three";
import type { ModuleId } from "../data/modules";

/**
 * Scroll story: one pinned 3D tank that follows the scroll through the hero and five chapters.
 * Scroll position is measured in "units" (1 unit = one viewport height of scrolling).
 */

/** Chapters told while scrolling, in order. */
export const CHAPTERS: ModuleId[] = ["dbw", "hmps", "aware", "nsvt", "isr"];

/** [start, end] of the move into chapter k (hero → dbw, dbw → hmps, ...). */
export const TRANS: [number, number][] = [
  [0, 0.8],
  [1.9, 2.6],
  [3.7, 4.4],
  [5.5, 6.2],
  [7.3, 8.0],
];
export const TOTAL = 9.0;
/** Where the "#modules" nav anchor sits: the middle of the first chapter. */
export const MODULES_ANCHOR = 1.35;

/**
 * Phone timeline — roughly half the desktop distance so a thumb flick
 * can clear a chapter without endless scrubbing.
 */
export const TRANS_PHONE: [number, number][] = [
  [0, 0.4],
  [0.95, 1.3],
  [1.85, 2.2],
  [2.75, 3.1],
  [3.65, 4.0],
];
export const TOTAL_PHONE = 4.5;
export const MODULES_ANCHOR_PHONE = 0.7;

export type Timeline = {
  TRANS: [number, number][];
  TOTAL: number;
  MODULES_ANCHOR: number;
};

export const timelineFor = (narrow: boolean): Timeline =>
  narrow
    ? { TRANS: TRANS_PHONE, TOTAL: TOTAL_PHONE, MODULES_ANCHOR: MODULES_ANCHOR_PHONE }
    : { TRANS, TOTAL, MODULES_ANCHOR };

export const clamp01 = (x: number) => MathUtils.clamp(x, 0, 1);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

export type Pose = {
  /** Tank centre in screen fractions (-1 … 1, +x right, +y up). */
  x: number;
  y: number;
  /** Tank length as a share of the viewport width. */
  w: number;
  yaw: number;
  pitch: number;
  /** Prop progress 0 … 1. */
  dome: number;
  drone: number;
  dbw: number;
  hmps: number;
  nsvt: number;
};

export type Layout = {
  poses: Pose[];
  /** Extra yaw gained while a chapter holds (scroll-driven turntable). */
  drift: number[];
  drone: { x: number; y: number; w: number };
  narrow: boolean;
};

const none = { dome: 0, drone: 0, dbw: 0, hmps: 0, nsvt: 0 };

export function layoutFor(narrow: boolean): Layout {
  if (narrow) {
    return {
      narrow,
      poses: [
        { x: 0, y: -0.2, w: 0.96, yaw: -1.2, pitch: 0.2, ...none },
        { x: 0, y: -0.45, w: 0.98, yaw: -0.55, pitch: 0.22, ...none, dbw: 1 },
        { x: 0, y: -0.5, w: 0.9, yaw: 2.35, pitch: 0.32, ...none, hmps: 1 },
        { x: 0, y: -0.42, w: 0.6, yaw: -1.0, pitch: 0.3, ...none, dome: 1 },
        { x: 0, y: -0.5, w: 0.9, yaw: 1.9, pitch: 0.3, ...none, nsvt: 1 },
        { x: 0, y: -0.58, w: 0.9, yaw: 1.15, pitch: 0.18, ...none, drone: 1 },
      ],
      drift: [0, 0.35, -0.35, 0.5, -0.3, 0.3],
      drone: { x: 0.05, y: -0.12, w: 0.22 },
    };
  }
  return {
    narrow,
    poses: [
      { x: 0, y: -0.12, w: 0.5, yaw: -1.2, pitch: 0.2, ...none },
      { x: 0.14, y: -0.06, w: 0.62, yaw: -0.55, pitch: 0.22, ...none, dbw: 1 },
      { x: -0.1, y: -0.1, w: 0.5, yaw: 2.35, pitch: 0.32, ...none, hmps: 1 },
      { x: 0.15, y: -0.12, w: 0.34, yaw: -1.0, pitch: 0.3, ...none, dome: 1 },
      { x: -0.1, y: -0.2, w: 0.5, yaw: 1.9, pitch: 0.3, ...none, nsvt: 1 },
      { x: 0.12, y: -0.3, w: 0.46, yaw: -1.15, pitch: 0.18, ...none, drone: 1 },
    ],
    drift: [0, 0.35, -0.35, 0.5, -0.3, 0.3],
    drone: { x: 0.14, y: 0.18, w: 0.12 },
  };
}

const NUM: (keyof Pose)[] = ["x", "y", "w", "yaw", "pitch"];
const PROPS: (keyof Pose)[] = ["dome", "drone", "dbw", "hmps", "nsvt"];

/** Tank pose for a scroll position. */
export function poseFor(u: number, layout: Layout): Pose {
  const { poses, drift } = layout;
  const { TRANS: T, TOTAL: tot } = timelineFor(layout.narrow);
  const at = (k: number, h: number): Pose => ({ ...poses[k], yaw: poses[k].yaw + drift[k] * h });

  for (let k = 0; k < T.length; k++) {
    const [a, b] = T[k];
    const holdStart = k === 0 ? 0 : T[k - 1][1];
    if (u < a) return at(k, k === 0 ? 0 : (u - holdStart) / (a - holdStart));
    if (u < b) {
      const t = (u - a) / (b - a);
      const from = at(k, k === 0 ? 0 : 1);
      const to = at(k + 1, 0);
      const move = easeInOut(t);
      const out = { ...from };
      NUM.forEach((key) => {
        out[key] = MathUtils.lerp(from[key], to[key], move);
      });
      PROPS.forEach((key) => {
        // Props arrive late in the move and leave early.
        const p = to[key] > from[key] ? smooth(0.2, 1, t) : smooth(0, 0.7, t);
        out[key] = MathUtils.lerp(from[key], to[key], p);
      });
      return out;
    }
  }
  const last = T[T.length - 1][1];
  return at(poses.length - 1, clamp01((u - last) / (tot - last)));
}

/** Visibility 0 … 1 of the copy block for chapter c (0-based). */
export function chapterVis(c: number, u: number, narrow = false): number {
  const { TRANS: T } = timelineFor(narrow);
  const [a, b] = T[c];
  const fadeIn = smooth(a + (b - a) * 0.5, b, u);
  const next = T[c + 1];
  const fadeOut = next ? smooth(next[0], next[0] + (next[1] - next[0]) * 0.5, u) : 0;
  return fadeIn * (1 - fadeOut);
}

/** Chapter shown in the progress rail: -1 while on the hero. */
export function chapterAt(u: number, narrow = false): number {
  const { TRANS: T } = timelineFor(narrow);
  if (u < (narrow ? 0.28 : 0.6)) return -1;
  for (let c = 0; c < T.length - 1; c++) {
    const mid = (T[c + 1][0] + T[c + 1][1]) / 2;
    if (u < mid) return c;
  }
  return T.length - 1;
}

/** Scroll unit to jump to for a chapter (just after its move completes). */
export const chapterScrollUnit = (c: number, narrow = false) => {
  const { TRANS: T } = timelineFor(narrow);
  return T[c][1] + (narrow ? 0.12 : 0.2);
};

/* ------------------------------------------------------------------ */
/* Points on the tank, in the GLB's own coordinates                     */
/* ------------------------------------------------------------------ */

/**
 * Coordinates are the export's own (gun toward +x, y up, z across), before the 90° turn baked
 * into the file — see `modelPoint` in the scene.
 */
export const ISR_PAD: [number, number, number] = [-72, 30, 6]; // rear deck launch pad

/** Progress 0 … 1 through chapter c's hold (the stretch where the tank stays put). */
export function chapterHold(c: number, u: number, narrow = false): number {
  const { TRANS: T, TOTAL: tot } = timelineFor(narrow);
  const a = T[c][1];
  const b = T[c + 1] ? T[c + 1][0] : tot;
  return clamp01((u - a) / (b - a));
}