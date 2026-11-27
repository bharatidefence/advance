import * as THREE from "three";

export type DockEffectContext = {
  /** Group the effect may add helpers to; the model is centred at its origin. */
  root: THREE.Group;
  /** The cloned GLB scene. Materials swapped here fade with the model. */
  model: THREE.Object3D;
  /** Model bounding-box size in model units. */
  size: THREE.Vector3;
};

export type DockEffectInstance = {
  /** `alpha` is the reveal opacity for helpers the effect added to `root`. */
  update(time: number, alpha: number): void;
  dispose(): void;
};

export type DockEffect = (ctx: DockEffectContext) => DockEffectInstance | null;

const FONT = `"Segoe UI", system-ui, -apple-system, sans-serif`;

/* ------------------------------------------------------------------ */
/* Health monitoring — live vitals dashboard on the tablet screen      */
/* ------------------------------------------------------------------ */

type Ring = { label: string; unit: string; max: number; value: (t: number) => number; digits: number };
type Tile = {
  label: string;
  unit: string;
  value: (t: number) => number | string;
  digits?: number;
  bar?: (t: number) => number;
  warn?: boolean;
};

const wave = (t: number, speed: number, phase = 0) =>
  Math.sin(t * speed + phase) * 0.6 + Math.sin(t * speed * 2.3 + phase * 1.7) * 0.4;

const rings: Ring[] = [
  { label: "Engine temp", unit: "°C", max: 120, digits: 0, value: (t) => 88 + wave(t, 0.9) * 3 },
  { label: "Fuel", unit: "%", max: 100, digits: 0, value: (t) => 72 - ((t * 0.05) % 6) },
  { label: "Oil pressure", unit: "bar", max: 8, digits: 1, value: (t) => 4.3 + wave(t, 1.3, 1) * 0.3 },
  { label: "Speed", unit: "km/h", max: 70, digits: 0, value: (t) => 34 + wave(t, 0.6, 2) * 7 },
];

const tiles: Tile[] = [
  { label: "Engine RPM", unit: "rpm", digits: 0, value: (t) => 1850 + wave(t, 1.1, 3) * 180, bar: (t) => 0.55 + wave(t, 1.1, 3) * 0.06 },
  { label: "Battery", unit: "V", digits: 1, value: (t) => 27.6 + wave(t, 0.4, 4) * 0.2, bar: () => 0.86 },
  { label: "Coolant", unit: "°C", digits: 0, value: (t) => 84 + wave(t, 0.7, 5) * 2, bar: (t) => 0.62 + wave(t, 0.7, 5) * 0.02 },
  { label: "Hydraulics", unit: "bar", digits: 0, value: (t) => 182 + wave(t, 1.6, 6) * 4, bar: () => 0.74 },
  { label: "Transmission", unit: "°C", digits: 0, warn: true, value: (t) => 104 + wave(t, 0.5, 7) * 2.5, bar: (t) => 0.86 + wave(t, 0.5, 7) * 0.03 },
  { label: "Brake air", unit: "bar", digits: 1, value: (t) => 7.8 + wave(t, 0.9, 8) * 0.15, bar: () => 0.9 },
  { label: "Air filter", unit: "%", digits: 0, value: () => 92, bar: () => 0.92 },
  { label: "GPS", unit: "", value: (t) => `28.61°N  77.2${(Math.floor(t * 0.4) % 9) + 1}°E` },
  { label: "Engine hours", unit: "h", digits: 1, value: (t) => 1284.6 + t / 3600, bar: () => 0.4 },
];

const C = {
  bg: "#04121a",
  panel: "rgba(255,255,255,0.045)",
  line: "rgba(255,255,255,0.09)",
  text: "#e8f2f5",
  muted: "#7f97a0",
  ok: "#2fd384",
  warn: "#f5a524",
  ocean: "#26b3e3",
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawVitals(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#06202b");
  grad.addColorStop(1, C.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const pad = 56;

  // Header
  ctx.textBaseline = "middle";
  ctx.fillStyle = C.text;
  ctx.font = `700 40px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText("SENTINEL", pad, 74);
  ctx.fillStyle = C.muted;
  ctx.font = `500 32px ${FONT}`;
  ctx.fillText("/  Vehicle health", pad + 206, 76);

  const pulse = 0.55 + 0.45 * Math.sin(t * 4);
  ctx.textAlign = "right";
  ctx.fillStyle = C.text;
  ctx.font = `600 30px ${FONT}`;
  ctx.fillText("13 / 13 vitals", w - pad, 76);
  const liveX = w - pad - 250;
  ctx.fillStyle = C.ok;
  ctx.fillText("LIVE", liveX, 76);
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(liveX - 92, 75, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, 128);
  ctx.lineTo(w - pad, 128);
  ctx.stroke();

  // Ring gauges
  const ringTop = 158;
  const ringH = 330;
  const ringW = (w - pad * 2) / rings.length;
  const start = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  rings.forEach((ring, i) => {
    const v = ring.value(t);
    const cx = pad + ringW * i + ringW / 2;
    const cy = ringTop + 140;
    const r = 108;
    ctx.lineCap = "round";
    ctx.lineWidth = 20;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + sweep);
    ctx.stroke();
    ctx.strokeStyle = i === 3 ? C.ocean : C.ok;
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + sweep * THREE.MathUtils.clamp(v / ring.max, 0, 1));
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = C.text;
    ctx.font = `700 66px ${FONT}`;
    ctx.fillText(v.toFixed(ring.digits), cx, cy - 6);
    ctx.fillStyle = C.muted;
    ctx.font = `500 26px ${FONT}`;
    ctx.fillText(ring.unit, cx, cy + 48);
    ctx.fillStyle = C.text;
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText(ring.label.toUpperCase(), cx, ringTop + ringH - 24);
  });

  // Tiles
  const cols = 3;
  const gap = 20;
  const gridTop = ringTop + ringH + 16;
  const tileW = (w - pad * 2 - gap * (cols - 1)) / cols;
  const tileH = (h - gridTop - pad - gap * 2) / 3;
  tiles.forEach((tile, i) => {
    const x = pad + (i % cols) * (tileW + gap);
    const y = gridTop + Math.floor(i / cols) * (tileH + gap);
    const accent = tile.warn ? C.warn : C.ok;

    roundRect(ctx, x, y, tileW, tileH, 18);
    ctx.fillStyle = tile.warn ? "rgba(245,165,36,0.1)" : C.panel;
    ctx.fill();
    if (tile.warn) {
      ctx.strokeStyle = `rgba(245,165,36,${0.45 + 0.4 * Math.sin(t * 5) ** 2})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.textAlign = "left";
    ctx.fillStyle = C.muted;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText(tile.label.toUpperCase(), x + 26, y + 34);
    if (tile.warn) {
      ctx.textAlign = "right";
      ctx.fillStyle = C.warn;
      ctx.fillText("DRIFT", x + tileW - 26, y + 34);
      ctx.textAlign = "left";
    }

    const raw = tile.value(t);
    const text = typeof raw === "number" ? raw.toFixed(tile.digits ?? 0) : raw;
    ctx.fillStyle = tile.warn ? C.warn : C.text;
    ctx.font = typeof raw === "number" ? `700 50px ${FONT}` : `700 36px ${FONT}`;
    ctx.fillText(text, x + 26, y + tileH * 0.58);
    if (tile.unit) {
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = C.muted;
      ctx.font = `500 24px ${FONT}`;
      ctx.fillText(tile.unit, x + 26 + tw + 10, y + tileH * 0.6);
    }

    if (tile.bar) {
      const bx = x + 26;
      const by = y + tileH - 26;
      const bw = tileW - 52;
      roundRect(ctx, bx, by, bw, 8, 4);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fill();
      roundRect(ctx, bx, by, bw * THREE.MathUtils.clamp(tile.bar(t), 0, 1), 8, 4);
      ctx.fillStyle = accent;
      ctx.fill();
    }
  });
}

export const vitalsScreen: DockEffect = ({ model }) => {
  let screen: THREE.Mesh | undefined;
  model.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.name === "screen") screen = obj as THREE.Mesh;
  });
  if (!screen) return null;

  // The screen is a flat plane in local XZ without UVs; project them from its bounds.
  const geometry = screen.geometry.clone();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const pos = geometry.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - min.x) / (max.x - min.x || 1);
    uv[i * 2 + 1] = (max.z - pos.getZ(i)) / (max.z - min.z || 1);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  screen.geometry = geometry;

  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = Math.round(1440 * ((max.z - min.z) / (max.x - min.x || 1)));
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  screen.material = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: texture,
    roughness: 0.06,
    metalness: 0,
  });

  let lastDraw = -Infinity;
  const draw = (t: number) => {
    drawVitals(ctx, canvas.width, canvas.height, t);
    texture.needsUpdate = true;
  };
  draw(0);

  return {
    update(time) {
      if (time - lastDraw < 1 / 15) return;
      lastDraw = time;
      draw(time);
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
    },
  };
};

/* ------------------------------------------------------------------ */
/* 360° awareness — sensor dome, camera arcs, radar sweep, threat tags */
/* ------------------------------------------------------------------ */

type Faded = { material: THREE.Material; base: number };

function sweepTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createConicGradient(0, c, c);
  g.addColorStop(0, "rgba(232,119,34,0)");
  g.addColorStop(0.15, "rgba(232,119,34,0.7)");
  g.addColorStop(0.1505, "rgba(232,119,34,0)");
  g.addColorStop(1, "rgba(232,119,34,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Leading edge of the sweep texture, measured clockwise from +X in canvas space. */
const SWEEP_EDGE = 0.15 * Math.PI * 2;
const SWEEP_SPEED = 1.4;

export const surroundRig: DockEffect = ({ root, size }) => {
  const orange = new THREE.Color("#e87722");
  const threatRed = new THREE.Color("#e5484d");
  const radius = Math.max(size.x, size.z) * 0.6;
  const floor = -size.y / 2;

  const rig = new THREE.Group();
  root.add(rig);
  const faded: Faded[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const basic = (color: THREE.Color, base: number, side: THREE.Side = THREE.FrontSide) => {
    const material = new THREE.MeshBasicMaterial({
      color,
      side,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    faded.push({ material, base });
    return material;
  };
  const lineMat = (color: THREE.Color, base: number) => {
    const material = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false, opacity: 0 });
    faded.push({ material, base });
    return material;
  };
  const track = <G extends THREE.BufferGeometry>(g: G) => {
    geometries.push(g);
    return g;
  };
  const circle = (r: number, y: number, segments = 96) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return track(new THREE.BufferGeometry().setFromPoints(pts));
  };

  // Sensor dome with latitude and meridian lines.
  const dome = new THREE.Mesh(
    track(new THREE.SphereGeometry(radius, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2)),
    basic(orange, 0.035, THREE.DoubleSide),
  );
  dome.position.y = floor;
  rig.add(dome);

  const domeLines = lineMat(orange, 0.35);
  [0.3, 0.6, 0.85].forEach((k) => {
    const a = k * (Math.PI / 2);
    rig.add(new THREE.LineLoop(circle(radius * Math.cos(a), floor + radius * Math.sin(a)), domeLines));
  });
  for (let m = 0; m < 8; m++) {
    const yaw = (m / 8) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * (Math.PI / 2);
      const r = radius * Math.cos(a);
      pts.push(new THREE.Vector3(Math.cos(yaw) * r, floor + radius * Math.sin(a), Math.sin(yaw) * r));
    }
    rig.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(pts)), domeLines));
  }

  // Range rings on the ground.
  const rangeLines = lineMat(orange, 0.55);
  [0.4, 0.7, 1].forEach((k) => rig.add(new THREE.LineLoop(circle(radius * k, floor + 0.002), rangeLines)));

  // Radar sweep.
  const sweepTex = sweepTexture();
  const sweepMat = new THREE.MeshBasicMaterial({
    map: sweepTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    opacity: 0,
  });
  faded.push({ material: sweepMat, base: 1 });
  const sweepGeo = track(new THREE.PlaneGeometry(radius * 2, radius * 2));
  sweepGeo.rotateX(-Math.PI / 2);
  const sweep = new THREE.Mesh(sweepGeo, sweepMat);
  sweep.position.y = floor + 0.004;
  rig.add(sweep);

  // Six overlapping 70° camera arcs — full surround coverage.
  const coneLength = radius * 0.42;
  const fov = THREE.MathUtils.degToRad(70);
  const coneGeo = track(new THREE.ConeGeometry(Math.tan(fov / 2) * coneLength, coneLength, 40, 1, true));
  coneGeo.translate(0, -coneLength / 2, 0);
  coneGeo.rotateZ(Math.PI / 2);
  const cones: { material: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const material = basic(orange, 0.09, THREE.DoubleSide);
    const cone = new THREE.Mesh(coneGeo, material);
    const yaw = (i / 6) * Math.PI * 2 + Math.PI / 6;
    // Mount each camera on the hull edge so its arc starts at the armour, not inside it.
    cone.rotation.y = -yaw;
    cone.position.set(
      Math.cos(yaw) * size.x * 0.42,
      floor + size.y * 0.55,
      Math.sin(yaw) * size.z * 0.42,
    );
    rig.add(cone);
    cones.push({ material, phase: i * 1.1 });
  }

  // Threat tags: drone, aircraft, ground.
  const threatGeo = track(new THREE.OctahedronGeometry(radius * 0.045));
  const threats = [
    { angle: THREE.MathUtils.degToRad(35), dist: 0.82, height: 0.55 },
    { angle: THREE.MathUtils.degToRad(160), dist: 0.9, height: 0.8 },
    { angle: THREE.MathUtils.degToRad(275), dist: 0.78, height: 0.06 },
  ].map(({ angle, dist, height }) => {
    const x = Math.cos(angle) * radius * dist;
    const z = Math.sin(angle) * radius * dist;
    const y = floor + radius * height;
    const material = basic(threatRed, 0.95);
    const mesh = new THREE.Mesh(threatGeo, material);
    mesh.position.set(x, y, z);
    rig.add(mesh);

    const stemMat = lineMat(threatRed, 0.5);
    const stem = new THREE.Line(
      track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, floor, z), new THREE.Vector3(x, y, z)])),
      stemMat,
    );
    rig.add(stem);

    const pingMat = lineMat(threatRed, 0.8);
    const ping = new THREE.LineLoop(circle(radius * 0.06, 0, 48), pingMat);
    ping.position.set(x, floor + 0.003, z);
    rig.add(ping);

    return { mesh, material, ping, pingMat, angle, baseY: y };
  });

  return {
    update(time, alpha) {
      faded.forEach(({ material, base }) => {
        material.opacity = base * alpha;
      });

      sweep.rotation.y = -time * SWEEP_SPEED;
      const edge = SWEEP_EDGE + time * SWEEP_SPEED;

      cones.forEach(({ material, phase }) => {
        material.opacity = (0.04 + 0.06 * (0.5 + 0.5 * Math.sin(time * 1.6 + phase))) * alpha;
      });

      threats.forEach((threat, i) => {
        const since = THREE.MathUtils.euclideanModulo(edge - threat.angle, Math.PI * 2);
        const flash = Math.exp(-since * 2.2);
        threat.mesh.rotation.y = time * 1.5 + i;
        threat.mesh.position.y = threat.baseY + Math.sin(time * 2 + i * 2) * radius * 0.015;
        threat.mesh.scale.setScalar(1 + flash * 0.6);
        threat.material.opacity = (0.55 + 0.45 * flash) * alpha;
        threat.ping.scale.setScalar(1 + (1 - flash) * 1.6);
        threat.pingMat.opacity = flash * 0.85 * alpha;
      });
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      faded.forEach(({ material }) => material.dispose());
      sweepTex.dispose();
      root.remove(rig);
    },
  };
};

/* ------------------------------------------------------------------ */
/* NSVT marker — the roof-mounted gun glows and is ringed on the tank   */
/* ------------------------------------------------------------------ */

export const nsvtMarked: DockEffect = ({ root, model, size }) => {
  const station = model.getObjectByName("weapon_station");
  if (!station) return null;

  const glow = new THREE.Color("#e87722");
  const geometries: THREE.BufferGeometry[] = [];

  // Own materials so only the gun lights up.
  const stationMaterials: THREE.MeshStandardMaterial[] = [];
  station.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    mat.emissive = glow.clone();
    mat.emissiveIntensity = 0;
    mesh.material = mat;
    stationMaterials.push(mat);
  });

  // Ring floats above the gun and always faces the camera.
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(station);
  const center = box.getCenter(new THREE.Vector3());
  const marker = new THREE.Group();
  marker.position.copy(center).setY(box.max.y + size.y * 0.12);
  marker.scale.setScalar(Math.max(size.x, size.z) * 0.07);

  const ringGeo = new THREE.RingGeometry(0.92, 1, 64);
  const dotGeo = new THREE.CircleGeometry(0.14, 24);
  geometries.push(ringGeo, dotGeo);
  const ringMat = new THREE.MeshBasicMaterial({ color: glow, transparent: true, depthWrite: false, opacity: 0 });
  const dotMat = new THREE.MeshBasicMaterial({ color: glow, transparent: true, depthWrite: false, opacity: 0 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  const dot = new THREE.Mesh(dotGeo, dotMat);
  marker.add(ring, dot);
  root.add(marker);

  return {
    update(time, alpha) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
      stationMaterials.forEach((mat) => {
        mat.emissiveIntensity = (0.55 + 0.45 * pulse) * alpha;
      });
      ring.scale.setScalar(1.15 + 0.35 * pulse);
      ringMat.opacity = (0.9 - 0.45 * pulse) * alpha;
      dotMat.opacity = alpha;
      // Billboard: cancel the model's rotation so the ring faces the viewer.
      marker.quaternion.copy(root.quaternion).invert();
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      ringMat.dispose();
      dotMat.dispose();
      root.remove(marker);
    },
  };
};
