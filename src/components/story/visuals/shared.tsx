import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import s from "./visuals.module.css";

/** Every tile is drawn on a 320 × 200 board and scales uniformly. */
export const W = 320;
export const H = 200;

export const cx = (...c: Array<string | false | undefined | null>) => c.filter(Boolean).join(" ");
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Position + size in board units, expressed as percentages of the tile. */
export const box = (x: number, y: number, w: number, h?: number): CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  ...(h === undefined ? {} : { height: `${(h / H) * 100}%` }),
});

/** Map pixels of an `object-fit: cover` photo to board units. */
export function cover(iw: number, ih: number) {
  const k = Math.max(W / iw, H / ih);
  const ox = (W - iw * k) / 2;
  const oy = (H - ih * k) / 2;
  return { k, map: (x: number, y: number): [number, number] => [ox + x * k, oy + y * k] };
}

/**
 * Drives a per-frame callback while the tile is on screen. The callback
 * writes straight to the DOM (no React renders). With reduced motion it
 * paints one still frame.
 */
export function useFrame(cb: (t: number) => void, still = 4.2): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  const fn = useRef(cb);
  fn.current = cb;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fn.current(still);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      fn.current((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (entry.isIntersecting) raf = requestAnimationFrame(tick);
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [still]);

  return ref;
}

type TileProps = {
  tone?: "dark" | "light";
  frameRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
};

export function Tile({ tone = "dark", frameRef, children }: TileProps) {
  return (
    <div ref={frameRef} className={cx(s.tile, tone === "light" && s.light)}>
      {children}
    </div>
  );
}

type Callout = {
  label: string;
  /** Percent position inside the frame. */
  x: number;
  y: number;
  /** Optional second line under the label. */
  sub?: string;
};

type PhotoFigureProps = {
  src: string;
  alt?: string;
  tone?: "dark" | "light";
  fit?: "cover" | "contain";
  /** Soft wash so labels stay readable on busy photos. */
  veil?: boolean;
  callouts?: Callout[];
  badge?: string;
  foot?: string;
  frameRef?: RefObject<HTMLDivElement | null>;
  children?: ReactNode;
};

/**
 * Product-first figure: real asset + sparse callouts.
 * Pattern used by defense hardware pages (e.g. ZeroMark): show the thing,
 * mark what was added — do not invent a fake operator UI.
 */
export function PhotoFigure({
  src,
  alt = "",
  tone = "light",
  fit = "cover",
  veil = true,
  callouts = [],
  badge,
  foot,
  frameRef,
  children,
}: PhotoFigureProps) {
  return (
    <Tile tone={tone} frameRef={frameRef}>
      <img
        className={cx(s.photo, fit === "contain" && s.photoContain)}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
      {veil ? <div className={s.photoVeil} /> : null}
      {children}
      {callouts.map((c) => (
        <span
          key={`${c.label}-${c.x}-${c.y}`}
          className={s.photoCallout}
          style={{ left: `${c.x}%`, top: `${c.y}%` }}
        >
          <i />
          <b>{c.label}</b>
          {c.sub ? <em>{c.sub}</em> : null}
        </span>
      ))}
      {badge ? <Tag at="tl">{badge}</Tag> : null}
      {foot ? <Tag at="bl">{foot}</Tag> : null}
    </Tile>
  );
}

type TagProps = { at: "tl" | "tr" | "bl" | "br"; children: ReactNode; className?: string };
export function Tag({ at, children, className }: TagProps) {
  return <span className={cx(s.tag, s[at], className)}>{children}</span>;
}

/** Four camera-style corner brackets. */
export function Brackets() {
  return (
    <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path
        className={s.bracket}
        d="M10 26 V10 H26 M294 10 H310 V26 M310 174 V190 H294 M26 190 H10 V174"
      />
    </svg>
  );
}

/** Shared SVG colour filters for the photo tiles. */
export function ThermalDefs({ id }: { id: string }) {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        {/* Iron-bow thermal palette (cold = violet, hot = white) */}
        <filter id={`${id}-iron`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="-1.5" intercept="1.12" />
            <feFuncG type="linear" slope="-1.5" intercept="1.12" />
            <feFuncB type="linear" slope="-1.5" intercept="1.12" />
          </feComponentTransfer>
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0 0.16 0.62 0.96 1 1" />
            <feFuncG type="table" tableValues="0 0 0.08 0.45 0.86 1" />
            <feFuncB type="table" tableValues="0.02 0.4 0.42 0.12 0.3 1" />
          </feComponentTransfer>
        </filter>
        {/* Night-vision phosphor green */}
        <filter id={`${id}-nv`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="1.5" intercept="-0.42" />
            <feFuncG type="linear" slope="1.5" intercept="-0.42" />
            <feFuncB type="linear" slope="1.5" intercept="-0.42" />
          </feComponentTransfer>
          <feColorMatrix
            type="matrix"
            values="0.12 0 0 0 0   0.95 0 0 0 0.02   0.3 0 0 0 0   0 0 0 1 0"
          />
        </filter>
      </defs>
    </svg>
  );
}
