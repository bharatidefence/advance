import type { ComponentType } from "react";
import type { HighlightDef } from "../../data/moduleStories";
import { AutoRoute, BoltOn, RemoteDrive } from "./visuals/DbwVisuals";
import { CoverageFallback, NightDetect, OfflineEdge } from "./visuals/AwareVisuals";
import { AnalogToDigital, SocketTap, ThresholdAlert } from "./visuals/HmpsVisuals";
import { DayThermal, HopWaterfall, ReturnMap } from "./visuals/IsrVisuals";
import { EngagementLog, LeadAngle, TwoStep } from "./visuals/NsvtVisuals";
import s from "./visuals/visuals.module.css";

type Icon = HighlightDef["icon"];

/** Each highlight is shown as a working display built from the project's own imagery. */
const visuals: Record<Icon, ComponentType> = {
  remote: RemoteDrive,
  bot: AutoRoute,
  bolt: BoltOn,
  gauge: AnalogToDigital,
  bell: ThresholdAlert,
  plug: SocketTap,
  eye: CoverageFallback,
  moon: NightDetect,
  chip: OfflineEdge,
  zap: LeadAngle,
  user: TwoStep,
  log: EngagementLog,
  thermal: DayThermal,
  lock: HopWaterfall,
  home: ReturnMap,
};

export function HighlightVisual({ icon }: { icon: Icon }) {
  const Visual = visuals[icon];
  return (
    <div className={s.wrap} aria-hidden="true">
      <Visual />
    </div>
  );
}
