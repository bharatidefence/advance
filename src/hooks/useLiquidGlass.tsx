import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createDisplacementMap } from "../lib/liquidGlass";

/** Refraction strength when idle; the glass bulges to 1 when engaged. */
const REST = 0.55;

interface Options {
  radius: number;
  bezel: number;
  thickness: number;
  ior?: number;
  blur?: number;
  /** Build the lens map only while this is true (e.g. when a menu is open). */
  active?: boolean;
}

export interface LiquidGlass {
  filter: ReactNode;
  backdropFilter: string | undefined;
  /** Ease the refraction up (true) or back to rest (false). */
  engage: (on: boolean) => void;
}

/**
 * Refractive backdrop for an element. Spread `backdropFilter` into its style,
 * render `filter` once nearby, and call `engage` on hover, focus or open so
 * the lens swells and settles like a liquid surface. Browsers that cannot
 * refract the backdrop (Safari, Firefox) keep the plain CSS blur.
 */
export function useLiquidGlass<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { radius, bezel, thickness, ior = 1.5, blur = 2, active = true }: Options,
): LiquidGlass {
  const id = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [map, setMap] = useState<{ url: string; w: number; h: number } | null>(
    null,
  );

  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const baseScale = useRef(0);
  const level = useRef(0);
  const target = useRef(0);
  const frame = useRef(0);

  const strength = () => baseScale.current * (REST + (1 - REST) * level.current);

  // Spring-like ease toward the target level, writing the SVG attribute
  // directly so no React re-render happens per frame.
  const tick = () => {
    const d = target.current - level.current;
    level.current =
      Math.abs(d) < 0.002 ? target.current : level.current + d * 0.12;
    dispRef.current?.setAttribute("scale", strength().toFixed(2));
    frame.current =
      level.current === target.current ? 0 : requestAnimationFrame(tick);
  };

  const engage = (on: boolean) => {
    target.current = on ? 1 : 0;
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!active || !el) return;

    const build = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w < 8 || h < 8) return;
      const m = createDisplacementMap({
        width: w,
        height: h,
        radius,
        bezel,
        thickness,
        ior,
      });
      if (!m) return;
      baseScale.current = m.maxDisplacement * 2;
      setMap({ url: m.url, w, h });
    };

    build();
    const ro = new ResizeObserver(build);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, active, radius, bezel, thickness, ior]);

  const filter = map ? (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute" }}
    >
      <defs>
        <filter
          id={id}
          filterUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={map.w}
          height={map.h}
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={map.url}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            preserveAspectRatio="none"
            result="map"
          />
          <feDisplacementMap
            ref={(node) => {
              dispRef.current = node;
              node?.setAttribute("scale", strength().toFixed(2));
            }}
            in="SourceGraphic"
            in2="map"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  ) : null;

  return {
    filter,
    backdropFilter: map
      ? `url(#${id}) blur(${blur}px) saturate(1.6) brightness(1.08)`
      : undefined,
    engage,
  };
}