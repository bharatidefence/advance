/**
 * Model files served from /public/models.
 *
 * `tank` is the T-72 with the NSVT roof gun already attached in the GLB (PNG textures).
 * `drone` is the animated camera quadcopter (hover clip kept; exploded/step clips stripped).
 * Raw source: source-models/animated_drone_with_camera_free.glb. Optimised to webp + meshopt.
 */
export const models = {
  tank: "/models/t72.glb",
  drone: "/models/drone.glb",
} as const;
