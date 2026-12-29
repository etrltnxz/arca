import { Bookmark, Check, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DownloadStrip } from "../components/DownloadStrip";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";

const GENRES = ["All", "Extraction", "Action RPG", "Automation", "Racing Sim"];

export function StoreHomePage() {
  const {
    state,
    searchQuery,
    setSearchQuery,
    addToCart,
    toggleWishlist,
    claimFreeGame,
    launchGame,
  } = useKinetic();
  const navigate = useNavigate();
  const [selectedGenre, setSelectedGenre] = useState("All");

  const quickLaunchGames = useMemo(() => {
    if (!state) return [];
    return state.library
      .filter((entry) => entry.installed)
      .slice(0, 4)
      .map((entry) => ({
        entry,
        game: state.games.find((g) => g.id === entry.gameId),
      }))
      .filter((x): x is { entry: typeof x.entry; game: NonNullable<typeof x.game> } => Boolean(x.game));
  }, [state]);

  const featuredGame = useMemo(
    () => state?.games.find((g) => g.slug === "solaris-drift") ?? state?.games[0] ?? null,
    [state]
  );

  const discoveryGames = useMemo(() => {
    if (!state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.games.filter((g) => {
      if (!q && selectedGenre === "All" && g.slug === "solaris-drift") {
        // Keep Solaris Drift in hero when unfiltered so curated shelf highlights Ironbound, Kiln & Circuit, Hollowstar + more
        return false;
      }
      const matchesGenre = selectedGenre === "All" || g.genre === selectedGenre;
      const matchesQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      return matchesGenre && matchesQ;
    });
  }, [state, searchQuery, selectedGenre]);

  if (!state || !featuredGame) return null;

  const isFeaturedWishlisted = state.wishlist.includes(featuredGame.id);
  const isFeaturedOwned = state.library.some((l) => l.gameId === featuredGame.id);

  return (
    <div className="flex flex-col gap-6">
      {/* Quick-Launch Recently Played + Live Download Bar */}
      <section aria-label="Quick launch and downloads" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="font-headline font-semibold text-xl tracking-tight text-on-surface">
            Jump Back In
          </h1>
          <Link
            to="/library"
            className="text-xs font-semibold text-cyan hover:text-volt transition-colors duration-120"
          >
            Open Full Library
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLaunchGames.map(({ entry, game }) => (
            <div
              key={game.id}
              className="flex items-center justify-between gap-2.5 p-2 rounded bg-surface-container border border-outline-variant hover:border-outline transition-colors duration-120"
            >
              <Link to={`/game/${game.slug}`} className="flex items-center gap-2.5 min-w-0 flex-1">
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
                    {entry.playtimeHours.toFixed(1)}h
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => void launchGame(game.id)}
                aria-label={`Launch ${game.title}`}
                className="w-8 h-8 rounded bg-volt hover:bg-volt-hover text-on-volt flex items-center justify-center shrink-0 transition-colors duration-120"
              >
                <Play className="w-4 h-4 fill-current" />
              </button>
            </div>
          ))}
        </div>

        <DownloadStrip />
      </section>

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
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase px-2 py-0.5 rounded-sm bg-surface-high text-cyan border border-outline-variant">
                  Storefront Spotlight
                </span>
                {featuredGame.discountPct > 0 && (
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-volt text-on-volt tabular-nums">
                    -{featuredGame.discountPct}%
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

              {isFeaturedOwned ? (
                <button
                  type="button"
                  onClick={() => navigate("/library")}
                  className="px-4 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
                >
                  In Library
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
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
                onClick={() => void toggleWishlist(featuredGame.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded border text-sm font-semibold transition-colors duration-120",
                  isFeaturedWishlisted
                    ? "bg-surface-high border-volt text-volt"
                    : "bg-surface-high border-outline-variant text-on-surface hover:border-outline"
                )}
              >
                <Bookmark className={cn("w-4 h-4", isFeaturedWishlisted && "fill-current")} strokeWidth={1.75} />
                {isFeaturedWishlisted ? "Wishlisted" : "Add to Wishlist"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Curated Discovery Shelf */}
      <section aria-label="Curated storefront discovery" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-on-surface-variant mr-1">Genres:</span>
            {GENRES.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={cn(
                    "px-3 py-1.5 rounded-sm text-xs font-semibold border transition-colors duration-120",
                    active
                      ? "bg-volt text-on-volt border-volt"
                      : "bg-surface-high text-on-surface border-outline-variant hover:border-volt"
                  )}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="font-mono text-xs text-cyan hover:text-volt"
            >
              Clear filter "{searchQuery}"
            </button>
          )}
        </div>

        {discoveryGames.length === 0 ? (
          <div className="p-8 rounded bg-surface-container border border-outline-variant text-center">
            <p className="text-sm font-semibold text-on-surface">No games match your current filter</p>
            <p className="text-xs text-on-surface-variant mt-1">
              Try switching genre filters or clearing your search query.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {discoveryGames.map((game) => {
              const owned = state.library.some((l) => l.gameId === game.id);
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
                    <img
                      src={game.coverImage}
                      alt={game.title}
                      className="h-32 w-full rounded-sm object-cover border border-outline-variant"
                    />
                    <div className="flex flex-col gap-1">
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold uppercase",
                          game.isWeeklyFree ? "text-volt" : "text-cyan"
                        )}
                      >
                        {game.badge ?? game.genre}
                      </span>
                      <h2 className="text-base font-bold text-on-surface group-hover:text-volt transition-colors duration-120">
                        {game.title}
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        {game.isWeeklyFree
                          ? `Claim free before ${game.offerEnds}`
                          : `${game.genre} • ${game.ratingPct}% Positive`}
                      </p>
                    </div>
                  </Link>

                  {game.isWeeklyFree ? (
                    owned ? (
                      <button
                        type="button"
                        onClick={() => navigate("/library")}
                        className="w-full py-2 rounded bg-surface-high border border-outline-variant text-xs font-semibold text-volt inline-flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" /> Claimed in Library
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void claimFreeGame(game.id)}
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

                      {owned ? (
                        <button
                          type="button"
                          onClick={() => navigate("/library")}
                          className="px-2.5 py-1 rounded bg-surface-high border border-outline-variant text-xs font-semibold text-cyan"
                        >
                          Owned
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void addToCart(game.id, "Standard")}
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
