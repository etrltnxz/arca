import {
  Download,
  FileText,
  HardDrive,
  KeyRound,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DownloadStrip } from "../components/DownloadStrip";
import { CopyKeyButton, SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";

type FilterKey = "all" | "installed" | "favorites" | "wishlist";

export function LibraryPage() {
  const {
    state,
    installGame,
    uninstallGame,
    toggleFavorite,
    openLicenseModal,
    addToCart,
    toggleWishlist,
  } = useKinetic();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as FilterKey) || "all";
  const [filter, setFilter] = useState<FilterKey>(
    ["all", "installed", "favorites", "wishlist"].includes(initialTab) ? initialTab : "all"
  );
  const [selectedGameId, setSelectedGameId] = useState<string>("ashen-crown");
  const [showPatchNotes, setShowPatchNotes] = useState(false);

  const ownedItems = useMemo(() => {
    if (!state) return [];
    return state.library
      .map((entry) => ({
        entry,
        game: state.games.find((g) => g.id === entry.gameId),
      }))
      .filter((x): x is { entry: typeof x.entry; game: NonNullable<typeof x.game> } =>
        Boolean(x.game)
      );
  }, [state]);

  const filteredItems = useMemo(() => {
    if (filter === "installed") return ownedItems.filter((i) => i.entry.installed);
    if (filter === "favorites") return ownedItems.filter((i) => i.entry.favorite);
    return ownedItems;
  }, [ownedItems, filter]);

  const wishlistGames = useMemo(() => {
    if (!state) return [];
    return state.games.filter((g) => state.wishlist.includes(g.id));
  }, [state]);

  if (!state) return null;

  if (!state.authenticated || !state.profile) {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-3">
        <Lock className="w-8 h-8 text-volt" strokeWidth={1.75} />
        <h1 className="font-headline font-bold text-xl text-on-surface">
          Sign In to Access Your Licensed Library
        </h1>
        <p className="text-xs text-on-surface-variant max-w-sm">
          Game ownership and cryptographic license keys are tied to your ARCA account. Sign in as
          Player (kaelen@arca.gg) or Admin (admin@arca.gg) to view, verify, and launch owned games.
        </p>
        <Link
          to="/login"
          className="mt-2 px-5 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  const activeSelection =
    ownedItems.find((i) => i.game.id === selectedGameId) ?? ownedItems[0] ?? null;

  const handleFilterChange = (next: FilterKey) => {
    setFilter(next);
    if (next === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ tab: next });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <DownloadStrip />

      {/* Filter Bar & Disk Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          options={[
            { value: "all", label: "All Games", count: ownedItems.length },
            {
              value: "installed",
              label: "Installed",
              count: ownedItems.filter((i) => i.entry.installed).length,
            },
            {
              value: "favorites",
              label: "Favorites",
              count: ownedItems.filter((i) => i.entry.favorite).length,
            },
            { value: "wishlist", label: "Wishlist", count: wishlistGames.length },
          ]}
          value={filter}
          onChange={handleFilterChange}
          layoutGroupId="library-filter-tabs"
        />

        <div className="inline-flex items-center gap-2 font-mono text-xs text-on-surface-variant tabular-nums">
          <HardDrive className="w-4 h-4 text-cyan" strokeWidth={1.75} />
          Storage: {state.profile.storageFreeGb.toFixed(1)} GB Free
        </div>
      </div>

      {filter === "wishlist" ? (
        <section className="flex flex-col gap-4">
          <h1 className="font-headline font-semibold text-xl text-on-surface">Your Wishlist</h1>
          {wishlistGames.length === 0 ? (
            <div className="p-8 rounded bg-surface-container border border-outline-variant text-center">
              <p className="text-sm font-semibold text-on-surface">Your wishlist is empty</p>
              <Link
                to="/categories"
                className="inline-block mt-3 px-4 py-2 rounded bg-volt text-on-volt text-xs font-bold"
              >
                Browse Categories
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {wishlistGames.map((game) => (
                <div
                  key={game.id}
                  className="p-3 rounded bg-surface-container border border-outline-variant flex flex-col justify-between gap-3"
                >
                  <Link to={`/game/${game.slug}`} className="flex flex-col gap-2.5">
                    <img
                      src={game.coverImage}
                      alt={game.title}
                      className="h-32 w-full rounded-sm object-cover border border-outline-variant"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-on-surface">{game.title}</span>
                      <span className="font-mono text-xs text-volt tabular-nums">
                        {formatPrice(game.saleCents)}
                      </span>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void addToCart(game.id, "Standard")}
                      className="flex-1 py-1.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleWishlist(game.id)}
                      className="px-2.5 py-1.5 rounded bg-surface-high border border-outline-variant text-xs text-on-surface-variant hover:text-on-surface"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : ownedItems.length === 0 ? (
        <div className="p-10 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-3">
          <p className="text-base font-semibold text-on-surface">No owned games yet</p>
          <p className="text-xs text-on-surface-variant max-w-md">
            Claim the Weekly Free Spotlight or purchase a title using your ARCA Wallet credit to
            mint your first verified game license.
          </p>
          <Link
            to="/categories"
            className="px-5 py-2 rounded bg-volt text-on-volt text-xs font-bold"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <>
          {/* Selected Game Hero */}
          {activeSelection && (
            <section className="rounded overflow-hidden border border-outline-variant bg-surface-container">
              <div className="relative h-56 flex flex-col justify-end p-6">
                <img
                  src={activeSelection.game.heroImage}
                  alt={activeSelection.game.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-surface-lowest/20" />
                <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-volt tabular-nums">
                        {activeSelection.entry.installed ? "INSTALLED" : "READY TO INSTALL"} •{" "}
                        {activeSelection.game.sizeGb.toFixed(1)} GB
                      </span>
                      {activeSelection.entry.licenseRevoked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-error/20 border border-error text-error font-mono text-[10px] font-bold">
                          <ShieldAlert className="w-3 h-3" /> LICENSE REVOKED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-volt/15 border border-volt/50 text-volt font-mono text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" /> VERIFIED LICENSE
                        </span>
                      )}
                    </div>
                    <h1 className="font-headline font-bold text-3xl sm:text-4xl tracking-tight text-on-surface">
                      {activeSelection.game.title.toUpperCase()}
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {activeSelection.entry.installed ? (
                      <button
                        type="button"
                        onClick={() => openLicenseModal(activeSelection.game.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
                      >
                        <Play className="w-4 h-4 fill-current" /> Authenticate &amp; Play
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void installGame(activeSelection.game.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
                      >
                        <Download className="w-4 h-4" /> Install ({activeSelection.game.sizeGb} GB)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openLicenseModal(activeSelection.game.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded bg-surface-high border border-outline-variant hover:border-cyan text-xs font-semibold text-cyan"
                    >
                      <KeyRound className="w-4 h-4" /> License Key
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleFavorite(activeSelection.game.id)}
                      aria-label="Toggle favorite"
                      className={cn(
                        "p-2.5 rounded border transition-colors",
                        activeSelection.entry.favorite
                          ? "bg-surface-high border-volt text-volt"
                          : "bg-surface-high border-outline-variant text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      <Star
                        className={cn("w-4 h-4", activeSelection.entry.favorite && "fill-current")}
                        strokeWidth={1.75}
                      />
                    </button>

                    {activeSelection.entry.installed && (
                      <button
                        type="button"
                        onClick={() => void uninstallGame(activeSelection.game.id)}
                        title="Uninstall to free disk space"
                        aria-label="Uninstall game"
                        className="p-2.5 rounded bg-surface-high border border-outline-variant text-on-surface-variant hover:text-error hover:border-error/60 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* License Key Bar */}
              <div className="px-6 py-2.5 bg-surface-lowest border-t border-outline-variant flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-mono">
                  <KeyRound className="w-3.5 h-3.5 text-volt" />
                  <span className="text-on-surface-variant">Owned License Key:</span>
                  <code className="text-on-surface font-semibold">
                    {activeSelection.entry.licenseKey}
                  </code>
                  <span className="text-on-surface-variant">
                    ({activeSelection.entry.ownedEdition})
                  </span>
                </div>
                <CopyKeyButton value={activeSelection.entry.licenseKey} />
              </div>

              {/* Telemetry Stats Bar */}
              <div className="px-6 py-4 bg-surface-low border-t border-outline-variant flex flex-wrap items-center justify-between gap-6">
                <div className="flex flex-wrap items-center gap-8">
                  <div>
                    <div className="text-xs text-on-surface-variant">Playtime</div>
                    <div className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                      {activeSelection.entry.playtimeHours.toFixed(1)} hrs
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-on-surface-variant">Last Played</div>
                    <div className="font-mono text-sm font-semibold text-on-surface">
                      {activeSelection.entry.lastPlayed}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-on-surface-variant">Cloud Sync</div>
                    <div className="font-mono text-sm font-semibold text-cyan">
                      {activeSelection.entry.cloudSync}
                    </div>
                  </div>
                  <div className="min-w-[180px]">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-on-surface-variant">Achievements</span>
                      <span className="font-mono text-volt tabular-nums">
                        {activeSelection.entry.achievementsUnlocked} /{" "}
                        {activeSelection.entry.achievementsTotal} (
                        {Math.round(
                          (activeSelection.entry.achievementsUnlocked /
                            Math.max(1, activeSelection.entry.achievementsTotal)) *
                            100
                        )}
                        %)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-sm bg-surface-highest overflow-hidden">
                      <div
                        className="h-full bg-volt"
                        style={{
                          width: `${Math.round(
                            (activeSelection.entry.achievementsUnlocked /
                              Math.max(1, activeSelection.entry.achievementsTotal)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPatchNotes((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-cyan text-xs font-semibold text-cyan transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Patch {activeSelection.game.patchVersion} Notes
                </button>
              </div>

              {showPatchNotes && (
                <div className="px-6 py-3 bg-surface-lowest border-t border-outline-variant text-xs text-on-surface-variant leading-relaxed">
                  <strong className="text-on-surface font-mono mr-2">
                    v{activeSelection.game.patchVersion}:
                  </strong>
                  {activeSelection.game.patchNotes}
                </div>
              )}
            </section>
          )}

          {/* Owned Games Grid */}
          <section className="flex flex-col gap-3">
            <h2 className="font-headline font-semibold text-lg text-on-surface">Your Games</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredItems.map(({ entry, game }) => {
                const isSelected = activeSelection?.game.id === game.id;
                return (
                  <div
                    key={game.id}
                    onClick={() => {
                      setSelectedGameId(game.id);
                      setShowPatchNotes(false);
                    }}
                    className={cn(
                      "cursor-pointer flex items-center justify-between gap-3 p-2.5 rounded bg-surface-container border transition-colors duration-120",
                      entry.licenseRevoked
                        ? "border-error/60"
                        : isSelected
                          ? "border-volt"
                          : "border-outline-variant hover:border-outline"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={game.coverImage}
                        alt={game.title}
                        className="w-12 h-12 rounded-sm object-cover shrink-0 border border-outline-variant"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold text-on-surface truncate">
                          {game.title}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-xs tabular-nums",
                            entry.licenseRevoked
                              ? "text-error"
                              : entry.installed
                                ? "text-volt"
                                : "text-on-surface-variant"
                          )}
                        >
                          {entry.licenseRevoked
                            ? "License Revoked"
                            : entry.installed
                              ? `Installed • ${entry.playtimeHours.toFixed(1)}h`
                              : `Not Installed • ${game.sizeGb.toFixed(1)} GB`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (entry.installed) {
                          openLicenseModal(game.id);
                        } else {
                          void installGame(game.id);
                        }
                      }}
                      aria-label={entry.installed ? `Verify & Play ${game.title}` : `Install ${game.title}`}
                      className={cn(
                        "w-8 h-8 rounded flex items-center justify-center shrink-0 transition-colors duration-120",
                        entry.installed
                          ? isSelected
                            ? "bg-volt text-on-volt"
                            : "bg-surface-high border border-outline-variant text-on-surface hover:border-volt"
                          : "bg-surface-high border border-outline-variant text-cyan hover:border-cyan"
                      )}
                    >
                      {entry.installed ? (
                        <Play className="w-4 h-4 fill-current" />
                      ) : (
                        <Download className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
