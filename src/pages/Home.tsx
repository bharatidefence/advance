import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Nav } from "../components/Nav";
import { Splash } from "../components/Splash";
import { company } from "../data/content";
import { useLenis } from "../hooks/useLenis";
import { scrollToHash } from "../lib/scrollToHash";
import { Closing } from "../sections/Closing";
import { TankJourney } from "../sections/TankJourney";
import { Platforms } from "../sections/Platforms";
import { Promise } from "../sections/Promise";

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
          <TankJourney ready={siteReady} />
          <Promise />
          <Platforms />
          <Closing />
        </main>
      </div>
    </>
  );
}
