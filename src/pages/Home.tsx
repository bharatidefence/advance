import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Nav } from "../components/Nav";
import { Splash } from "../components/Splash";
import { company } from "../data/content";
import { models } from "../data/models";
import { useLenis } from "../hooks/useLenis";
import { scrollToHash } from "../lib/scrollToHash";
import { Closing } from "../sections/Closing";
import { Platforms } from "../sections/Platforms";
import { Promise } from "../sections/Promise";

const TankJourney = lazy(() =>
  import("../sections/TankJourney").then((m) => ({ default: m.TankJourney })),
);

function shouldShowSplash() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (window.location.hash) return false;
  return params.get("splash") !== "0";
}

export function HomePage() {
  const [splash, setSplash] = useState(shouldShowSplash);
  const siteReady = !splash;

  useLenis(siteReady);

  useEffect(() => {
    document.title = `${company.name} — ${company.product}`;
  }, []);

  // Warm the tank GLB during the splash so the hero appears sooner.
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.href = models.tank;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
    return () => {
      link.remove();
    };
  }, []);

  useEffect(() => {
    if (!siteReady) return;
    const hash = window.location.hash;
    if (!hash) return;
    requestAnimationFrame(() => {
      scrollToHash(hash);
    });
  }, [siteReady]);

  return (
    <>
      <AnimatePresence>
        {splash ? <Splash onDone={() => setSplash(false)} key="splash" /> : null}
      </AnimatePresence>

      <div aria-hidden={splash || undefined} inert={splash || undefined}>
        <Nav />
        <main>
          <Suspense
            fallback={<div className="tank-journey-fallback" style={{ height: "100svh" }} aria-hidden="true" />}
          >
            <TankJourney ready={siteReady} />
          </Suspense>
          <Promise />
          <Platforms />
          <Closing />
        </main>
      </div>
    </>
  );
}
