import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import { Nav } from "../components/Nav";
import { Splash } from "../components/Splash";
import { company } from "../data/content";
import { type ModuleId } from "../data/modules";
import { useLenis } from "../hooks/useLenis";
import { scrollToHash } from "../lib/scrollToHash";
import { Closing } from "../sections/Closing";
import { HeroDiagram } from "../sections/HeroDiagram";
import { ModulesShowcase } from "../sections/ModulesShowcase";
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

  const navigate = useNavigate();
  const openModule = useCallback(
    (id: ModuleId) => navigate(`/modules/${id}`),
    [navigate],
  );

  return (
    <>
      <AnimatePresence>
        {splash ? <Splash onDone={() => setSplash(false)} key="splash" /> : null}
      </AnimatePresence>

      <div aria-hidden={splash || undefined} inert={splash || undefined}>
        <Nav />
        <main>
          <HeroDiagram onSelectModule={openModule} />
          <Promise />
          <ModulesShowcase />
          <Platforms />
          <Closing />
        </main>
      </div>
    </>
  );
}
