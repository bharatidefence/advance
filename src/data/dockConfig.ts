import type { DockModel } from "../components/ModuleDock";
import { surroundRig, vitalsScreen } from "../components/dockEffects";
import { models as modelFiles } from "./models";
import type { ModuleId } from "./modules";

/**
 * How each module's 3D model sits in the dock (home showcase + module pages).
 * `fit` is a fine-tune multiplier on top of the dock's automatic sizing, which gives
 * every model the same on-screen footprint (see ModuleDock). Leave at 1.0 unless one
 * looks off.
 */
export const dockConfig: Record<ModuleId, DockModel> = {
  dbw: { src: modelFiles.tank, fit: 1.0, rotation: [0.3, 0.6, 0] },
  hmps: { src: modelFiles.tablet, fit: 1.0, rotation: [0.12, -0.35, 0], effect: vitalsScreen },
  aware: { src: modelFiles.tank, fit: 1.0, rotation: [0.3, -0.7, 0], effect: surroundRig },
  nsvt: { src: modelFiles.nsvt, fit: 1.0, rotation: [0.28, -0.5, 0] },
  isr: { src: modelFiles.drone, fit: 1.0, rotation: [0.35, 0.4, 0] },
};
