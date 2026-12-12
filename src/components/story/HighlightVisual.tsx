import type { ComponentType } from "react";
import type { HighlightVisualId } from "../../data/moduleStories";
import { BoltOn, ManualOverride, RemoteDrive } from "./visuals/DbwVisuals";
import { CoverageFallback, NightDetect, OfflineEdge } from "./visuals/AwareVisuals";
import { AnalogToDigital, SocketTap, ThresholdAlert } from "./visuals/HmpsVisuals";
import { AerialIsr, DataRelay, ThreatCue } from "./visuals/IsrVisuals";
import { FailSafe, GunLay, TwoStep } from "./visuals/NsvtVisuals";
import s from "./visuals/visuals.module.css";

/** One working display per highlight — keyed to the claim, not a generic icon. */
const visuals: Record<HighlightVisualId, ComponentType> = {
  "remote-drive": RemoteDrive,
  "manual-override": ManualOverride,
  "bolt-on": BoltOn,
  "analog-digital": AnalogToDigital,
  "threshold-alert": ThresholdAlert,
  "socket-tap": SocketTap,
  "coverage-360": CoverageFallback,
  "edge-ai": OfflineEdge,
  "night-detect": NightDetect,
  "gun-lay": GunLay,
  "two-step": TwoStep,
  "fail-safe": FailSafe,
  "aerial-isr": AerialIsr,
  "threat-cue": ThreatCue,
  "data-relay": DataRelay,
};

export function HighlightVisual({ visual }: { visual: HighlightVisualId }) {
  const Visual = visuals[visual];
  return (
    <div className={s.wrap} aria-hidden="true">
      <Visual />
    </div>
  );
}
