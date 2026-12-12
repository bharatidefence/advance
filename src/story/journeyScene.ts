import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { surroundRig, type DockEffectInstance } from "../components/dockEffects";
import type { HealthParam } from "../data/healthParams";
import { models } from "../data/models";
import {
  CALLOUTS,
  COLUMN_SIDE,
  formatReading,
  healthById,
  isWarn,
  liveReading,
  type Callout,
} from "./callouts";
import {
  CHAPTERS,
  ISR_PAD,
  chapterAt,
  chapterHold,
  chapterVis,
  clamp01,
  easeInOut,
  easeOut,
  layoutFor,
  poseFor,
  smooth,
  timelineFor,
  type Layout,
} from "./journey";

export type JourneyState = {
  ready: boolean;
  reduced: boolean;
};

const CAMERA_FOV = 30;
const CAMERA_DISTANCE = 10;
const INTRO_MS = 2200;
/** Scroll follow rate — higher tracks the page more tightly. */
const SCROLL_DAMP = 10;
/** Phone: softer follow so discrete touch samples don't jitter the tank. */
const SCROLL_DAMP_PHONE = 5.5;

type Fade = { material: THREE.Material; opacity: number };

function collectFade(root: THREE.Object3D): Fade[] {
  const out: Fade[] = [];
  const seen = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
      if (seen.has(m)) return;
      seen.add(m);
      out.push({ material: m, opacity: m.opacity });
      m.transparent = true;
    });
  });
  return out;
}

const setFade = (fades: Fade[], alpha: number) =>
  fades.forEach(({ material, opacity }) => {
    material.opacity = opacity * alpha;
  });

function radialShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(10,20,28,0.42)");
  g.addColorStop(0.55, "rgba(10,20,28,0.16)");
  g.addColorStop(1, "rgba(10,20,28,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Prop = {
  group: THREE.Group;
  inner: THREE.Group;
  fades: Fade[];
  size: number;
  mixer: THREE.AnimationMixer | null;
  /** Joints whose average world position is the visual body centre (quad motor bases). */
  aimNodes: THREE.Object3D[];
};

/** Technical ground grid that fades out around the vehicle. */
const GROUND_VERT = /* glsl */ `
  varying vec3 vP;
  void main() {
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const GROUND_FRAG = /* glsl */ `
  uniform float uSize;
  uniform float uCell;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec3 vP;
  void main() {
    vec2 c = (vP.xz * uSize) / uCell;
    vec2 g = abs(fract(c - 0.5) - 0.5) / max(fwidth(c), vec2(1e-4));
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float fade = 1.0 - smoothstep(0.12, 0.92, length(vP.xz) * 2.0);
    gl_FragColor = vec4(uColor, line * fade * uOpacity);
  }
`;

/** Iron-bow style thermal look for the drone feed. */
const THERMAL_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const THERMAL_FRAG = /* glsl */ `
  uniform vec3 uHot;
  uniform vec3 uHot2;
  uniform float uR;
  varying vec3 vN;
  varying vec3 vW;
  vec3 iron(float t) {
    vec3 c = mix(vec3(0.02, 0.0, 0.07), vec3(0.34, 0.0, 0.46), smoothstep(0.0, 0.28, t));
    c = mix(c, vec3(0.88, 0.22, 0.1), smoothstep(0.26, 0.55, t));
    c = mix(c, vec3(1.0, 0.8, 0.14), smoothstep(0.52, 0.8, t));
    c = mix(c, vec3(1.0, 0.98, 0.82), smoothstep(0.78, 1.0, t));
    return c;
  }
  void main() {
    float up = clamp(vN.y, 0.0, 1.0);
    float lit = dot(vN, normalize(vec3(0.4, 0.8, 0.3))) * 0.5 + 0.5;
    float h = 0.14 + 0.1 * up + 0.14 * lit + 0.05 * (1.0 - abs(vN.y));
    float d1 = distance(vW, uHot) / uR;
    float d2 = distance(vW, uHot2) / (uR * 0.75);
    h += 0.6 * exp(-d1 * d1) + 0.34 * exp(-d2 * d2);
    gl_FragColor = vec4(iron(clamp(h, 0.0, 1.0)), 1.0);
  }
`;

type CardRT = {
  def: Callout;
  el: HTMLElement;
  col: number;
  side: "left" | "right";
  lead: SVGGElement | null;
  halo: SVGPolylineElement | null;
  line: SVGPolylineElement | null;
  ring: SVGCircleElement | null;
  dot: SVGCircleElement | null;
  liveEl: HTMLElement | null;
  spark: SVGPolylineElement | null;
  param: HealthParam | null;
  alertTime: HTMLElement | null;
  steps: HTMLElement[];
  lastText: string;
  alpha: number;
  /** Scratch: leader draw progress for the current frame. */
  draw: number;
};

export function createJourney(
  section: HTMLElement,
  state: JourneyState,
  onChapter: (index: number) => void,
): () => void {
  const q = <T extends Element>(sel: string) => section.querySelector<T>(sel) as T;
  const pin = q<HTMLElement>("[data-pin]");
  const stage = q<HTMLElement>("[data-stage]");
  const heroEl = q<HTMLElement>("[data-hero]");
  const cueEl = q<HTMLElement>("[data-cue]");
  const railEl = q<HTMLElement>("[data-rail]");
  const chapterEls = Array.from(section.querySelectorAll<HTMLElement>("[data-chapter]"));
  const reticle = q<HTMLElement>("[data-reticle]");
  const reticleLabel = q<HTMLElement>("[data-reticle-label]");
  const sight = q<SVGLineElement>("[data-sight]");
  const statEls = chapterEls.map((el) => Array.from(el.querySelectorAll<HTMLElement>("[data-stat]")));
  const statText = new WeakMap<HTMLElement, string>();
  /** Highest count-up progress seen per chapter — never rewind to 0 on fade-out. */
  const statProg = CHAPTERS.map(() => 0);

  const phoneMq = window.matchMedia("(max-width: 820px)");
  const renderer = new THREE.WebGLRenderer({
    antialias: !phoneMq.matches,
    alpha: true,
    powerPreference: "high-performance",
    // Needed so we can copy the aerial feed into the ISR card canvas on phone.
    preserveDrawingBuffer: true,
  });
  // Cap DPR hard on phone — 3x Retina + AA is the main hitch source.
  const maxDpr = phoneMq.matches ? 1.25 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  stage.appendChild(renderer.domElement);

  // Lock square is a CSS2D child of the threat drone — same 3D transform, no screen-space drift.
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.style.cssText =
    "position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;";
  pin.appendChild(labelRenderer.domElement);
  const reticleObj = new CSS2DObject(reticle);
  reticleObj.center.set(0.5, 0.5);
  reticleObj.visible = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAMERA_DISTANCE);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const feedCam = new THREE.PerspectiveCamera(36, 1.6, 0.05, 200);
  // Offscreen target for the ISR day/thermal HUD — independent of card position on screen
  // (mobile cards sit above the stage canvas, so scissor-copy into the main view fails).
  let feedRT: THREE.WebGLRenderTarget | null = null;
  let feedPixels: Uint8Array | null = null;
  let feedImageData: ImageData | null = null;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x1a2226, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x087ea4, 0.6);
  rim.position.set(-6, 2, -4);
  scene.add(rim);
  const LIGHT = { hemi: 0.9, key: 1.6, rim: 0.6, exposure: 1.05 };

  // Models use WebP + meshopt — no KTX2/basis transcoder (~0.5 MB) on the critical path.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textureSlots = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"] as const;

  const geometries: THREE.BufferGeometry[] = [];
  const disposables: { dispose(): void }[] = [];
  let disposed = false;

  /** Clone a GLB (skin-safe), give it its own materials, and centre it on the origin. */
  const prepare = (source: THREE.Group) => {
    const clone = cloneSkeleton(source) as THREE.Group;
    const owned = new Map<THREE.Material, THREE.Material>();
    const own = (m: THREE.Material) => {
      if (!owned.has(m)) {
        const copy = m.clone();
        const t = copy as THREE.Material & Partial<Record<(typeof textureSlots)[number], THREE.Texture | null>>;
        textureSlots.forEach((slot) => {
          const tex = t[slot];
          if (tex) tex.anisotropy = maxAniso;
        });
        owned.set(m, copy);
        disposables.push(copy);
      }
      return owned.get(m)!;
    };
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    return { clone, size, center };
  };

  type SourceAsset = { scene: THREE.Group; animations: THREE.AnimationClip[] };
  const sourceCache = new Map<string, Promise<SourceAsset>>();
  const load = (src: string) => {
    if (!sourceCache.has(src)) {
      sourceCache.set(
        src,
        loader.loadAsync(src).then((g) => ({ scene: g.scene, animations: g.animations ?? [] })),
      );
    }
    return sourceCache.get(src)!;
  };

  /** A free-floating, fade-able prop (ISR drone / hostile drone). */
  const makeProp = (src: string, onReady: (p: Prop) => void) => {
    load(src)
      .then(({ scene: source, animations }) => {
        if (disposed) return;
        const { clone, size } = prepare(source);
        const inner = new THREE.Group();
        inner.add(clone);
        const group = new THREE.Group();
        group.add(inner);
        group.visible = false;
        scene.add(group);
        const fades = collectFade(clone);
        setFade(fades, 0);

        let mixer: THREE.AnimationMixer | null = null;
        const hover = animations.find((c) => /hover/i.test(c.name)) ?? animations[0];
        if (hover) {
          mixer = new THREE.AnimationMixer(clone);
          const action = mixer.clipAction(hover);
          action.reset().setLoop(THREE.LoopRepeat, Infinity).play();
        }

        const aimNodes: THREE.Object3D[] = [];
        clone.traverse((obj) => {
          if (/prop_motor_base_[1-4]_jnt/i.test(obj.name)) aimNodes.push(obj);
        });
        if (!aimNodes.length) {
          clone.traverse((obj) => {
            if (/upper_body_jnt/i.test(obj.name)) aimNodes.push(obj);
          });
        }

        onReady({
          group,
          inner,
          fades,
          size: Math.max(size.x, size.y, size.z, 0.001),
          mixer,
          aimNodes,
        });
      })
      .catch((err) => console.error(`journey: failed to load ${src}`, err));
  };

  /* ---------------- tank ---------------- */
  const tankRoot = new THREE.Group();
  tankRoot.visible = false;
  scene.add(tankRoot);
  let tankLen = 1;
  let padLocal: THREE.Vector3 | null = null;
  let gunLocal: THREE.Vector3 | null = null;
  let engineLocal = new THREE.Vector3();
  let exhaustLocal = new THREE.Vector3();
  const anchorLocal = new Map<string, THREE.Vector3>();
  const tankMeshes: { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }[] = [];
  let shadowMesh: THREE.Mesh | null = null;
  let domeFx: DockEffectInstance | null = null;
  let tankLoaded = false;

  /* ground grid: horizontal, follows the tank, never yaws */
  const groundGroup = new THREE.Group();
  groundGroup.visible = false;
  scene.add(groundGroup);
  const groundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSize: { value: 1 },
      uCell: { value: 1 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color("#2a3a44") },
    },
  });
  disposables.push(groundMat);
  const groundGeo = new THREE.PlaneGeometry(1, 1);
  groundGeo.rotateX(-Math.PI / 2);
  geometries.push(groundGeo);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.renderOrder = -2;
  groundGroup.add(ground);

  const thermalMat = new THREE.ShaderMaterial({
    vertexShader: THERMAL_VERT,
    fragmentShader: THERMAL_FRAG,
    uniforms: {
      uHot: { value: new THREE.Vector3() },
      uHot2: { value: new THREE.Vector3() },
      uR: { value: 1 },
    },
  });
  disposables.push(thermalMat);

  load(models.tank)
    .then(({ scene: source }) => {
      if (disposed) return;
      // Combined export faces +X; rotate so the hull faces +Z like the rest of the story poses.
      source.rotation.y = -Math.PI / 2;
      source.updateMatrixWorld(true);
      const { clone, size, center } = prepare(source);
      tankLen = Math.max(size.z, size.x, 0.001);
      tankRoot.add(clone);
      clone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) tankMeshes.push({ mesh, material: mesh.material });
      });

      // Model-space point from the export's own (x long, y up, z across) coordinates.
      const modelPoint = (p: [number, number, number]) => new THREE.Vector3(-p[2], p[1], p[0]).sub(center);
      padLocal = modelPoint(ISR_PAD);
      engineLocal = modelPoint([-46, 32, 6]);
      exhaustLocal = modelPoint([-74, 28, 6]);
      CALLOUTS.forEach((c) => {
        if (Array.isArray(c.anchor)) anchorLocal.set(c.id, modelPoint(c.anchor));
      });

      // Soft ground shadow.
      const shadowTex = radialShadow();
      disposables.push(shadowTex);
      const shadowGeo = new THREE.PlaneGeometry(1, 1);
      shadowGeo.rotateX(-Math.PI / 2);
      geometries.push(shadowGeo);
      const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      disposables.push(shadowMat);
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.scale.set(size.x * 1.7, 1, size.z * 1.05);
      shadow.position.y = -size.y / 2 - size.y * 0.01;
      shadow.renderOrder = -1;
      tankRoot.add(shadow);
      shadowMesh = shadow;

      // Ground grid in the tank's own units.
      const gSize = tankLen * 5;
      ground.scale.set(gSize, 1, gSize);
      ground.position.y = -size.y / 2 - size.y * 0.012;
      groundMat.uniforms.uSize.value = gSize;
      groundMat.uniforms.uCell.value = tankLen / 8;

      // The frame loop may already have moved the group; effects measure in tank space.
      tankRoot.position.set(0, 0, 0);
      tankRoot.scale.setScalar(1);
      tankRoot.quaternion.identity();
      tankRoot.updateMatrixWorld(true);
      domeFx = surroundRig({ root: tankRoot, model: clone, size });

      // Roof NSVT (baked into the tank GLB) — used for the sight line.
      const gunBox = new THREE.Box3();
      const isNsvtPart = (name: string) =>
        /^(6t7|gun|muzzle|bolt|handle|lid|save|shutter|trigga|weapon_station)/i.test(name);
      clone.traverse((o) => {
        if (isNsvtPart(o.name)) gunBox.expandByObject(o);
      });
      gunLocal = gunBox.isEmpty() ? engineLocal.clone() : gunBox.getCenter(new THREE.Vector3());
      tankLoaded = true;
    })
    .catch((err) => console.error("journey: failed to load tank", err));

  /* ---------------- props (drones deferred until NSVT/ISR chapters) ---------------- */
  let drone: Prop | null = null; // our ISR drone
  let hostile: Prop | null = null; // the threat the roof gun tracks
  let dronesRequested = false;
  const ensureDrones = () => {
    if (dronesRequested || disposed) return;
    dronesRequested = true;
    makeProp(models.drone, (p) => (drone = p));
    // Threat drone stays posed (no hover mixer) so the lock square can sit dead-centre on it.
    makeProp(models.drone, (p) => {
      p.mixer?.stopAllAction();
      p.mixer = null;
      p.inner.position.set(0, 0, 0);
      p.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(p.inner);
      if (!box.isEmpty()) {
        const c = box.getCenter(new THREE.Vector3());
        p.group.worldToLocal(c);
        p.inner.position.copy(c).negate();
      }
      reticleObj.position.set(0, 0, 0);
      p.inner.add(reticleObj);
      hostile = p;
    });
  };
  const droneLinkGeo = new THREE.BufferGeometry();
  droneLinkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  geometries.push(droneLinkGeo);
  const droneLinkMat = new THREE.LineDashedMaterial({
    color: "#e87722",
    dashSize: 0.07,
    gapSize: 0.07,
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  disposables.push(droneLinkMat);
  const droneLink = new THREE.Line(droneLinkGeo, droneLinkMat);
  droneLink.visible = false;
  droneLink.renderOrder = 15;
  scene.add(droneLink);

  /* ---------------- callout cards ---------------- */
  const calloutById = new Map(CALLOUTS.map((c) => [c.id, c]));
  const leaders = q<SVGSVGElement>("[data-leaders]");
  const cards: CardRT[] = Array.from(section.querySelectorAll<HTMLElement>("[data-callout]")).flatMap((el) => {
    const def = calloutById.get(el.dataset.id ?? "");
    if (!def) return [];
    const lead = leaders.querySelector<SVGGElement>(`[data-lead="${def.id}"]`);
    return [
      {
        def,
        el,
        col: def.chapter,
        side: COLUMN_SIDE[def.chapter],
        lead,
        halo: lead?.querySelector<SVGPolylineElement>("[data-halo]") ?? null,
        line: lead?.querySelector<SVGPolylineElement>("[data-line]") ?? null,
        ring: lead?.querySelector<SVGCircleElement>("[data-ring]") ?? null,
        dot: lead?.querySelector<SVGCircleElement>("[data-dot]") ?? null,
        liveEl: el.querySelector<HTMLElement>("[data-live]"),
        spark: el.querySelector<SVGPolylineElement>("[data-spark] polyline"),
        param: def.live ? healthById(def.live) : null,
        alertTime: el.querySelector<HTMLElement>("[data-alert-time]"),
        steps: Array.from(el.querySelectorAll<HTMLElement>("[data-step]")),
        lastText: "",
        alpha: 0,
        draw: 0,
      } satisfies CardRT,
    ];
  });
  const feed = cards.find((c) => c.def.kind === "feed") ?? null;
  const feedView = feed?.el.querySelector<HTMLElement>("[data-feed-view]") ?? null;
  const feedCanvas = feed?.el.querySelector<HTMLCanvasElement>("[data-feed-canvas]") ?? null;
  const feedCtx = feedCanvas?.getContext("2d", { alpha: false }) ?? null;
  const feedMode = feed?.el.querySelector<HTMLElement>("[data-feed-mode]") ?? null;
  const feedTime = feed?.el.querySelector<HTMLElement>("[data-feed-time]") ?? null;
  const feedExtra = feed?.el.querySelector<HTMLElement>("[data-feed-extra]") ?? null;

  /* ---------------- sizing ---------------- */
  let width = 1;
  let height = 1;
  let visW = 1;
  let visH = 1;
  let layout: Layout = layoutFor(false);
  const resize = () => {
    const nextW = pin.clientWidth || 1;
    const nextH = pin.clientHeight || 1;
    // Skip no-op resizes (iOS chrome toggles can re-fire observers).
    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    labelRenderer.setSize(width, height);
    visH = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) * 0.5) * CAMERA_DISTANCE;
    visW = visH * camera.aspect;
    const narrow = width < 820;
    if (narrow !== layout.narrow) layout = layoutFor(narrow);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(pin);

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  /* ---------------- helpers for the frame loop ---------------- */
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const propBox = new THREE.Box3();
  const euler = new THREE.Euler(0, 0, 0, "XYZ");
  const groundEuler = new THREE.Euler(0, 0, 0, "XYZ");
  const px = { x: 0, y: 0 };
  const screenToWorld = (fx: number, fy: number, z: number) =>
    new THREE.Vector3((fx * visW) / 2, (fy * visH) / 2, z);
  const project = (world: THREE.Vector3, out: { x: number; y: number }) => {
    // Project into the canvas element’s box (not just the pin), so overlays line up
    // even if the stage/canvas is inset a pixel or two from the pin.
    tmp2.copy(world).project(camera);
    const canvas = renderer.domElement.getBoundingClientRect();
    const host = pin.getBoundingClientRect();
    out.x = (tmp2.x * 0.5 + 0.5) * canvas.width + (canvas.left - host.left);
    out.y = (-tmp2.y * 0.5 + 0.5) * canvas.height + (canvas.top - host.top);
  };
  const placeProp = (prop: Prop, fx: number, fy: number, fw: number, z: number) => {
    prop.group.position.copy(screenToWorld(fx, fy, z));
    prop.group.scale.setScalar((fw * visW) / prop.size);
  };
  /** World-space point we treat as the drone's visual centre. */
  const propAimWorld = (prop: Prop, out: THREE.Vector3) => {
    prop.group.updateMatrixWorld(true);
    if (prop.aimNodes.length) {
      out.set(0, 0, 0);
      prop.aimNodes.forEach((n) => {
        n.getWorldPosition(tmp2);
        out.add(tmp2);
      });
      out.multiplyScalar(1 / prop.aimNodes.length);
      return;
    }
    prop.inner.traverse((obj) => {
      const mesh = obj as THREE.SkinnedMesh;
      if (mesh.isSkinnedMesh) {
        mesh.skeleton.update();
        mesh.computeBoundingBox();
      }
    });
    propBox.setFromObject(prop.inner);
    if (!propBox.isEmpty()) propBox.getCenter(out);
    else out.copy(prop.group.position);
  };
  const anchorWorld = (c: Callout, out: THREE.Vector3): boolean => {
    const a = c.anchor;
    if (!a) return false;
    if (Array.isArray(a)) {
      const local = anchorLocal.get(c.id);
      if (!local) return false;
      out.copy(local);
      tankRoot.localToWorld(out);
      return true;
    }
    if (a === "gun") {
      if (!gunLocal) return false;
      out.copy(gunLocal);
      tankRoot.localToWorld(out);
      return true;
    }
    if (a === "drone") {
      if (!drone || !drone.group.visible) return false;
      propAimWorld(drone, out);
      return true;
    }
    return false;
  };

  const sparkPoints = (p: HealthParam, t: number, h: number) => {
    const lo = p.min - (p.max - p.min) * 0.5;
    const hi = p.max + (p.max - p.min) * 0.15;
    const pts: string[] = [];
    for (let i = 0; i < 28; i++) {
      const v = liveReading(p, t - (27 - i) * 0.13, h);
      const y = 22.5 - clamp01((v - lo) / (hi - lo)) * 21;
      pts.push(`${((i / 27) * 100).toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  let sparkClock = 0;
  let introStart: number | null = null;
  let u = -1;
  let lastChapter = -2;
  let lastDome = -1;
  let visible = true;
  let last = performance.now();
  let raf = 0;
  let frameN = 0;
  let lastPinActive: boolean | null = null;
  const promiseEl = document.getElementById("promise");
  const colEls = Array.from(section.querySelectorAll<HTMLElement>("[data-col]"));

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frameN++;

    // Sticky pin dies as Promise approaches — earlier on phone so the full-viewport
    // stage does not linger as a fullscreen takeover over the next sections.
    const rect = section.getBoundingClientRect();
    const pinH = pin.clientHeight || 1;
    const promiseTop = promiseEl?.getBoundingClientRect().top ?? Infinity;
    const handoff = layout.narrow ? window.innerHeight * 0.35 : 0;
    const nextInView = promiseTop <= handoff;
    const pinActive =
      !nextInView && rect.top < window.innerHeight && rect.bottom > pinH * 0.05;

    if (pinActive !== lastPinActive) {
      lastPinActive = pinActive;
      if (pinActive) {
        pin.removeAttribute("data-inactive");
        pin.style.display = "";
        pin.style.visibility = "";
        pin.style.opacity = "";
        pin.style.background = "";
        pin.style.pointerEvents = "";
      } else {
        pin.setAttribute("data-inactive", "");
        pin.style.display = "none";
        pin.style.visibility = "hidden";
        pin.style.opacity = "0";
        pin.style.background = "";
        pin.style.pointerEvents = "none";
      }
    }
    visible = pinActive;
    if (!visible) return;

    const time = state.reduced ? 0 : now / 1000;
    const narrow = layout.narrow;
    const { TRANS: T, TOTAL: tot } = timelineFor(narrow);
    const damp = narrow ? SCROLL_DAMP_PHONE : SCROLL_DAMP;

    // Scroll progress, eased so the tank glides instead of snapping to each wheel notch.
    const unit = pinH;
    const target = THREE.MathUtils.clamp(-rect.top / unit, 0, tot);
    u = u < 0 || state.reduced ? target : THREE.MathUtils.damp(u, target, damp, dt);

    // Intro: the tank rolls in once the splash is gone (skipped if the page loads mid-scroll).
    if (tankLoaded && state.ready && introStart === null) {
      introStart = state.reduced || window.scrollY > 60 ? now - 100000 : now;
    }
    const introT = introStart === null ? 0 : clamp01((now - introStart) / INTRO_MS);
    const intro = easeOut(introT);

    // Clear hero by the end of the first chapter move — phone TRANS ends at 0.4, not 0.9.
    const heroVis = 1 - smooth(T[0][0], T[0][1], u);
    // NSVT/ISR need the drone GLB — start fetching before those chapters, not on first paint.
    // NSVT/ISR — fire earlier on the short phone timeline.
    if (u > (narrow ? 2.4 : 4.8)) ensureDrones();
    const pose = poseFor(u, layout);
    const holds = CHAPTERS.map((_, c) => chapterHold(c, u, narrow));

    // Tank.
    const enter = 1 - intro;
    pointer.sx = THREE.MathUtils.damp(pointer.sx, narrow ? 0 : pointer.x, 3, dt);
    pointer.sy = THREE.MathUtils.damp(pointer.sy, narrow ? 0 : pointer.y, 3, dt);
    const tankScale = (pose.w * visW) / tankLen;
    const pitch = pose.pitch + pointer.sy * 0.04;
    const yaw = pose.yaw + enter * 0.5 + pointer.sx * 0.08;
    tankRoot.visible = introStart !== null;
    tankRoot.position.set(((pose.x + enter * 1.4) * visW) / 2, (pose.y * visH) / 2, 0);
    tankRoot.scale.setScalar(tankScale);
    euler.set(pitch, yaw, 0, "XYZ");
    tankRoot.quaternion.setFromEuler(euler);
    tankRoot.updateMatrixWorld(true);

    // Ground grid sits level under the tank (tilted only by the camera pitch).
    groundGroup.visible = tankRoot.visible;
    groundGroup.position.copy(tankRoot.position);
    groundGroup.scale.setScalar(tankScale);
    groundGroup.quaternion.setFromEuler(groundEuler.set(pitch, 0, 0));
    groundMat.uniforms.uOpacity.value = 0.15 * intro;

    // Sensor dome fades with its chapter.
    const dome = smooth(0, 1, pose.dome);
    if (domeFx && (dome > 0.002 || lastDome > 0.002)) domeFx.update(time, dome);
    lastDome = dome;

    // Overlays.
    const heroRise = smooth(0, 0.5, introT);
    const heroAlpha = heroVis * heroRise;
    heroEl.style.opacity = String(heroAlpha);
    heroEl.style.visibility = heroAlpha < 0.02 ? "hidden" : "visible";
    heroEl.style.transform = `translate3d(0, ${-(1 - heroVis) * 36}px, 0)`;
    cueEl.style.opacity = String(heroVis * smooth(0.6, 1, introT));
    cueEl.style.visibility = heroVis < 0.02 ? "hidden" : "visible";
    railEl.style.opacity = String(1 - heroVis);
    railEl.style.pointerEvents = heroVis < 0.4 ? "auto" : "none";

    // Chapter copy + count-up stats.
    CHAPTERS.forEach((_, c) => {
      const el = chapterEls[c];
      if (!el) return;
      const vis = chapterVis(c, u, narrow);
      el.style.opacity = String(vis);
      el.style.visibility = vis < 0.01 ? "hidden" : "visible";
      el.style.transform = `translate3d(0, ${(1 - vis) * 28}px, 0)`;
      el.style.pointerEvents = vis > 0.6 ? "auto" : "none";
      if (vis > 0.01 || statProg[c] > 0) {
        const k = state.reduced ? 1 : Math.max(statProg[c], smooth(0.55, 1, vis));
        statProg[c] = k;
        statEls[c].forEach((s) => {
          const fixed = s.dataset.text;
          const text = fixed
            ? fixed
            : `${s.dataset.prefix ?? ""}${Math.round(Number(s.dataset.value) * k)}${s.dataset.suffix ?? ""}`;
          if (statText.get(s) !== text) {
            statText.set(s, text);
            s.textContent = text;
          }
        });
      }
    });
    const chapter = chapterAt(u, narrow);
    if (chapter !== lastChapter) {
      lastChapter = chapter;
      onChapter(chapter);
    }

    // Soften scene light while the ISR drone is on screen (main + feed share lights).
    {
      const isr = clamp01(pose.drone);
      const dim = 1 - 0.28 * isr;
      hemi.intensity = LIGHT.hemi * dim;
      key.intensity = LIGHT.key * dim;
      rim.intensity = LIGHT.rim * (1 - 0.35 * isr);
      renderer.toneMappingExposure = LIGHT.exposure * (1 - 0.18 * isr);
      scene.environmentIntensity = 1 - 0.22 * isr;
    }

    // ISR drone: climbs off the rear deck and hovers ahead of the tank.
    if (drone && padLocal) {
      const dp = pose.drone;
      const show = dp > 0.004;
      drone.group.visible = show;
      if (show) {
        const pad = tankRoot.localToWorld(padLocal.clone());
        const dest = screenToWorld(layout.drone.x, layout.drone.y, 0.8);
        const k = easeOut(dp);
        drone.group.position.lerpVectors(pad, dest, k);
        drone.group.position.y += Math.sin(Math.PI * clamp01(dp)) * visH * 0.05;
        drone.group.position.y += Math.sin(time * 1.7) * visH * 0.005 * k;
        drone.group.scale.setScalar(THREE.MathUtils.lerp(0.08, 1, k) * ((layout.drone.w * visW) / drone.size));
        drone.inner.rotation.set(0.18 + Math.sin(time * 1.1) * 0.03, 0.35, Math.sin(time * 0.9) * 0.04);
        drone.mixer?.update(dt);
        // Nudge so the body centre (motor hubs, biased down) is the link tip.
        drone.inner.position.set(0, 0, 0);
        const drop = layout.drone.w * visW * 0.22;
        propAimWorld(drone, tmp);
        tmp.y -= drop;
        tmp2.copy(drone.group.position).sub(tmp);
        drone.group.position.add(tmp2);
        propAimWorld(drone, tmp);
        tmp.y -= drop;
        setFade(drone.fades, smooth(0, 0.25, dp));
        droneLink.visible = true;
        droneLinkMat.opacity = 0.6 * smooth(0.25, 0.85, dp);
        const pos = droneLinkGeo.getAttribute("position") as THREE.BufferAttribute;
        pos.setXYZ(0, pad.x, pad.y, pad.z);
        pos.setXYZ(1, tmp.x, tmp.y, tmp.z);
        pos.needsUpdate = true;
        droneLink.computeLineDistances();
      } else {
        droneLink.visible = false;
      }
    }

    // NSVT: a threat drone is detected and tracked by the roof gun.
    const hN = holds[3];
    const nsAlpha = narrow ? 0 : smooth(0, 1, pose.nsvt) * (1 - smooth(0.93, 1, hN));
    let reticleA = 0;
    if (hostile) {
      const a = nsAlpha * smooth(0.03, 0.1, hN);
      hostile.group.visible = a > 0.004;
      if (hostile.group.visible) {
        const fx = THREE.MathUtils.lerp(0.38, 0.2, easeInOut(hN)) + 0.012 * Math.sin(time * 1.7);
        const fy = THREE.MathUtils.lerp(0.42, 0.32, hN) + 0.015 * Math.sin(time * 1.3 + 1);
        placeProp(hostile, fx, fy, 0.04, 0.6);
        hostile.inner.rotation.set(0, 0, 0);
        setFade(hostile.fades, a);
        reticleA = a;
        reticleObj.visible = true;
        const locked = hN >= 0.42;
        const stateName = hN < 0.22 ? "acquiring" : locked ? "locked" : "tracking";
        if (reticle.dataset.state !== stateName) reticle.dataset.state = stateName;
        const range = Math.round(540 - 230 * easeInOut(hN));
        const label = `${stateName.toUpperCase()}\nFPV DRONE · ${range} m${hN > 0.1 ? ` · ${Math.round(70 + 24 * smooth(0.1, 0.4, hN))}%` : ""}`;
        if (label !== reticleLabel.textContent) reticleLabel.textContent = label;

        reticleObj.getWorldPosition(tmp);
        project(tmp, px);
        if (gunLocal && hN > 0.2) {
          project(tankRoot.localToWorld(gunLocal.clone()), tmpPx);
          sight.setAttribute("x1", tmpPx.x.toFixed(1));
          sight.setAttribute("y1", tmpPx.y.toFixed(1));
          sight.setAttribute("x2", px.x.toFixed(1));
          sight.setAttribute("y2", px.y.toFixed(1));
          sight.style.opacity = String(a * smooth(0.22, 0.3, hN));
        } else {
          sight.style.opacity = "0";
        }
      } else {
        reticleObj.visible = false;
        sight.style.opacity = "0";
      }
    } else {
      reticleObj.visible = false;
    }
    reticle.style.opacity = String(reticleA);

    /* ---- callout cards + leader lines ---- */
    const pinRect = pin.getBoundingClientRect();
    const chapterAlpha = new Array(CHAPTERS.length).fill(0);
    // Prefer CSS viewport for phone layout — pin width can lag behind during resize.
    const phone = narrow || phoneMq.matches;
    // Leaders force layout (getBoundingClientRect) — half-rate on phone keeps scroll smooth.
    const updateLeaders = !phone || frameN % 2 === 0;

    cards.forEach((rt) => {
      const { def } = rt;
      const h = holds[def.chapter];
      // Same gate as chapter copy — when "(04) NSVT…" is on screen, cards are too.
      const vis = chapterVis(def.chapter, u, phone);
      // Phone holds are short — cascade cards sooner so the strip fills while copy is up.
      const at = phone ? def.at * 0.35 : def.at;
      const draw = smooth(at, at + (phone ? 0.12 : 0.18), vis);
      const a = smooth(at, at + (phone ? 0.14 : 0.2), vis);
      rt.alpha = a;
      if (a > chapterAlpha[def.chapter]) chapterAlpha[def.chapter] = a;

      if (def.kind === "feed") {
        rt.el.style.setProperty("--fa", a.toFixed(3));
      } else {
        rt.el.style.opacity = a.toFixed(3);
        // Desktop: gentle slide from the column edge.
        // Phone: opacity only — horizontal slide + scrollLeft reset caused a left-edge snap.
        if (phone) {
          rt.el.style.transform = "";
        } else {
          const slide = (1 - a) * 14 * (rt.side === "right" ? 1 : -1);
          rt.el.style.transform = `translate3d(${slide.toFixed(1)}px, 0, 0)`;
        }
      }
      rt.el.style.visibility = a < 0.005 ? "hidden" : "visible";
      if (a < 0.005 && draw < 0.003) {
        if (rt.lead) rt.lead.setAttribute("opacity", "0");
        return;
      }

      if (rt.param) {
        const p = rt.param;
        const text = formatReading(p, liveReading(p, time, h));
        if (text !== rt.lastText && rt.liveEl) {
          rt.lastText = text;
          rt.liveEl.textContent = text;
        }
        rt.el.dataset.warn = String(isWarn(p.id, h));
        if (rt.spark && now - sparkClock > 90) rt.spark.setAttribute("points", sparkPoints(p, time, h));
      }
      if (rt.alertTime) {
        const t = new Date().toLocaleTimeString("en-GB");
        if (t !== rt.lastText) {
          rt.lastText = t;
          rt.alertTime.textContent = t;
        }
      }
      if (def.steps) {
        let active = -1;
        def.steps.forEach((s, i) => {
          if (h >= s.from) active = i;
        });
        rt.steps.forEach((li, i) => {
          const st = i < active ? "done" : i === active ? "active" : "idle";
          if (li.dataset.state !== st) li.dataset.state = st;
        });
      }

      rt.draw = draw;
    });

    // Park / show the active strip, then attach leaders from settled card boxes.
    colEls.forEach((col) => {
      const idx = Number(col.dataset.col);
      const on = Number.isFinite(idx) && chapterAlpha[idx] > 0.02;
      const next = on ? "true" : "false";
      const justOn = col.dataset.active !== next && on;
      if (col.dataset.active !== next) {
        col.dataset.active = next;
        // Reset strip once when a chapter opens — not every frame (avoids jitter).
        if (justOn && phone) col.scrollLeft = 0;
      }
      if (phone && on) {
        const ch = chapterEls[idx];
        if (ch) {
          // Lock strip top when the chapter first opens; don't chase the fading copy box.
          if (justOn || !col.style.top) {
            const top = `${Math.max(88, Math.round(ch.getBoundingClientRect().bottom - pinRect.top + 14))}px`;
            col.style.top = top;
          }
        }
      } else if (!phone && col.style.top) {
        col.style.top = "";
      }
    });

    if (updateLeaders) {
      cards.forEach((rt) => {
        const draw = rt.draw;
        if (!rt.lead || !rt.halo || !rt.line || !rt.ring || !rt.dot || rt.alpha < 0.005) {
          if (rt.lead) rt.lead.setAttribute("opacity", "0");
          return;
        }
        if (!anchorWorld(rt.def, tmp)) {
          rt.lead.setAttribute("opacity", "0");
          return;
        }
        project(tmp, px);
        const er = rt.el.getBoundingClientRect();
        // Skip leaders for cards scrolled horizontally off-screen on phone.
        if (phone && (er.right < pinRect.left + 8 || er.left > pinRect.right - 8)) {
          rt.lead.setAttribute("opacity", "0");
          return;
        }
        let pts: string;
        if (phone) {
          const ex = er.left - pinRect.left + er.width * 0.5;
          const ey = er.bottom - pinRect.top;
          const midY = ey + Math.min(40, Math.max(16, (px.y - ey) * 0.32));
          pts = `${ex.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${midY.toFixed(1)} ${px.x.toFixed(1)},${px.y.toFixed(1)}`;
        } else {
          const ex = (rt.side === "right" ? er.left : er.right) - pinRect.left;
          const ey = er.top - pinRect.top + Math.min(er.height * 0.5, 40);
          const bend = ex + (rt.side === "right" ? -34 : 34);
          pts = `${px.x.toFixed(1)},${px.y.toFixed(1)} ${bend.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
        }
        rt.halo.setAttribute("points", pts);
        rt.line.setAttribute("points", pts);
        const off = String(1 - draw);
        rt.halo.style.strokeDashoffset = off;
        rt.line.style.strokeDashoffset = off;
        rt.ring.setAttribute("cx", px.x.toFixed(1));
        rt.ring.setAttribute("cy", px.y.toFixed(1));
        rt.dot.setAttribute("cx", px.x.toFixed(1));
        rt.dot.setAttribute("cy", px.y.toFixed(1));
        rt.lead.setAttribute("opacity", String(Math.min(1, draw * 1.6)));
      });
    }

    if (now - sparkClock > 90) sparkClock = now;

    renderer.render(scene, camera);
    // Reticle CSS2D is desktop-only (nsAlpha is 0 on phone) — skip the extra pass.
    if (!narrow && reticleA > 0.01) labelRenderer.render(scene, camera);

    /* ---- ISR drone camera feed ---- */
    if (feed && feedView && feed.alpha > 0.02) {
      const hI = holds[4];
      const thermal = hI > 0.5;
      const mode = thermal ? "THERMAL · IR 640×480" : "DAY · EO 1080p";
      if (feedMode && feedMode.textContent !== mode) feedMode.textContent = mode;
      if (feedExtra) feedExtra.textContent = `BAT ${Math.round(82 - hI * 4)}%`;
      if (feedTime) {
        const s = Math.floor(time);
        const f = Math.floor((time % 1) * 25);
        const pad2 = (n: number) => String(n).padStart(2, "0");
        feedTime.textContent = `${pad2(Math.floor(s / 3600) % 100)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}:${pad2(f)}`;
      }
      // Live aerial day/thermal feed — render offscreen, stamp into the card canvas.
      // Must not depend on scissor-over-main-canvas: on phone the HUD sits above the stage.
      if (tankLoaded && feedCanvas && feedCtx && (!phone || frameN % 2 === 0)) {
        const vr = feedView.getBoundingClientRect();
        const onScreen =
          vr.width >= 8 &&
          vr.height >= 8 &&
          vr.right > pinRect.left + 4 &&
          vr.left < pinRect.right - 4;
        if (onScreen) {
          feed.el.style.visibility = "visible";
          const dpr = Math.min(renderer.getPixelRatio(), phone ? 1.25 : 1.5);
          const fw = Math.max(2, Math.round(vr.width * dpr));
          const fh = Math.max(2, Math.round(vr.height * dpr));

          if (!feedRT || feedRT.width !== fw || feedRT.height !== fh) {
            feedRT?.dispose();
            feedRT = new THREE.WebGLRenderTarget(fw, fh, {
              type: THREE.UnsignedByteType,
              format: THREE.RGBAFormat,
              colorSpace: THREE.SRGBColorSpace,
              depthBuffer: true,
              stencilBuffer: false,
            });
            feedPixels = new Uint8Array(fw * fh * 4);
            feedImageData = null;
          }

          // Level, yaw-only view of the tank from an orbiting aerial camera.
          euler.set(0, yaw, 0, "XYZ");
          tankRoot.quaternion.setFromEuler(euler);
          tankRoot.updateMatrixWorld(true);
          groundGroup.quaternion.identity();
          groundMat.uniforms.uOpacity.value = thermal ? 0 : 0.5;
          const droneWas = drone?.group.visible ?? false;
          const hostileWas = hostile?.group.visible ?? false;
          const linkWas = droneLink.visible;
          const shadowWas = shadowMesh?.visible ?? false;
          if (drone) drone.group.visible = false;
          if (hostile) hostile.group.visible = false;
          droneLink.visible = false;
          if (shadowMesh) shadowMesh.visible = !thermal;

          const L = pose.w * visW;
          const focus = tankRoot.position.clone().add(tmp.set(0, L * 0.04, 0));
          const ang = 0.75 + time * 0.12;
          feedCam.aspect = fw / Math.max(fh, 1);
          feedCam.updateProjectionMatrix();
          feedCam.position.set(
            focus.x + Math.sin(ang) * L * 0.78,
            focus.y + L * 0.5,
            focus.z + Math.cos(ang) * L * 0.78,
          );
          feedCam.lookAt(focus);

          if (thermal) {
            thermalMat.uniforms.uHot.value.copy(tankRoot.localToWorld(engineLocal.clone()));
            thermalMat.uniforms.uHot2.value.copy(tankRoot.localToWorld(exhaustLocal.clone()));
            thermalMat.uniforms.uR.value = L * 0.12;
            tankMeshes.forEach((t) => (t.mesh.material = thermalMat));
          }

          const prevTone = renderer.toneMappingExposure;
          renderer.setRenderTarget(feedRT);
          renderer.setClearColor(thermal ? 0x07080c : 0xc9d3d9, 1);
          renderer.clear();
          renderer.render(scene, feedCam);
          renderer.setRenderTarget(null);
          renderer.setClearColor(0x000000, 0);
          renderer.toneMappingExposure = prevTone;
          if (thermal) tankMeshes.forEach((t) => (t.mesh.material = t.material));
          if (drone) drone.group.visible = droneWas;
          if (hostile) hostile.group.visible = hostileWas;
          droneLink.visible = linkWas;
          if (shadowMesh) shadowMesh.visible = shadowWas;

          if (feedPixels && feedRT) {
            renderer.readRenderTargetPixels(feedRT, 0, 0, fw, fh, feedPixels);
            if (feedCanvas.width !== fw || feedCanvas.height !== fh) {
              feedCanvas.width = fw;
              feedCanvas.height = fh;
              feedImageData = feedCtx.createImageData(fw, fh);
            }
            if (!feedImageData || feedImageData.width !== fw || feedImageData.height !== fh) {
              feedImageData = feedCtx.createImageData(fw, fh);
            }
            // WebGL is bottom-up; canvas 2D is top-down — flip rows while copying.
            const dst = feedImageData.data;
            const row = fw * 4;
            for (let y = 0; y < fh; y++) {
              const srcOff = (fh - 1 - y) * row;
              const dstOff = y * row;
              dst.set(feedPixels.subarray(srcOff, srcOff + row), dstOff);
            }
            feedCtx.putImageData(feedImageData, 0, 0);
          }
        }
      }
    }
  };
  const tmpPx = { x: 0, y: 0 };
  raf = requestAnimationFrame(tick);

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) {
        visible = false;
        pin.setAttribute("data-inactive", "");
        pin.style.display = "none";
        pin.style.visibility = "hidden";
        pin.style.opacity = "0";
        pin.style.pointerEvents = "none";
      }
    },
    { rootMargin: "0px" },
  );
  io.observe(section);

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onPointer);
    domeFx?.dispose();
    geometries.forEach((g) => g.dispose());
    disposables.forEach((d) => d.dispose());
    feedRT?.dispose();
    feedRT = null;
    feedPixels = null;
    feedImageData = null;
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    labelRenderer.domElement.remove();
  };
}
