/**
 * Displacement map for a refractive "liquid glass" slab.
 *
 * The slab is a rounded rectangle whose rim (the bezel) is a convex squircle
 * lens. For each pixel in the bezel we take the surface slope, refract a
 * vertical ray with Snell's law (air -> glass), and measure how far the ray
 * has shifted sideways by the time it leaves the bottom of the slab. That
 * shift is encoded into the R/G channels (128 = no shift) so an SVG
 * feDisplacementMap can bend whatever sits behind the glass.
 */
export interface GlassMapOptions {
  width: number;
  height: number;
  /** Corner radius in px. */
  radius: number;
  /** Width of the curved rim in px. */
  bezel: number;
  /** Glass thickness in px; deeper glass bends more. */
  thickness: number;
  /** Index of refraction (about 1.5 for glass). */
  ior: number;
}

export interface GlassMap {
  url: string;
  /** Peak sideways shift in px. */
  maxDisplacement: number;
}

export function createDisplacementMap(o: GlassMapOptions): GlassMap | null {
  const w = Math.max(1, Math.round(o.width));
  const h = Math.max(1, Math.round(o.height));
  const r = Math.min(o.radius, w / 2, h / 2);
  const bezel = Math.max(1, Math.min(o.bezel, w / 2, h / 2));

  // Displacement along the bezel, t = 0 at the outer edge, 1 at the inner edge.
  const N = 128;
  const profile = new Float32Array(N + 1);
  let max = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const inner = 1 - u ** 4;
    const height = inner ** 0.25; // convex squircle height, 0..1
    const slope = inner > 1e-6 ? u ** 3 * inner ** -0.75 : 1e3; // dh/dt
    const theta1 = Math.atan(slope * (o.thickness / bezel));
    const theta2 = Math.asin(Math.sin(theta1) / o.ior);
    const shift = height * o.thickness * Math.tan(theta1 - theta2);
    profile[i] = shift;
    if (shift > max) max = shift;
  }
  if (max <= 0) return null;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(w, h);
  const px = image.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5 - w / 2;
      const cy = y + 0.5 - h / 2;
      const qx = Math.abs(cx) - (w / 2 - r);
      const qy = Math.abs(cy) - (h / 2 - r);
      const outside =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) -
        r;
      const d = -outside; // distance in from the edge

      let vx = 0;
      let vy = 0;
      if (d >= 0 && d < bezel) {
        // Outward normal of the rounded rectangle
        let nx: number;
        let ny: number;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          nx = (Math.sign(cx) * qx) / len;
          ny = (Math.sign(cy) * qy) / len;
        } else if (qx > qy) {
          nx = Math.sign(cx);
          ny = 0;
        } else {
          nx = 0;
          ny = Math.sign(cy);
        }
        const f = (d / bezel) * N;
        const i0 = Math.floor(f);
        const i1 = Math.min(N, i0 + 1);
        const m = (profile[i0] + (profile[i1] - profile[i0]) * (f - i0)) / max;
        // Rays bend toward the glass normal, so the pixel shows what lies
        // further in toward the centre.
        vx = -nx * m;
        vy = -ny * m;
      }

      const k = (y * w + x) * 4;
      px[k] = 128 + 127 * vx;
      px[k + 1] = 128 + 127 * vy;
      px[k + 2] = 128;
      px[k + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return { url: canvas.toDataURL("image/png"), maxDisplacement: max };
}