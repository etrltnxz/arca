import {
  Bookmark,
  Gamepad2,
  Grid2x2,
  Home,
  KeyRound,
  Library,
  LogIn,
  LogOut,
  Newspaper,
  Play,
  Search,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Square,
  X,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";
import { ArcaLogo } from "./ArcaLogo";
import { CommandPalette, type CommandItem } from "./CommandPalette";
import { FriendsRail } from "./FriendsRail";
import { LicenseAuthModal } from "./LicenseAuthModal";
import { KINETIC_EASE } from "./WatermelonUI";

export function LauncherShell({ children }: { children: ReactNode }) {
  const {
    state,
    searchQuery,
    setSearchQuery,
    runningGameId,
    stopRunningGame,
    openLicenseModal,
    toggleDownload,
    logout,
    toasts,
    dismissToast,
  } = useKinetic();
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const runningGame = useMemo(
    () => state?.games.find((g) => g.id === runningGameId) ?? null,
    [state, runningGameId]
  );

  const ownedLicenseMap = useMemo(() => {
    const map = new Map<string, { licenseKey: string; revoked: boolean }>();
    for (const l of state?.library ?? []) {
      map.set(l.gameId, { licenseKey: l.licenseKey, revoked: Boolean(l.licenseRevoked) });
    }
    return map;
  }, [state]);

  const instantSearchResults = useMemo(() => {
    if (!state || !searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.games
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.developer.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [state, searchQuery]);

  const commandItems = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: "nav-home",
        label: "Beranda (Store Home)",
        group: "Navigation",
        hint: "Home",
        icon: Home,
        onSelect: () => navigate("/"),
      },
      {
        id: "nav-categories",
        label: "Browse Categories & Filters",
        group: "Navigation",
        hint: `${state?.games.length ?? 0} titles`,
        icon: Grid2x2,
        onSelect: () => navigate("/categories"),
      },
      {
        id: "nav-library",
        label: "Open Game Library & Licenses",
        group: "Navigation",
        hint: `${state?.library.length ?? 0} owned`,
        icon: Library,
        onSelect: () => navigate("/library"),
      },
      {
        id: "nav-cart",
        label: "View Cart & Checkout",
        group: "Navigation",
        hint: `${state?.cart.length ?? 0} in cart`,
        icon: ShoppingCart,
        onSelect: () => navigate("/cart"),
      },
      {
        id: "nav-news",
        label: "News & Community",
        group: "Navigation",
        hint: "Dispatches",
        icon: Newspaper,
        onSelect: () => navigate("/news"),
      },
    ];

    if (state?.profile?.role === "admin") {
      base.push({
        id: "nav-admin",
        label: "Open Admin Dashboard",
        group: "Administration",
        hint: "Admin",
        icon: Shield,
        onSelect: () => navigate("/admin"),
      });
    }

    if (!state?.authenticated) {
      base.push({
        id: "nav-login",
        label: "Sign In / Switch User or Admin Account",
        group: "Account",
        hint: "Auth",
        icon: LogIn,
        onSelect: () => navigate("/login"),
      });
    }

    if (state?.downloads[0] && state.downloads[0].status !== "completed") {
      base.push({
        id: "cmd-dl-toggle",
        label:
          state.downloads[0].status === "downloading"
            ? "Pause active download"
            : "Resume active download",
        group: "Launcher Controls",
        meta: state.downloads[0].title,
        icon: Zap,
        onSelect: () => void toggleDownload(state.downloads[0].id),
      });
    }

    if (state) {
      for (const lib of state.library.filter((l) => !l.licenseRevoked)) {
        const game = state.games.find((g) => g.id === lib.gameId);
        if (!game) continue;
        base.push({
          id: `auth-${game.id}`,
          label: `Authenticate & Launch ${game.title}`,
          group: "Verified Games",
          meta: lib.licenseKey,
          hint: "Verify",
          keywords: [game.category, ...game.tags],
          icon: Play,
          onSelect: () => openLicenseModal(game.id),
        });
      }

      for (const game of state.games) {
        base.push({
          id: `game-${game.id}`,
          label: game.title,
          group: "Store Catalog",
          meta: game.category,
          hint: formatPrice(game.saleCents),
          keywords: [game.developer, ...game.tags],
          icon: Gamepad2,
          onSelect: () => navigate(`/game/${game.slug}`),
        });
      }
    }

    return base;
  }, [state, navigate, openLicenseModal, toggleDownload]);

  const navItems = [
    { to: "/", label: "Beranda", end: true },
    { to: "/categories", label: "Kategori", end: false },
    { to: "/library", label: "Library", end: false },
    { to: "/news", label: "News", end: false },
    ...(state?.profile?.role === "admin"
      ? [{ to: "/admin", label: "Admin", end: false }]
      : []),
  ];

  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Unified Client Top Bar */}
      <header className="sticky top-0 z-30 px-4 py-2.5 bg-surface-lowest border-b border-outline-variant flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <ArcaLogo className="w-7 h-7" />
            <span className="font-headline font-bold text-base tracking-tight text-on-surface">
              ARCA
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "relative px-2.5 py-1.5 text-xs sm:text-sm font-bold transition-colors duration-120",
                    isActive
                      ? item.to === "/admin"
                        ? "text-volt"
                        : "text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      {item.to === "/admin" && <Shield className="w-3.5 h-3.5 text-volt" />}
                      {item.label}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="kinetic-topnav-underline"
                        transition={{ duration: 0.2, ease: KINETIC_EASE }}
                        className="absolute left-1 right-1 -bottom-[11px] h-[2px] bg-volt"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Smart Search with Live Category + License Dropdown */}
          <div ref={searchWrapRef} className="relative">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setSearchFocused(false);
                navigate(`/categories?q=${encodeURIComponent(searchQuery.trim())}`);
              }}
              className="flex items-center w-52 sm:w-72 rounded bg-surface-low border border-outline-variant focus-within:border-volt px-3 py-1.5 gap-2"
            >
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search games, categories, or tags"
                placeholder="Search games or categories..."
                className="w-full bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Open Quick Command Palette (Ctrl+K)"
                className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface-high border border-outline-variant font-mono text-[10px] text-on-surface-variant hover:text-volt hover:border-volt transition-colors"
              >
                ⌘K
              </button>
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded bg-surface-low border border-outline-variant shadow-2xl z-40 overflow-hidden">
                <div className="px-3 py-2 border-b border-outline-variant bg-surface-lowest flex items-center justify-between text-[11px] font-mono text-on-surface-variant">
                  <span>Search matches ({instantSearchResults.length})</span>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchFocused(false);
                      navigate(`/categories?q=${encodeURIComponent(searchQuery.trim())}`);
                    }}
                    className="text-cyan hover:text-volt"
                  >
                    Filter in Kategori →
                  </button>
                </div>

                {instantSearchResults.length === 0 ? (
                  <div className="p-4 text-xs text-on-surface-variant text-center">
                    No titles matching "{searchQuery}"
                  </div>
                ) : (
                  <div className="divide-y divide-outline-variant/60">
                    {instantSearchResults.map((game) => {
                      const lic = ownedLicenseMap.get(game.id);
                      const licensed = Boolean(lic && !lic.revoked);
                      return (
                        <div
                          key={game.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchFocused(false);
                            navigate(`/game/${game.slug}`);
                          }}
                          className="cursor-pointer p-2.5 flex items-center justify-between gap-3 hover:bg-surface-high transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={game.coverImage}
                              alt={game.title}
                              className="w-10 h-10 rounded-sm object-cover border border-outline-variant shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-on-surface truncate">
                                {game.title}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="font-mono text-[10px] text-cyan">
                                  {game.category}
                                </span>
                                {licensed && (
                                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-volt">
                                    <ShieldCheck className="w-3 h-3" /> Owned
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {licensed ? (
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setSearchFocused(false);
                                  openLicenseModal(game.id);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-volt text-on-volt font-mono text-[10px] font-bold"
                              >
                                <KeyRound className="w-3 h-3" /> Auth
                              </button>
                            ) : (
                              <span className="font-mono text-xs text-on-surface tabular-nums">
                                {formatPrice(game.saleCents)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <Link
            to="/library?tab=wishlist"
            aria-label="Wishlist"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant hover:border-cyan transition-colors duration-120"
          >
            <Bookmark className="w-4 h-4 text-on-surface-variant" strokeWidth={1.75} />
            <span className="font-mono text-xs text-cyan tabular-nums">
              {state?.wishlist.length ?? 0}
            </span>
          </Link>

          <Link
            to="/cart"
            aria-label="Cart and Checkout"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant hover:border-volt transition-colors duration-120"
          >
            <ShoppingCart className="w-4 h-4 text-on-surface-variant" strokeWidth={1.75} />
            <span className="font-mono text-xs px-1.5 py-0.5 rounded-sm bg-volt text-on-volt font-semibold tabular-nums">
              {state?.cart.length ?? 0}
            </span>
          </Link>

          {/* Authenticated Account or Sign In CTA */}
          {state?.authenticated && state.profile ? (
            <div className="flex items-center gap-2 pl-2 border-l border-outline-variant">
              <img
                src={state.profile.avatarUrl}
                alt={`${state.profile.handle} avatar`}
                className="w-7 h-7 rounded object-cover border border-outline-variant"
              />
              <div className="hidden md:flex flex-col leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-on-surface">
                    {state.profile.handle}
                  </span>
                  {state.profile.role === "admin" && (
                    <span className="px-1 py-0.5 rounded-sm bg-volt text-on-volt font-mono text-[9px] font-bold uppercase">
                      ADMIN
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-volt tabular-nums">
                  {formatPrice(state.profile.walletCents)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded bg-surface-container border border-outline-variant hover:border-error text-on-surface-variant hover:text-error transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold transition-colors duration-120"
            >
              <LogIn className="w-3.5 h-3.5" strokeWidth={2} /> Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Live Active Session Banner when a game is running */}
      {runningGame && (
        <div className="px-4 py-2 bg-surface-container border-b border-volt/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-volt" />
            <span className="font-semibold text-on-surface">Running: {runningGame.title}</span>
            <span className="font-mono text-on-surface-variant hidden sm:inline">
              License Verified • DX12 • ARCA Cloud Sync Armed
            </span>
          </div>
          <button
            type="button"
            onClick={stopRunningGame}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface"
          >
            <Square className="w-3 h-3 fill-current text-volt" /> Exit Game
          </button>
        </div>
      )}

      {/* 3-Region Client Workspace (Admin gets full width without Friends rail) */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
        <main className="flex-1 p-5 sm:p-6 min-w-0">{children}</main>
        {!isAdminRoute && <FriendsRail />}
      </div>

      {/* 21st.dev-adapted Quick Command Palette */}
      <CommandPalette items={commandItems} open={paletteOpen} onOpenChange={setPaletteOpen} />

      {/* Game Ownership & License Authentication Modal */}
      <LicenseAuthModal />

      {/* Quiet Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cn(
                "p-3 rounded bg-surface-container border flex items-start justify-between gap-3 shadow-lg",
                t.tone === "error"
                  ? "border-error/60"
                  : t.tone === "volt"
                    ? "border-volt/60"
                    : "border-cyan/60"
              )}
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-xs font-semibold text-on-surface">{t.title}</span>
                {t.detail && <span className="text-xs text-on-surface-variant">{t.detail}</span>}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
