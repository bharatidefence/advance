import { useEffect, useRef, type ElementType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../lib/cn";
import styles from "./RevealText.module.css";

gsap.registerPlugin(ScrollTrigger);

type RevealTextProps = {
  as?: ElementType;
  className?: string;
  id?: string;
  children: string;
};

/**
 * Masked line reveal: text is split into its rendered lines, each line slides
 * up from behind an overflow mask once the element enters the viewport.
 */
export function RevealText({
  as: Tag = "p",
  className,
  id,
  children,
}: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduced) {
      el.style.visibility = "visible";
      return;
    }

    // Keep React's own text node so it can be restored untouched.
    const originalNodes = Array.from(el.childNodes);
    const text = el.textContent ?? "";

    const wordSpans: HTMLSpanElement[] = [];
    const fragment = document.createDocumentFragment();
    text.split(/(\s+)/).forEach((token) => {
      if (!token) return;
      const span = document.createElement("span");
      span.textContent = token;
      if (/^\s+$/.test(token)) span.dataset.space = "";
      wordSpans.push(span);
      fragment.appendChild(span);
    });
    el.replaceChildren(fragment);

    // Group words into the lines the browser actually laid out.
    const lines: HTMLSpanElement[][] = [];
    let lastTop: number | null = null;
    wordSpans.forEach((span) => {
      const isSpace = span.dataset.space !== undefined;
      if (span.offsetTop !== lastTop && !isSpace) {
        lastTop = span.offsetTop;
        lines.push([]);
      }
      lines[lines.length - 1]?.push(span);
    });

    const lineWrappers = lines.map((words) => {
      const line = document.createElement("span");
      line.className = styles.line;
      const inner = document.createElement("span");
      inner.className = styles.words;
      words.forEach((w) => inner.appendChild(w));
      line.appendChild(inner);
      return { line, inner };
    });
    el.replaceChildren(...lineWrappers.map((l) => l.line));

    const restore = () => {
      el.replaceChildren(...originalNodes);
      el.style.visibility = "visible";
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        // Not `once`: self-killing triggers corrupt ScrollTrigger's refresh loop
        // when they fire during a pinned section's refresh (mid-page reloads).
        scrollTrigger: { trigger: el, start: "top 100%", toggleActions: "play none none none" },
        onComplete: restore,
      });
      tl.set(el, { autoAlpha: 1 });
      tl.from(
        lineWrappers.map((l) => l.inner),
        {
          duration: 1,
          yPercent: 100,
          ease: "power3.out",
          stagger: 0.25,
          delay: 0.2,
        },
      );
    }, el);

    return () => {
      ctx.revert();
      el.replaceChildren(...originalNodes);
      el.style.visibility = "";
    };
  }, [children, reduced]);

  return (
    <Tag ref={ref} id={id} className={cn(styles.reveal, className)}>
      {children}
    </Tag>
  );
}
