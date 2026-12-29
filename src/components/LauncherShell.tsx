import {
  Bookmark,
  Gamepad2,
  Library,
  Newspaper,
  Play,
  Search,
  ShoppingCart,
  Square,
  Store,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";
import { CommandPalette, type CommandItem } from "./CommandPalette";
import { FriendsRail } from "./FriendsRail";

export function LauncherShell({ children }: { children: ReactNode }) {
  const {
    state,
    searchQuery,
    setSearchQuery,
    runningGameId,
    stopRunningGame,
    launchGame,
    toggleDownload,
    toasts,
    dismissToast,
  } = useKinetic();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const runningGame = useMemo(
    () => state?.games.find((g) => g.id === runningGameId) ?? null,
    [state, runningGameId]
  );

  const commandItems = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: "nav-store",
        label: "Go to Storefront",
        group: "Navigation",
        hint: "Store",
        icon: Store,
        onSelect: () => navigate("/"),
      },
      {
        id: "nav-library",
        label: "Open Game Library",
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
      for (const lib of state.library.filter((l) => l.installed)) {
        const game = state.games.find((g) => g.id === lib.gameId);
        if (!game) continue;
        base.push({
          id: `launch-${game.id}`,
          label: `Launch ${game.title}`,
          group: "Quick Launch",
          meta: `${lib.playtimeHours}h played`,
          hint: "Play",
          keywords: [game.genre, ...game.tags],
          icon: Play,
          onSelect: () => void launchGame(game.id),
        });
      }

      for (const game of state.games) {
        base.push({
          id: `game-${game.id}`,
          label: game.title,
          group: "Store Catalog",
          meta: game.genre,
          hint: formatPrice(game.saleCents),
          keywords: [game.developer, ...game.tags],
          icon: Gamepad2,
          onSelect: () => navigate(`/game/${game.slug}`),
        });
      }
    }

    return base;
  }, [state, navigate, launchGame, toggleDownload]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Unified Client Top Bar */}
      <header className="sticky top-0 z-30 px-4 py-2.5 bg-surface-lowest border-b border-outline-variant flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-6 h-6 rounded-sm bg-volt text-on-volt flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-current" strokeWidth={2} />
            </div>
            <span className="font-headline font-bold text-base tracking-tight text-on-surface">
              KINETIC CLIENT
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-5">
            {[
              { to: "/", label: "Store", end: true },
              { to: "/library", label: "Library", end: false },
              { to: "/news", label: "News & Community", end: false },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "px-2 py-1 text-sm font-bold border-b-2 transition-colors duration-120",
                    isActive
                      ? "border-volt text-on-surface"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              navigate("/");
            }}
            className="flex items-center w-56 sm:w-72 rounded bg-surface-low border border-outline-variant focus-within:border-volt px-3 py-1.5 gap-2"
          >
            <Search className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search store or library"
              placeholder="Search store or library"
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

          {state && (
            <div className="flex items-center gap-2 pl-2.5 border-l border-outline-variant">
              <img
                src={state.profile.avatarUrl}
                alt={`${state.profile.handle} avatar`}
                className="w-7 h-7 rounded object-cover border border-outline-variant"
              />
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-semibold text-on-surface">{state.profile.handle}</span>
                <span className="font-mono text-[11px] text-volt tabular-nums">
                  {formatPrice(state.profile.walletCents)}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Live Active Session Banner when a game is running */}
      {runningGame && (
        <div className="px-4 py-2 bg-surface-container border-b border-volt/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-volt" />
            <span className="font-semibold text-on-surface">
              Running: {runningGame.title}
            </span>
            <span className="font-mono text-on-surface-variant">
              DX12 • KINETIC Overlay Active • Cloud Sync Armed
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

      {/* 3-Region Client Workspace */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
        <main className="flex-1 p-5 sm:p-6 min-w-0">{children}</main>
        <FriendsRail />
      </div>

      {/* 21st.dev-adapted Quick Command Palette */}
      <CommandPalette items={commandItems} open={paletteOpen} onOpenChange={setPaletteOpen} />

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
