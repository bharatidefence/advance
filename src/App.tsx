import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { ScrollToTop } from "./components/ScrollToTop";
import { HomePage } from "./pages/Home";

const ModulePage = lazy(() =>
  import("./pages/ModulePage").then((m) => ({ default: m.ModulePage })),
);

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/modules/:id"
          element={
            <Suspense fallback={null}>
              <ModulePage />
            </Suspense>
          }
        />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  );
}
