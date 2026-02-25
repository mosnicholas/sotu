import { BrowserRouter, Routes, Route, Link } from "react-router";
import { Layout } from "./components/layout/Layout";
import HomePage from "./pages/HomePage";
import RiverPage from "./pages/RiverPage";
import MapPage from "./pages/MapPage";
import WebPage from "./pages/WebPage";
import ShapePage from "./pages/ShapePage";
import SpeechDetailPage from "./pages/SpeechDetailPage";
import ComparePage from "./pages/ComparePage";
import StatsPage from "./pages/StatsPage";
import DataPage from "./pages/DataPage";
import SpeechesPage from "./pages/SpeechesPage";

function NotFound() {
  return (
    <div style={{ padding: "4rem 2rem", textAlign: "center" }}>
      <h1>404 - Page Not Found</h1>
      <p style={{ marginTop: "1rem", color: "var(--color-text-secondary)" }}>
        The page you are looking for does not exist.
      </p>
      <Link to="/" style={{ marginTop: "1.5rem", display: "inline-block" }}>
        Back to Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="river" element={<RiverPage />} />
          <Route path="map" element={<MapPage />} />
          <Route path="web" element={<WebPage />} />
          <Route path="shape" element={<ShapePage />} />
          <Route path="speeches" element={<SpeechesPage />} />
          <Route path="speech/:id" element={<SpeechDetailPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="data" element={<DataPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
