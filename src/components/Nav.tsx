import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { company, nav } from "../data/content";
import { cn } from "../lib/cn";
import { scrollToHash } from "../lib/scrollToHash";
import styles from "./Nav.module.css";

const blurLayers = [1, 2, 3, 4, 5] as const;

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [onDark, setOnDark] = useState(false);
  const { pathname } = useLocation();

  // Light text while the bar sits over a section marked data-tone="dark".
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const probe = 40; // roughly the vertical centre of the bar
      const dark = [
        ...document.querySelectorAll<HTMLElement>('[data-tone="dark"]'),
      ].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= probe && r.bottom >= probe;
      });
      setOnDark(dark);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const navigate = useNavigate();

  const go = (href: string) => {
    setOpen(false);
    const hash = href.includes("#") ? href.slice(href.indexOf("#")) : href;
    // On a module page only the contact section exists locally; everything
    // else lives on the home page.
    if (!scrollToHash(hash) && pathname !== "/") {
      navigate(`/${hash}`);
    }
  };

  return (
    <>
      <header
        className={cn(
          styles.nav,
          scrolled && styles.navScrolled,
          onDark && styles.onDark,
        )}
      >
        <div className={styles.blur} aria-hidden="true">
          {blurLayers.map((layer) => (
            <span
              key={layer}
              className={cn(styles.blurLayer, styles[`blurLayer${layer}`])}
            />
          ))}
        </div>

        <div className={styles.inner}>
          <Link to="/" className={styles.brand} aria-label={`${company.name} home`}>
            <img
              src="/logo.png"
              alt=""
              className={styles.brandImg}
              width={40}
              height={28}
            />
            <span className={styles.brandName}>{company.name}</span>
          </Link>

          <nav className={styles.links} aria-label="Primary">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={styles.link}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.href);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <a
            href="#contact"
            className={cn("btn", "btn-primary", styles.cta)}
            onClick={(e) => {
              e.preventDefault();
              go("#contact");
            }}
          >
            Contact
          </a>

          <button
            type="button"
            className={styles.menuBtn}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            className={styles.drawer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              className={styles.panel}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "tween",
                duration: 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.panelHead}>
                <span className={styles.brandName}>Menu</span>
                <button
                  type="button"
                  className={styles.menuBtn}
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className={styles.panelLinks}>
                {nav.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    className={styles.panelLink}
                    onClick={() => go(item.href)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <a
                href="#contact"
                className="btn btn-primary"
                onClick={(e) => {
                  e.preventDefault();
                  go("#contact");
                }}
              >
                Speak with us
              </a>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
