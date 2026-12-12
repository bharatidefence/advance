import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import styles from "./ModelOrbit.module.css";

type ModelOrbitProps = {
  src: string;
  /** Accessible label for the canvas. */
  label: string;
  className?: string;
  /** Start WebGL immediately instead of waiting for intersection. */
  eager?: boolean;
  /** Hide the drag caption (when a parent HUD already explains the stage). */
  showHint?: boolean;
};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** One network fetch per GLB, shared across every viewer on the page. */
const gltfCache = new Map<string, Promise<THREE.Group>>();

function loadGltf(src: string) {
  let pending = gltfCache.get(src);
  if (!pending) {
    pending = loader.loadAsync(src).then((gltf) => gltf.scene);
    gltfCache.set(src, pending);
  }
  return pending;
}

/** Fit a loaded GLB into a unit box around the origin, sitting on y=0. Keeps existing rotation. */
function fitModel(model: THREE.Object3D, targetSize = 1.7) {
  model.position.set(0, 0, 0);
  model.scale.set(1, 1, 1);
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  if (box.isEmpty()) return 1;
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  model.scale.setScalar(targetSize / maxDim);
  model.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(model);
  const mid = fitted.getCenter(new THREE.Vector3());
  model.position.sub(mid);
  model.updateMatrixWorld(true);

  const grounded = new THREE.Box3().setFromObject(model);
  model.position.y -= grounded.min.y;
  model.updateMatrixWorld(true);
  return grounded.getSize(new THREE.Vector3()).y || targetSize * 0.5;
}

/** Full-bleed-friendly GLB viewer: drag to orbit. Starts only when on-screen. */
export function ModelOrbit({
  src,
  label,
  className,
  eager = false,
  showHint = true,
}: ModelOrbitProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading…");
  const [active, setActive] = useState(eager);

  useEffect(() => {
    if (eager) return;
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setActive(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!active) return;
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    const maxDpr = window.matchMedia("(max-width: 720px)").matches ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.95;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
    camera.position.set(2.4, 1.5, 3.0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 1.0;
    controls.maxDistance = 10;
    controls.target.set(0, 0.45, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x222a2e, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 7, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.45);
    fill.position.set(-3, 2, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x087ea4, 0.55);
    rim.position.set(-5, 2, -3);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    const resize = () => {
      const w = host.clientWidth;
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const stopSpin = () => {
      controls.autoRotate = false;
    };
    renderer.domElement.addEventListener("pointerdown", stopSpin);

    const tick = () => {
      frame = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    setStatus("Loading…");
    loadGltf(src)
      .then((source) => {
        if (disposed) return;
        const model = source.clone(true);
        // Hull faces +X in the combined export — turn to a nicer default view.
        model.rotation.y = -Math.PI / 2;
        root.clear();
        root.add(model);
        const narrow = host.clientWidth < 720;
        const h = fitModel(model, narrow ? 2.05 : 2.6);
        controls.target.set(0, h * 0.38, 0);
        camera.position.set(narrow ? 2.05 : 1.6, Math.max(0.95, h * 0.55), narrow ? 2.7 : 2.2);
        controls.minDistance = narrow ? 1.6 : 1.2;
        controls.maxDistance = 8;
        controls.update();
        setStatus("");
      })
      .catch((err) => {
        console.error("ModelOrbit: failed to load", src, err);
        if (!disposed) setStatus("Model failed to load");
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", stopSpin);
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
    };
  }, [src, active]);

  return (
    <div
      ref={rootRef}
      className={className ? `${styles.viewer} ${className}` : styles.viewer}
      role="img"
      aria-label={label}
    >
      <div ref={hostRef} className={styles.canvas} />
      {status ? <p className={styles.status}>{status}</p> : null}
      {showHint ? <p className={styles.hint}>Drag to turn</p> : null}
    </div>
  );
}
