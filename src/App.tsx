import { Route, Routes } from "react-router-dom";
import { ScrollToTop } from "./components/ScrollToTop";
import { HomePage } from "./pages/Home";
import { ModulePage } from "./pages/ModulePage";

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/modules/:id" element={<ModulePage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  );
}
