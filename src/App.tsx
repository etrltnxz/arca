import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LauncherShell } from "./components/LauncherShell";
import { KineticProvider, useKinetic } from "./lib/KineticContext";
import { CartCheckoutPage } from "./pages/CartCheckoutPage";
import { GameDetailPage } from "./pages/GameDetailPage";
import { LibraryPage } from "./pages/LibraryPage";
import { NewsCommunityPage } from "./pages/NewsCommunityPage";
import { StoreHomePage } from "./pages/StoreHomePage";

function AppRoutes() {
  const { loading, error, refresh } = useKinetic();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-sm bg-volt text-on-volt font-headline font-bold flex items-center justify-center">
          K
        </div>
        <span className="font-mono text-xs text-on-surface-variant">
          Initializing KINETIC Client Telemetry...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-headline font-bold text-lg text-on-surface">Connection Interrupted</p>
        <p className="text-xs text-on-surface-variant max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="px-4 py-2 rounded bg-volt text-on-volt text-xs font-bold"
        >
          Reconnect Client
        </button>
      </div>
    );
  }

  return (
    <LauncherShell>
      <Routes>
        <Route path="/" element={<StoreHomePage />} />
        <Route path="/game/:slug" element={<GameDetailPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/cart" element={<CartCheckoutPage />} />
        <Route path="/news" element={<NewsCommunityPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </LauncherShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <KineticProvider>
        <AppRoutes />
      </KineticProvider>
    </BrowserRouter>
  );
}

export default App;
