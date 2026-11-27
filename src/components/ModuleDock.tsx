import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import type { DockEffect, DockEffectInstance } from "./dockEffects";
import styles from "./ModuleDock.module.css";

export type DockModel = {
  src: string;
  /** Share of the dock the model fills. */
  fit: number;
  /** Resting rotation [pitch, yaw, roll] in radians (XYZ order: turntable yaw, then camera-space pitch). */
  rotation: [number, number, number];
  /** Optional animated dressing (screen content, sensor overlays). */
  effect?: DockEffect;
};

type ModuleDockProps = {
  models: DockModel[];
  /** Index of the model in focus, or -1 for none. */
  activeIndex: number;
  className?: string;
};

// Motion constants mirrored from the reference services dock.
const REVEAL_DAMP = 8.5;
const DRAG_SPEED = 0.008;
const DRAG_PITCH_LIMIT = Math.PI * 0.42;
const AUTO_ROTATE_SPEED = 0.28;
const INERTIA_DECAY = 7;
const ROTATION_DAMP = 11;

const CAMERA_FOV = 30;
const CAMERA_DISTANCE = 10;
/** Share of the dock a model's mean footprint fills (tuned by eye). */
const FOOTPRINT_FILL = 0.66;

type Entry = {
  config: DockModel;
  group: THREE.Group;
  materials: { material: THREE.Material; opacity: number }[];
  effect: DockEffectInstance | null;
  maxDimension: number;
  /** Mean on-screen footprint (sqrt of width × height, model units) over a full turn. */
  footprint: number;
  /** Widest / tallest projected extent over a full turn (model units). */
  peakWidth: number;
  peakHeight: number;
  reveal: number;
  baseScale: number;
  dragPitch: number;
  dragYaw: number;
  autoYaw: number;
  velocityPitch: number;
  velocityYaw: number;
  targetQuaternion: THREE.Quaternion;
};

export function ModuleDock({ models, activeIndex, className }: ModuleDockProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(activeIndex);
  const reduced = usePrefersReducedMotion();
  activeRef.current = activeIndex;

  useEffect(() => {
    const host = hostRef.current;
    const cursor = cursorRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = styles.canvas;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    camera.position.set(0, 0, CAMERA_DISTANCE);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2226, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x087ea4, 0.6);
    rim.position.set(-6, 2, -4);
    scene.add(rim);

    const entries: (Entry | null)[] = models.map(() => null);
    let disposed = false;
    let lastActive = -1;
    let width = 1;
    let height = 1;

    // The GLBs require meshopt geometry and Basis (KTX2) textures.
    const ktx2 = new KTX2Loader().setTranscoderPath("/basis/").detectSupport(renderer);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
    const sources = new Map<string, Promise<THREE.Group>>();
    const loadSource = (src: string) => {
      if (!sources.has(src)) {
        sources.set(src, loader.loadAsync(src).then((gltf) => gltf.scene));
      }
      return sources.get(src)!;
    };

    const setOpacity = (entry: Entry, alpha: number) => {
      entry.materials.forEach(({ material, opacity }) => {
        material.opacity = opacity * alpha;
      });
    };

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const resetEntry = (entry: Entry) => {
      entry.dragPitch = 0;
      entry.dragYaw = 0;
      entry.autoYaw = 0;
      entry.velocityPitch = 0;
      entry.velocityYaw = 0;
      entry.reveal = 0;
      const [rx, ry, rz] = entry.config.rotation;
      entry.targetQuaternion.setFromEuler(new THREE.Euler(rx, ry, rz, "XYZ"));
      entry.group.quaternion.copy(entry.targetQuaternion);
      entry.group.scale.setScalar(0.0001);
      setOpacity(entry, 0);
    };

    const textureSlots = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"] as const;

    models.forEach((config, index) => {
      loadSource(config.src)
        .then((source) => {
          if (disposed) return;
          const clone = source.clone(true);

          // Keep the authored PBR materials, but give every entry its own copies so it can fade alone.
          const cloned = new Map<THREE.Material, THREE.Material>();
          const own = (m: THREE.Material) => {
            if (!cloned.has(m)) {
              const copy = m.clone();
              const textured = copy as THREE.Material & Partial<Record<(typeof textureSlots)[number], THREE.Texture | null>>;
              textureSlots.forEach((slot) => {
                const tex = textured[slot];
                if (tex) tex.anisotropy = maxAnisotropy;
              });
              cloned.set(m, copy);
            }
            return cloned.get(m)!;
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

          const group = new THREE.Group();
          group.add(clone);
          group.visible = false;
          scene.add(group);

          const effect = config.effect?.({ root: group, model: clone, size }) ?? null;

          const materials: Entry["materials"] = [];
          const seen = new Set<THREE.Material>();
          clone.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) => {
              if (seen.has(material)) return;
              seen.add(material);
              materials.push({ material, opacity: material.opacity });
              material.transparent = true;
            });
          });

          group.updateMatrixWorld(true);
          const fullSize = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());

          // Measure how big the model looks on screen while it turns, so a long tank and a
          // compact tablet end up the same visual size. Orthographic estimate from the 8
          // corners of the model's bounding box at 12 yaw steps around its resting pose.
          const [rx, ry, rz] = config.rotation;
          const half = size.clone().multiplyScalar(0.5);
          const corner = new THREE.Vector3();
          const spin = new THREE.Quaternion();
          const YAW_STEPS = 12;
          let sumFootprint = 0;
          let peakWidth = 0.001;
          let peakHeight = 0.001;
          for (let k = 0; k < YAW_STEPS; k++) {
            spin.setFromEuler(new THREE.Euler(rx, ry + (k / YAW_STEPS) * Math.PI * 2, rz, "XYZ"));
            let minX = Infinity;
            let maxX = -Infinity;
            let minY = Infinity;
            let maxY = -Infinity;
            for (let c = 0; c < 8; c++) {
              corner
                .set(c & 1 ? half.x : -half.x, c & 2 ? half.y : -half.y, c & 4 ? half.z : -half.z)
                .applyQuaternion(spin);
              minX = Math.min(minX, corner.x);
              maxX = Math.max(maxX, corner.x);
              minY = Math.min(minY, corner.y);
              maxY = Math.max(maxY, corner.y);
            }
            const pw = maxX - minX;
            const ph = maxY - minY;
            sumFootprint += Math.sqrt(pw * ph);
            peakWidth = Math.max(peakWidth, pw);
            peakHeight = Math.max(peakHeight, ph);
          }

          const entry: Entry = {
            config,
            group,
            materials,
            effect,
            footprint: Math.max(sumFootprint / YAW_STEPS, 0.001),
            peakWidth,
            peakHeight,
            maxDimension: Math.max(fullSize.x, fullSize.y, fullSize.z, 0.001),
            reveal: 0,
            baseScale: 0,
            dragPitch: 0,
            dragYaw: 0,
            autoYaw: 0,
            velocityPitch: 0,
            velocityYaw: 0,
            targetQuaternion: new THREE.Quaternion(),
          };
          resetEntry(entry);
          entries[index] = entry;
        })
        .catch((err) => {
          console.error(`ModuleDock: failed to load ${config.src}`, err);
        });
    });

    const resize = () => {
      width = host.clientWidth || 1;
      height = host.clientHeight || 1;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Every model gets the same visual footprint (area-equivalent), then is clamped so
    // it never clips the dock edges at any point in its turn.
    const targetScale = (entry: Entry) => {
      const visibleHeight =
        2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) * 0.5) * CAMERA_DISTANCE;
      const worldPerPixel = visibleHeight / height;
      const desiredPixels = Math.min(width * 0.88, height * 0.86);
      const byFootprint = ((desiredPixels * worldPerPixel) / entry.footprint) * FOOTPRINT_FILL * entry.config.fit;
      const byWidth = (width * 0.94 * worldPerPixel) / entry.peakWidth;
      const byHeight = (height * 0.9 * worldPerPixel) / entry.peakHeight;
      const byFull = (desiredPixels * worldPerPixel) / entry.maxDimension;
      return Math.min(byFootprint, byWidth, byHeight, byFull * 1.1);
    };

    const drag = { active: false, pointerId: -1, lastX: 0, lastY: 0 };
    const activeEntry = () => entries[activeRef.current] ?? null;

    const moveCursor = (e: PointerEvent) => {
      if (!cursor || e.pointerType !== "mouse") return;
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    };

    const onPointerDown = (e: PointerEvent) => {
      const entry = activeEntry();
      if (!entry) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      entry.velocityPitch = 0;
      entry.velocityYaw = 0;
      host.setPointerCapture(e.pointerId);
      host.classList.add(styles.dragging);
      cursor?.classList.add(styles.cursorDragging);
    };

    const onPointerMove = (e: PointerEvent) => {
      moveCursor(e);
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const entry = activeEntry();
      if (!entry) return;
      const yawDelta = (e.clientX - drag.lastX) * DRAG_SPEED;
      const pitchDelta = (e.clientY - drag.lastY) * DRAG_SPEED;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      entry.dragYaw += yawDelta;
      entry.dragPitch += pitchDelta;
      entry.velocityYaw = yawDelta;
      entry.velocityPitch = pitchDelta;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      drag.active = false;
      drag.pointerId = -1;
      host.classList.remove(styles.dragging);
      cursor?.classList.remove(styles.cursorDragging);
    };

    const onPointerEnter = (e: PointerEvent) => {
      if (!cursor || e.pointerType !== "mouse") return;
      moveCursor(e);
      cursor.classList.add(styles.cursorVisible);
    };

    const onPointerLeave = () => {
      cursor?.classList.remove(styles.cursorVisible, styles.cursorDragging);
    };

    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerUp);
    host.addEventListener("pointercancel", onPointerUp);
    host.addEventListener("pointerenter", onPointerEnter);
    host.addEventListener("pointerleave", onPointerLeave);

    const autoRotate = reduced ? 0 : AUTO_ROTATE_SPEED;
    let raf = 0;
    let last = performance.now();
    let visible = true;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const effectTime = reduced ? 0 : now / 1000;

      const active = activeRef.current;
      if (active !== lastActive) {
        lastActive = active;
        const entry = entries[active];
        if (entry) {
          resetEntry(entry);
          entry.group.visible = true;
        }
      }

      entries.forEach((entry, index) => {
        if (!entry) return;
        const isActive = index === active;

        entry.reveal = THREE.MathUtils.damp(
          entry.reveal,
          isActive ? 1 : 0,
          REVEAL_DAMP,
          dt,
        );

        if (!isActive && entry.reveal < 0.002) {
          entry.reveal = 0;
          entry.group.scale.setScalar(0.0001);
          setOpacity(entry, 0);
          entry.group.visible = false;
          return;
        }

        entry.group.visible = true;
        if (isActive) entry.baseScale = targetScale(entry);

        const reveal = THREE.MathUtils.clamp(entry.reveal, 0, 1);
        // power3.out: fast growth, soft landing.
        const revealEase = 1 - Math.pow(1 - reveal, 3);
        entry.group.scale.setScalar(Math.max(0.0001, entry.baseScale * revealEase));
        const alpha = THREE.MathUtils.clamp(reveal * 1.8, 0, 1);
        setOpacity(entry, alpha);
        entry.effect?.update(effectTime, alpha);

        if (!isActive) return;

        if (!drag.active) {
          entry.autoYaw = (entry.autoYaw + autoRotate * dt) % (Math.PI * 2);
          const step = Math.min(1.5, dt * 60);
          entry.dragPitch += entry.velocityPitch * step;
          entry.dragYaw += entry.velocityYaw * step;
          const inertia = Math.exp(-INERTIA_DECAY * dt);
          entry.velocityPitch *= inertia;
          entry.velocityYaw *= inertia;
        }

        entry.dragPitch = THREE.MathUtils.clamp(
          entry.dragPitch,
          -DRAG_PITCH_LIMIT,
          DRAG_PITCH_LIMIT,
        );

        const [rx, ry, rz] = entry.config.rotation;
        entry.targetQuaternion.setFromEuler(
          new THREE.Euler(
            rx + entry.dragPitch,
            ry + entry.autoYaw + entry.dragYaw,
            rz,
            "XYZ",
          ),
        );
        entry.group.quaternion.slerp(
          entry.targetQuaternion,
          1 - Math.exp(-ROTATION_DAMP * dt),
        );
      });

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "200px" },
    );
    io.observe(host);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerUp);
      host.removeEventListener("pointercancel", onPointerUp);
      host.removeEventListener("pointerenter", onPointerEnter);
      host.removeEventListener("pointerleave", onPointerLeave);
      entries.forEach((entry) => {
        entry?.effect?.dispose();
        entry?.materials.forEach(({ material }) => material.dispose());
      });
      ktx2.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [models, reduced]);

  return (
    <>
      <div
        ref={hostRef}
        className={cn(styles.dock, className)}
        aria-label="Interactive 3D model — drag to rotate"
        role="img"
      />
      <div ref={cursorRef} className={styles.cursor} aria-hidden="true">
        <div className={styles.cursorInner}>DRAG</div>
      </div>
    </>
  );
}
