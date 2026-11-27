import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { useLiquidGlass } from "../hooks/useLiquidGlass";
import styles from "./GlassSelect.module.css";

interface Props {
  label: string;
  name: string;
  options: readonly string[];
  defaultValue?: string;
}

/** Moves the sheen highlight to the pointer. */
function trackLight(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--gx", `${e.clientX - r.left}px`);
  el.style.setProperty("--gy", `${e.clientY - r.top}px`);
}

export function GlassSelect({ label, name, options, defaultValue }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const labelId = `${uid}-label`;
  const triggerId = `${uid}-trigger`;
  const listId = `${uid}-list`;
  const optionId = (i: number) => `${uid}-opt-${i}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue ?? options[0]);
  const selected = Math.max(0, options.indexOf(value));
  const [active, setActive] = useState(selected);

  const trigger = useLiquidGlass(triggerRef, { radius: 14, bezel: 12, thickness: 12 });
  const menu = useLiquidGlass(menuRef, {
    radius: 20,
    bezel: 24,
    thickness: 34,
    active: open,
  });

  // The open list is always engaged; the trigger swells only while hovered.
  useEffect(() => {
    menu.engage(open);
    trigger.engage(open);
    // engage() only touches refs, so it is safe to call from this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open]);

  const openMenu = () => {
    setActive(selected);
    setOpen(true);
  };

  const choose = (i: number) => {
    setValue(options[i]);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          const key = e.key.toLowerCase();
          const from = active + 1;
          const order = [...options.keys()];
          const next = [...order.slice(from), ...order.slice(0, from)].find((i) =>
            options[i].toLowerCase().startsWith(key),
          );
          if (next !== undefined) setActive(next);
        }
    }
  };

  return (
    <div
      className={styles.root}
      ref={rootRef}
      style={{ zIndex: open ? 30 : undefined }}
    >
      <span
        id={labelId}
        className={styles.label}
        onClick={() => triggerRef.current?.focus()}
      >
        {label}
      </span>

      <input type="hidden" name={name} value={value} />

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${triggerId}`}
        aria-activedescendant={open ? optionId(active) : undefined}
        className={styles.trigger}
        style={{ backdropFilter: trigger.backdropFilter }}
        onPointerEnter={(e) => {
          trigger.engage(true);
          trackLight(e);
        }}
        onPointerMove={trackLight}
        onPointerLeave={() => trigger.engage(open)}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span>{value}</span>
        <ChevronDown size={18} aria-hidden="true" className={styles.chevron} />
      </button>

      {trigger.filter}

      {open ? (
        <>
          <ul
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className={styles.menu}
            style={{ backdropFilter: menu.backdropFilter }}
            onPointerMove={trackLight}
          >
            {options.map((option, i) => (
              <li
                key={option}
                id={optionId(i)}
                role="option"
                aria-selected={i === selected}
                data-active={i === active || undefined}
                className={styles.option}
                onPointerDown={(e) => e.preventDefault()}
                onMouseMove={() => active !== i && setActive(i)}
                onClick={() => choose(i)}
              >
                <span>{option}</span>
                {i === selected ? <Check size={16} aria-hidden="true" /> : null}
              </li>
            ))}
          </ul>
          {menu.filter}
        </>
      ) : null}
    </div>
  );
}