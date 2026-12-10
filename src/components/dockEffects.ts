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
  // The gun may be split over several nodes named `weapon_station*`.
  const stations: THREE.Object3D[] = [];
  model.traverse((obj) => {
    if (obj.name.startsWith("weapon_station")) stations.push(obj);
  });
  if (!stations.length) return null;

  const glow = new THREE.Color("#e87722");
  const geometries: THREE.BufferGeometry[] = [];

  // Own materials so only the gun lights up.
  const stationMaterials: THREE.MeshStandardMaterial[] = [];
  stations.forEach((station) =>
    station.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      mat.emissive = glow.clone();
      mat.emissiveIntensity = 0;
      mesh.material = mat;
      stationMaterials.push(mat);
    }),
  );

  // Ring floats above the gun and always faces the camera.
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  stations.forEach((station) => box.expandByObject(station));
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
