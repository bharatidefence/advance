import type { ModuleId } from "./modules";

export type StatDef = {
  /** Large badge value — number (count-up) or short text. */
  value: number | string;
  prefix?: string;
  suffix?: string;
  label: string;
};

export type HighlightVisualId =
  | "remote-drive"
  | "manual-override"
  | "bolt-on"
  | "analog-digital"
  | "threshold-alert"
  | "socket-tap"
  | "coverage-360"
  | "edge-ai"
  | "night-detect"
  | "gun-lay"
  | "two-step"
  | "fail-safe"
  | "aerial-isr"
  | "threat-cue"
  | "data-relay";

export type HighlightDef = {
  visual: HighlightVisualId;
  title: string;
  text: string;
};

export type SpecTableDef = {
  title: string;
  columns: string[];
  rows: string[][];
};

export type ModuleStory = {
  id: ModuleId;
  headline: string;
  lede: string;
  stats: StatDef[];
  /** Scroll-scrubbed paragraph. Wrap words in *asterisks* to accent them. */
  beat: string;
  highlights: HighlightDef[];
  specs: SpecTableDef[];
};

export const moduleStories: Record<ModuleId, ModuleStory> = {
  dbw: {
    id: "dbw",
    headline: "Full mobility control from the operator console.",
    lede: "Electromechanical actuators work the vehicle's existing steering, brake, throttle and gear controls on command from the console.",
    stats: [
      { value: "Steer + brake", label: "Movement control" },
      { value: "Throttle + gears", label: "Speed and gear control" },
      { value: "Start / stop", label: "Remote engine control" },
      { value: "Optional autonomy", label: "When configured" },
    ],
    beat: "The operator commands mobility from *standoff*. Actuators work the vehicle's *existing controls* — and *manual override* is always available.",
    highlights: [
      { visual: "remote-drive", title: "Remote mobility", text: "Steer, brake, throttle and gears from the operator console." },
      { visual: "manual-override", title: "Operator in command", text: "Manual control overrides the system at any time." },
      { visual: "bolt-on", title: "No wiring cut", text: "Actuators work the existing controls. The installation is reversible." },
    ],
    specs: [],
  },

  hmps: {
    id: "hmps",
    headline: "Know the vehicle's condition before it becomes a fault.",
    lede: "HPMS converts analog engine and vehicle data into digital readings for real-time monitoring, enabling early fault detection and timely action. Available parameters vary by platform configuration.",
    stats: [
      { value: "Live", label: "Real-time telemetry" },
      { value: "Engine + fuel", label: "Critical readings" },
      { value: "Console", label: "Operator display" },
    ],
    beat: "HPMS turns platform readings into *live telemetry* at the console — so the operator acts *before a fault* becomes a mission risk.",
    highlights: [
      { visual: "analog-digital", title: "Live telemetry", text: "Engine and vehicle readings stream to the operator console." },
      { visual: "threshold-alert", title: "Early warning", text: "Operators see problems early and act before the mission is at risk." },
      { visual: "socket-tap", title: "Platform-configured", text: "Available readings depend on the host platform configuration." },
    ],
    specs: [],
  },

  aware: {
    id: "aware",
    headline: "Every direction. Day and night.",
    lede: "Day and thermal cameras fuse into one continuous panoramic view at the console. Onboard AI detects and tracks ground and aerial activity at the edge, with no cloud link.",
    stats: [
      { value: "360°", label: "Panoramic ground coverage" },
      { value: "Day + thermal", label: "Day and night imaging" },
      { value: "Edge AI", label: "Onboard detection and tracking" },
      { value: "Optional", label: "Overhead coverage" },
    ],
    beat: "One continuous panoramic view at the console — *day and night* — with *edge AI* that detects and tracks without a cloud link.",
    highlights: [
      { visual: "coverage-360", title: "Panoramic view", text: "Day and thermal cameras fuse into one continuous picture." },
      { visual: "edge-ai", title: "Edge AI", text: "Detection and tracking run onboard. No cloud link required." },
      { visual: "night-detect", title: "Day and night", text: "Thermal imaging keeps coverage when daylight ends." },
    ],
    specs: [],
  },

  nsvt: {
    id: "nsvt",
    headline: "Lay the weapon from the console. The operator decides.",
    lede: "Motorised actuation enables console-based NSVT gun positioning with human-in-the-loop firing control, automatic safe-state response on link loss, and full manual override.",
    stats: [
      { value: "Remote", label: "Weapon laying" },
      { value: "Human in the loop", label: "Operator authorisation" },
      { value: "Fail-safe", label: "Safe state on link loss" },
    ],
    beat: "The operator *lays the weapon* from the console. Every firing decision requires *human authorisation* — and on link loss the system goes to a *safe state*.",
    highlights: [
      { visual: "gun-lay", title: "Remote laying", text: "Motorised actuation lays the existing NSVT from the console." },
      { visual: "two-step", title: "Operator authorisation", text: "Every firing decision requires a human operator." },
      { visual: "fail-safe", title: "Fail-safe", text: "On loss of link, the weapon returns to a safe state. Manual operation is retained." },
    ],
    specs: [],
  },

  isr: {
    id: "isr",
    headline: "Eyes beyond the next ridge.",
    lede: "A vehicle-launched ISR drone enhances battlefield awareness through aerial surveillance, threat alerts, and airborne network relay. Availability depends on platform configuration.",
    stats: [
      { value: "Aerial ISR", label: "Extended awareness" },
      { value: "Threat alerts", label: "Early warning" },
      { value: "Data relay", label: "Airborne network extension" },
    ],
    beat: "A vehicle-launched drone extends *situational awareness*, cues *threat alerts*, and relays data across *mechanised fleets*.",
    highlights: [
      { visual: "aerial-isr", title: "Aerial ISR", text: "An aerial view of the battlefield beyond the next ridge." },
      { visual: "threat-cue", title: "Threat alerts", text: "Cues early warning for the formation." },
      { visual: "data-relay", title: "Data relay", text: "Acts as an airborne network extension when fitted." },
    ],
    specs: [],
  },
};
