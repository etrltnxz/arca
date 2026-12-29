import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  KineticClientState,
  LicenseVerificationResult,
  OrderRecord,
} from "./types";

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone?: "volt" | "cyan" | "error";
}

interface KineticContextValue {
  state: KineticClientState | null;
  loading: boolean;
  error: string | null;
  storageEngine: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  runningGameId: string | null;
  licenseModalGameId: string | null;
  openLicenseModal: (gameId: string) => void;
  closeLicenseModal: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string; role?: string }>;
  register: (
    email: string,
    handle: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  verifyLicense: (gameId: string) => Promise<LicenseVerificationResult | null>;
  addToCart: (gameId: string, edition?: "Standard" | "Deluxe") => Promise<boolean>;
  removeFromCart: (gameId: string, moveToWishlist?: boolean) => Promise<void>;
  toggleWishlist: (gameId: string) => Promise<void>;
  claimFreeGame: (gameId: string) => Promise<void>;
  installGame: (gameId: string) => Promise<void>;
  uninstallGame: (gameId: string) => Promise<void>;
  toggleFavorite: (gameId: string) => Promise<void>;
  launchGame: (gameId: string) => Promise<boolean>;
  stopRunningGame: () => void;
  toggleDownload: (id?: string) => Promise<void>;
  submitReview: (gameId: string, recommended: boolean, body: string) => Promise<boolean>;
  checkout: (payload: {
    paymentMethod: string;
    promoCode?: string;
    giftRecipient?: string | null;
    sandboxConfirm?: boolean;
  }) => Promise<OrderRecord | null>;
}

const KineticContext = createContext<KineticContextValue | null>(null);

export function KineticProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<KineticClientState | null>(null);
  const [storageEngine, setStorageEngine] = useState<string>("loading");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [runningGameId, setRunningGameId] = useState<string | null>(null);
  const [licenseModalGameId, setLicenseModalGameId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/bootstrap", { credentials: "same-origin" });
      if (!res.ok) throw new Error(`Bootstrap failed (${res.status})`);
      const data = (await res.json()) as KineticClientState;
      setState(data);
      setStorageEngine(data.storageEngine ?? "postgres");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load ARCA client state");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (!prev) return prev;
        const active = prev.downloads.find((d) => d.status === "downloading");
        if (!active) return prev;
        const nextGb = Math.min(active.totalGb, Number((active.downloadedGb + 0.1).toFixed(1)));
        const nextStatus = nextGb >= active.totalGb ? "completed" : "downloading";
        return {
          ...prev,
          downloads: prev.downloads.map((d) =>
            d.id === active.id
              ? {
                  ...d,
                  downloadedGb: nextGb,
                  status: nextStatus,
                  speedMbps:
                    nextStatus === "completed" ? 0 : Number((81.5 + Math.random() * 6.2).toFixed(1)),
                }
              : d
          ),
        };
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: KineticClientState;
      };
      if (!res.ok || !data.state) {
        return { ok: false, error: data.error ?? "Sign in failed." };
      }
      setState(data.state);
      pushToast({
        title: `Signed in as ${data.state.profile?.handle}`,
        detail:
          data.state.profile?.role === "admin"
            ? "Admin Console privileges unlocked"
            : "Game licenses synced",
        tone: "volt",
      });
      return { ok: true, role: data.state.profile?.role };
    },
    [pushToast]
  );

  const register = useCallback(
    async (email: string, handle: string, password: string) => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, handle, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: KineticClientState;
      };
      if (!res.ok || !data.state) {
        return { ok: false, error: data.error ?? "Registration failed." };
      }
      setState(data.state);
      pushToast({
        title: `Account created: ${data.state.profile?.handle}`,
        detail: "$100.00 welcome credit added to ARCA Wallet",
        tone: "volt",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const logout = useCallback(async () => {
    const res = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    const data = (await res.json()) as { state?: KineticClientState };
    setRunningGameId(null);
    if (data.state) {
      setState(data.state);
    } else {
      await refresh();
    }
    pushToast({ title: "Signed out", detail: "Browsing in Guest mode", tone: "cyan" });
  }, [pushToast, refresh]);

  const verifyLicense = useCallback(async (gameId: string) => {
    try {
      const res = await fetch("/api/licenses/verify", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId }),
      });
      const data = (await res.json()) as LicenseVerificationResult;
      return data;
    } catch {
      return null;
    }
  }, []);

  const addToCart = useCallback(
    async (gameId: string, edition: "Standard" | "Deluxe" = "Standard") => {
      const res = await fetch("/api/cart", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId, edition }),
      });
      const data = (await res.json()) as {
        cart?: KineticClientState["cart"];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        pushToast({
          title: res.status === 401 ? "Sign in required" : "Cart update failed",
          detail: data.error,
          tone: "error",
        });
        return false;
      }
      setState((prev) => (prev && data.cart ? { ...prev, cart: data.cart } : prev));
      pushToast({ title: "Added to Cart", detail: data.message, tone: "volt" });
      return true;
    },
    [pushToast]
  );

  const removeFromCart = useCallback(
    async (gameId: string, moveToWishlist = false) => {
      const res = await fetch("/api/cart", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId, moveToWishlist }),
      });
      const data = (await res.json()) as {
        cart?: KineticClientState["cart"];
        wishlist?: string[];
      };
      if (res.ok) {
        setState((prev) =>
          prev
            ? {
                ...prev,
                cart: data.cart ?? prev.cart,
                wishlist: data.wishlist ?? prev.wishlist,
              }
            : prev
        );
        pushToast({
          title: moveToWishlist ? "Moved to Wishlist" : "Removed from Cart",
          tone: "cyan",
        });
      }
    },
    [pushToast]
  );

  const toggleWishlist = useCallback(
    async (gameId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId }),
      });
      const data = (await res.json()) as {
        wishlist?: string[];
        wishlisted?: boolean;
        activities?: KineticClientState["activities"];
        error?: string;
      };
      if (!res.ok) {
        pushToast({
          title: res.status === 401 ? "Sign in required" : "Wishlist error",
          detail: data.error,
          tone: "error",
        });
        return;
      }
      setState((prev) =>
        prev
          ? {
              ...prev,
              wishlist: data.wishlist ?? prev.wishlist,
              activities: data.activities ?? prev.activities,
            }
          : prev
      );
      pushToast({
        title: data.wishlisted ? "Saved to Wishlist" : "Removed from Wishlist",
        tone: data.wishlisted ? "volt" : "cyan",
      });
    },
    [pushToast]
  );

  const runLibraryAction = useCallback(
    async (
      action: "claim" | "install" | "uninstall" | "launch" | "favorite",
      gameId: string,
      label: string
    ) => {
      const res = await fetch("/api/library", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, gameId }),
      });
      const data = (await res.json()) as Partial<KineticClientState> & { error?: string };
      if (!res.ok) {
        pushToast({
          title: res.status === 401 ? "Sign in required" : "License / Library error",
          detail: data.error,
          tone: "error",
        });
        return false;
      }
      setState((prev) =>
        prev
          ? {
              ...prev,
              library: data.library ?? prev.library,
              profile: data.profile ?? prev.profile,
              downloads: data.downloads ?? prev.downloads,
              activities: data.activities ?? prev.activities,
            }
          : prev
      );
      if (action === "launch") {
        setRunningGameId(gameId);
      }
      pushToast({ title: label, tone: action === "uninstall" ? "cyan" : "volt" });
      return true;
    },
    [pushToast]
  );

  const claimFreeGame = useCallback(
    async (gameId: string) => {
      await runLibraryAction("claim", gameId, "Claimed permanently • License key issued");
    },
    [runLibraryAction]
  );

  const installGame = useCallback(
    async (gameId: string) => {
      await runLibraryAction("install", gameId, "Installed to NVMe Library");
    },
    [runLibraryAction]
  );

  const uninstallGame = useCallback(
    async (gameId: string) => {
      await runLibraryAction("uninstall", gameId, "Uninstalled — disk space freed");
    },
    [runLibraryAction]
  );

  const toggleFavorite = useCallback(
    async (gameId: string) => {
      await runLibraryAction("favorite", gameId, "Updated Favorites");
    },
    [runLibraryAction]
  );

  const launchGame = useCallback(
    (gameId: string) => runLibraryAction("launch", gameId, "License authenticated • Launching"),
    [runLibraryAction]
  );

  const stopRunningGame = useCallback(() => {
    setRunningGameId(null);
    pushToast({ title: "Session ended", detail: "Cloud saves synced to ARCA Cloud", tone: "cyan" });
  }, [pushToast]);

  const toggleDownload = useCallback(async (id?: string) => {
    const res = await fetch("/api/downloads", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action: "toggle" }),
    });
    const data = (await res.json()) as { downloads?: KineticClientState["downloads"] };
    if (res.ok && data.downloads) {
      setState((prev) => (prev ? { ...prev, downloads: data.downloads! } : prev));
    }
  }, []);

  const submitReview = useCallback(
    async (gameId: string, recommended: boolean, body: string) => {
      const res = await fetch("/api/reviews", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId, recommended, body }),
      });
      const data = (await res.json()) as Partial<KineticClientState> & { error?: string };
      if (!res.ok) {
        pushToast({ title: "Could not post review", detail: data.error, tone: "error" });
        return false;
      }
      setState((prev) =>
        prev
          ? {
              ...prev,
              reviews: data.reviews ?? prev.reviews,
              games: data.games ?? prev.games,
              activities: data.activities ?? prev.activities,
            }
          : prev
      );
      pushToast({ title: "Review published", detail: "Verified account review saved", tone: "volt" });
      return true;
    },
    [pushToast]
  );

  const checkout = useCallback(
    async (payload: {
      paymentMethod: string;
      promoCode?: string;
      giftRecipient?: string | null;
      sandboxConfirm?: boolean;
    }) => {
      const res = await fetch("/api/checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as Partial<KineticClientState> & {
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !data.order) {
        pushToast({
          title: res.status === 401 ? "Sign in required" : "Checkout failed",
          detail: data.error ?? "Unable to process order",
          tone: "error",
        });
        return null;
      }
      setState((prev) =>
        prev
          ? {
              ...prev,
              profile: data.profile ?? prev.profile,
              library: data.library ?? prev.library,
              cart: data.cart ?? [],
              wishlist: data.wishlist ?? prev.wishlist,
              activities: data.activities ?? prev.activities,
              orders: data.orders ?? prev.orders,
            }
          : prev
      );
      pushToast({
        title: payload.giftRecipient ? `Gift sent to ${payload.giftRecipient}` : "Purchase complete",
        detail: `Order ${data.order.id} • Game licenses issued`,
        tone: "volt",
      });
      return data.order;
    },
    [pushToast]
  );

  const value = useMemo<KineticContextValue>(
    () => ({
      state,
      loading,
      error,
      storageEngine,
      searchQuery,
      setSearchQuery,
      runningGameId,
      licenseModalGameId,
      openLicenseModal: (gameId: string) => setLicenseModalGameId(gameId),
      closeLicenseModal: () => setLicenseModalGameId(null),
      toasts,
      dismissToast,
      pushToast,
      refresh,
      login,
      register,
      logout,
      verifyLicense,
      addToCart,
      removeFromCart,
      toggleWishlist,
      claimFreeGame,
      installGame,
      uninstallGame,
      toggleFavorite,
      launchGame,
      stopRunningGame,
      toggleDownload,
      submitReview,
      checkout,
    }),
    [
      state,
      loading,
      error,
      storageEngine,
      searchQuery,
      runningGameId,
      licenseModalGameId,
      toasts,
      dismissToast,
      pushToast,
      refresh,
      login,
      register,
      logout,
      verifyLicense,
      addToCart,
      removeFromCart,
      toggleWishlist,
      claimFreeGame,
      installGame,
      uninstallGame,
      toggleFavorite,
      launchGame,
      stopRunningGame,
      toggleDownload,
      submitReview,
      checkout,
    ]
  );

  return <KineticContext.Provider value={value}>{children}</KineticContext.Provider>;
}

export function useKinetic() {
  const ctx = useContext(KineticContext);
  if (!ctx) throw new Error("useKinetic must be used inside KineticProvider");
  return ctx;
}
