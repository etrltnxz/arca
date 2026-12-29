import {
  ArrowRight,
  Bookmark,
  Check,
  Grid2x2,
  KeyRound,
  LogIn,
  Play,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DownloadStrip } from "../components/DownloadStrip";
import { SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";

export function StoreHomePage() {
  const {
    state,
    searchQuery,
    setSearchQuery,
    addToCart,
    toggleWishlist,
    claimFreeGame,
    openLicenseModal,
  } = useKinetic();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categoriesWithCounts = useMemo(() => {
    if (!state) return [];
    const counts = new Map<string, number>();
    for (const g of state.games) {
      counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  }, [state]);

  const quickLaunchGames = useMemo(() => {
    if (!state || !state.authenticated) return [];
    return state.library
      .filter((entry) => entry.installed && !entry.licenseRevoked)
      .slice(0, 4)
      .map((entry) => ({
        entry,
        game: state.games.find((g) => g.id === entry.gameId),
      }))
      .filter((x): x is { entry: typeof x.entry; game: NonNullable<typeof x.game> } =>
        Boolean(x.game)
      );
  }, [state]);

  const featuredGame = useMemo(
    () => state?.games.find((g) => g.slug === "solaris-drift") ?? state?.games[0] ?? null,
    [state]
  );

  const discoveryGames = useMemo(() => {
    if (!state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.games.filter((g) => {
      if (!q && selectedCategory === "All" && g.slug === "solaris-drift") {
        return false;
      }
      const matchesCat = selectedCategory === "All" || g.category === selectedCategory;
      const matchesQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQ;
    });
  }, [state, searchQuery, selectedCategory]);

  if (!state || !featuredGame) return null;

  const isFeaturedWishlisted = state.wishlist.includes(featuredGame.id);
  const featuredLicense = state.library.find(
    (l) => l.gameId === featuredGame.id && !l.licenseRevoked
  );

  const tabOptions = [
    { value: "All", label: "All", count: state.games.length },
    ...categoriesWithCounts.map((c) => ({ value: c.name, label: c.name, count: c.count })),
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Guest Sign-In Strip OR Jump Back In for Authenticated Players */}
      {!state.authenticated ? (
        <section className="p-4 rounded bg-surface-container border border-outline-variant flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline font-bold text-lg text-on-surface">
              Beranda ARCA — Sign In to Authenticate Your Owned Games
            </h1>
            <p className="text-xs text-on-surface-variant">
              Browse all categories freely as Guest, or sign in as Player or Admin to verify game
              licenses, launch installed titles, checkout, and manage the catalog.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In (User / Admin)
            </Link>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface transition-colors"
            >
              <Grid2x2 className="w-3.5 h-3.5 text-cyan" /> Browse Kategori
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Quick launch and downloads" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h1 className="font-headline font-semibold text-xl tracking-tight text-on-surface">
                Jump Back In
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-[11px] text-volt">
                <ShieldCheck className="w-3 h-3" /> {state.library.filter((l) => !l.licenseRevoked).length} Licensed
              </span>
            </div>
            <Link
              to="/library"
              className="text-xs font-semibold text-cyan hover:text-volt transition-colors duration-120"
            >
              Open Full Library
            </Link>
          </div>

          {quickLaunchGames.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickLaunchGames.map(({ entry, game }) => (
                <div
                  key={game.id}
                  className="flex items-center justify-between gap-2.5 p-2 rounded bg-surface-container border border-outline-variant hover:border-outline transition-colors duration-120"
                >
                  <Link
                    to={`/game/${game.slug}`}
                    className="flex items-center gap-2.5 min-w-0 flex-1"
                  >
                    <img
                      src={game.coverImage}
                      alt={game.title}
                      className="w-11 h-12 rounded-sm object-cover shrink-0 border border-outline-variant"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {game.title.split(":")[0]}
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {entry.playtimeHours.toFixed(1)}h • Licensed
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openLicenseModal(game.id)}
                    title="Verify License & Launch"
                    aria-label={`Verify license and launch ${game.title}`}
                    className="w-8 h-8 rounded bg-volt hover:bg-volt-hover text-on-volt flex items-center justify-center shrink-0 transition-colors duration-120"
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <DownloadStrip />
        </section>
      )}

      {/* Featured Game Hero Spotlight */}
      {!searchQuery.trim() && (
        <section
          aria-label="Featured game spotlight"
          className="relative rounded overflow-hidden border border-outline-variant bg-surface-container min-h-[296px] flex flex-col justify-end"
        >
          <img
            src={featuredGame.heroImage}
            alt={`${featuredGame.title} key art`}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/80 to-surface-lowest/30" />

          <div className="relative z-10 p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-lg">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase px-2 py-0.5 rounded-sm bg-surface-high text-cyan border border-outline-variant">
                  {featuredGame.category}
                </span>
                {featuredGame.discountPct > 0 && (
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-volt text-on-volt tabular-nums">
                    -{featuredGame.discountPct}%
                  </span>
                )}
                {featuredLicense && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-sm bg-volt/15 text-volt border border-volt/50">
                    <ShieldCheck className="w-3 h-3" /> License Verified
                  </span>
                )}
              </div>
              <Link
                to={`/game/${featuredGame.slug}`}
                className="font-headline font-bold text-3xl sm:text-4xl tracking-tight text-on-surface hover:text-volt transition-colors duration-120"
              >
                {featuredGame.title.toUpperCase()}
              </Link>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {featuredGame.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex flex-col items-end mr-1">
                {featuredGame.discountPct > 0 && (
                  <span className="font-mono text-xs text-on-surface-variant line-through tabular-nums">
                    {formatPrice(featuredGame.retailCents)}
                  </span>
                )}
                <span className="font-mono text-xl font-semibold text-on-surface tabular-nums">
                  {formatPrice(featuredGame.saleCents)}
                </span>
              </div>

              {featuredLicense ? (
                <button
                  type="button"
                  onClick={() => openLicenseModal(featuredGame.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
                >
                  <KeyRound className="w-4 h-4" /> Authenticate &amp; Play
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    if (!state.authenticated) {
                      navigate("/login");
                      return;
                    }
                    const ok = await addToCart(featuredGame.id, "Standard");
                    if (ok) navigate("/cart");
                  }}
                  className="px-4 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
                >
                  Buy Now
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!state.authenticated) {
                    navigate("/login");
                    return;
                  }
                  void toggleWishlist(featuredGame.id);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded border text-sm font-semibold transition-colors duration-120",
                  isFeaturedWishlisted
                    ? "bg-surface-high border-volt text-volt"
                    : "bg-surface-high border-outline-variant text-on-surface hover:border-outline"
                )}
              >
                <Bookmark
                  className={cn("w-4 h-4", isFeaturedWishlisted && "fill-current")}
                  strokeWidth={1.75}
                />
                {isFeaturedWishlisted ? "Wishlisted" : "Wishlist"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Quick Category Cards Strip */}
      <section aria-label="Browse by category" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline font-semibold text-lg text-on-surface">
            Jelajahi Kategori
          </h2>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:text-volt"
          >
            Semua Filter &amp; Kategori <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {categoriesWithCounts.map((cat) => (
            <Link
              key={cat.name}
              to={`/categories?category=${encodeURIComponent(cat.name)}`}
              className="p-3 rounded bg-surface-container border border-outline-variant hover:border-volt transition-colors duration-120 flex flex-col justify-between gap-1.5"
            >
              <span className="text-xs font-bold text-on-surface truncate">{cat.name}</span>
              <span className="font-mono text-[11px] text-cyan tabular-nums">
                {cat.count} {cat.count === 1 ? "title" : "titles"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Curated Discovery Shelf with Watermelon Sliding Tabs */}
      <section aria-label="Curated storefront discovery" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SlidingTabs
            options={tabOptions}
            value={selectedCategory}
            onChange={setSelectedCategory}
            layoutGroupId="home-category-tabs"
          />

          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="font-mono text-xs text-cyan hover:text-volt"
            >
              Clear search "{searchQuery}"
            </button>
          )}
        </div>

        {discoveryGames.length === 0 ? (
          <div className="p-8 rounded bg-surface-container border border-outline-variant text-center">
            <p className="text-sm font-semibold text-on-surface">
              No games match your current filter
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Try switching category tabs or open the full Kategori page for advanced filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {discoveryGames.map((game) => {
              const license = state.library.find(
                (l) => l.gameId === game.id && !l.licenseRevoked
              );
              return (
                <article
                  key={game.id}
                  className={cn(
                    "h-full flex flex-col justify-between rounded bg-surface-container border p-3 gap-3 transition-colors duration-120",
                    game.isWeeklyFree
                      ? "border-volt"
                      : "border-outline-variant hover:border-outline"
                  )}
                >
                  <Link to={`/game/${game.slug}`} className="flex flex-col gap-3 group">
                    <div className="relative">
                      <img
                        src={game.coverImage}
                        alt={game.title}
                        className="h-32 w-full rounded-sm object-cover border border-outline-variant"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-sm bg-surface-lowest/90 border border-outline-variant font-mono text-[10px] text-cyan">
                        {game.category}
                      </span>
                      {license && (
                        <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-lowest/90 border border-volt/60 font-mono text-[10px] text-volt">
                          <ShieldCheck className="w-3 h-3" /> Owned
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold uppercase",
                          game.isWeeklyFree ? "text-volt" : "text-cyan"
                        )}
                      >
                        {game.badge ?? game.category}
                      </span>
                      <h3 className="text-base font-bold text-on-surface group-hover:text-volt transition-colors duration-120">
                        {game.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant">
                        {game.isWeeklyFree
                          ? `Claim free before ${game.offerEnds}`
                          : `${game.developer} • ${game.ratingPct}% Positive`}
                      </p>
                    </div>
                  </Link>

                  {game.isWeeklyFree ? (
                    license ? (
                      <button
                        type="button"
                        onClick={() => openLicenseModal(game.id)}
                        className="w-full py-2 rounded bg-surface-high border border-volt/50 text-xs font-semibold text-volt inline-flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" /> Verified in Library
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!state.authenticated) {
                            navigate("/login");
                            return;
                          }
                          void claimFreeGame(game.id);
                        }}
                        className="w-full py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold transition-colors duration-120"
                      >
                        Claim Free
                      </button>
                    )
                  ) : (
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        {game.discountPct > 0 && (
                          <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded-sm bg-volt text-on-volt tabular-nums">
                            -{game.discountPct}%
                          </span>
                        )}
                        <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                          {formatPrice(game.saleCents)}
                        </span>
                      </div>

                      {license ? (
                        <button
                          type="button"
                          onClick={() => openLicenseModal(game.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-high border border-volt/50 text-xs font-semibold text-volt hover:bg-volt hover:text-on-volt transition-colors"
                        >
                          <KeyRound className="w-3 h-3" /> Auth &amp; Play
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!state.authenticated) {
                              navigate("/login");
                              return;
                            }
                            void addToCart(game.id, "Standard");
                          }}
                          className="px-2.5 py-1 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface transition-colors duration-120"
                        >
                          Add to Cart
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
