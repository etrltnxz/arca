import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ArcaLogo } from "./components/ArcaLogo";
import { LauncherShell } from "./components/LauncherShell";
import { KineticProvider, useKinetic } from "./lib/KineticContext";
import { StoreHomePage } from "./pages/StoreHomePage";

const CategoriesPage = lazy(() =>
  import("./pages/CategoriesPage").then((m) => ({ default: m.CategoriesPage }))
);
const GameDetailPage = lazy(() =>
  import("./pages/GameDetailPage").then((m) => ({ default: m.GameDetailPage }))
);
const LibraryPage = lazy(() =>
  import("./pages/LibraryPage").then((m) => ({ default: m.LibraryPage }))
);
const CartCheckoutPage = lazy(() =>
  import("./pages/CartCheckoutPage").then((m) => ({ default: m.CartCheckoutPage }))
);
const NewsCommunityPage = lazy(() =>
  import("./pages/NewsCommunityPage").then((m) => ({ default: m.NewsCommunityPage }))
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);

function RouteFallback() {
  return (
    <div className="py-16 flex items-center justify-center font-mono text-xs text-on-surface-variant">
      Loading view...
    </div>
  );
}

function AppRoutes() {
  const { loading, error, refresh } = useKinetic();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3">
        <ArcaLogo className="w-10 h-10" />
        <span className="font-mono text-xs text-on-surface-variant">
          Initializing ARCA Client Telemetry...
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
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<StoreHomePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/game/:slug" element={<GameDetailPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/cart" element={<CartCheckoutPage />} />
          <Route path="/news" element={<NewsCommunityPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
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
