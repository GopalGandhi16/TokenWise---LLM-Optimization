import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Lazy-load heavier routes so initial LandingPage JS stays lightweight for mobile Lighthouse
const CalculatorPage = lazy(() => import("./pages/CalculatorPage.jsx"));
const ResultsPage = lazy(() => import("./pages/ResultsPage.jsx"));
const ReportPage = lazy(() => import("./pages/ReportPage.jsx"));

function RouteFallback() {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-4xl items-center justify-center px-4 py-24 text-sm font-medium text-slate-600"
    >
      Loading page…
    </div>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <MainLayout>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/report/:reportId" element={<ReportPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;
