/**
 * Model files served from /public/models.
 *
 * `nsvt` (traverse + elevation drives) is BDIL's own, optimised from the CAD export
 * (35 MB → 0.5 MB). The raw CAD sources live in /source-models and are not shipped
 * with the site.
 *
 * `tank` is a procedurally modelled T-90S (hull, running gear, ERA, turret, 125 mm gun, NSVT
 * roof station named `weapon_station`). `drone` and `tablet` are CC0 placeholders
 * (tevy.dev: Quad-Rotor Recon Drone, Tablet Computer) — swap for official SENTINEL / BDIL
 * assets when ready.
 */
export const models = {
  tank: "/models/t90.glb",
  drone: "/models/drone.glb",
  tablet: "/models/tablet.glb",
  nsvt: "/models/nsvt-drives.glb",
} as const;
