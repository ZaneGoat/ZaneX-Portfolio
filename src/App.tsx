import { lazy, Suspense } from "react";
import { ArrowUpLeft } from "lucide-react";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { PersonaProvider } from "./context/PersonaContext";
import { MusicProvider } from "./context/MusicContext";
import { OperatorClearanceProvider } from "./context/OperatorClearanceContext";
import { ThemeProvider } from "./context/ThemeContext";
import Gateway from "./pages/Gateway";
import Index from "./pages/Index";
import AsciiArtStudio from "./pages/AsciiArtStudio";

const NotFound = lazy(() => import("./pages/NotFound"));
const ArcadeStore = lazy(() => import("./pages/ArcadeStore"));

const PortfolioRoute = () => (
  <>
    <Link
      to="/"
      className="portfolio-gateway-return"
      aria-label="Return to Zane's gateway"
    >
      <ArrowUpLeft aria-hidden="true" size={15} />
      <span>Gateway</span>
    </Link>
    <Index />
  </>
);

const App = () => (
  <ThemeProvider>
    <PersonaProvider>
      <OperatorClearanceProvider>
        <MusicProvider>
          <BrowserRouter>
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<Gateway />} />
                <Route path="/portfolio" element={<PortfolioRoute />} />
                <Route path="/arcade" element={<ArcadeStore />} />
                <Route path="/ascii-art" element={<AsciiArtStudio />} />
                <Route path="/game" element={<Navigate to="/portfolio" replace />} />
                <Route path="/arcane-maze" element={<Navigate to="/portfolio" replace />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </MusicProvider>
      </OperatorClearanceProvider>
    </PersonaProvider>
  </ThemeProvider>
);

export default App;
