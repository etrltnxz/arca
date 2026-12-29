import {
  Filter,
  KeyRound,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KINETIC_EASE, SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";

type PriceFilter = "all" | "free" | "under20" | "sale";
type OwnershipFilter = "all" | "owned" | "unowned";
type SortKey = "featured" | "rating" | "price-asc" | "price-desc" | "discount";

const FEATURE_TAGS = ["Co-op", "Controller Ready", "DLSS 3.5", "Ultrawide", "Mod Support"];

export function CategoriesPage() {
  const { state, searchQuery, setSearchQuery, addToCart, claimFreeGame, openLicenseModal } =
    useKinetic();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [category, setCategory] = useState(searchParams.get("category") || "All");
  const [localQuery, setLocalQuery] = useState(searchParams.get("q") || searchQuery);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>("all");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortKey>("featured");

  useEffect(() => {
    const paramCat = searchParams.get("category");
    const paramQ = searchParams.get("q");
    if (paramCat) setCategory(paramCat);
    if (paramQ !== null) {
      setLocalQuery(paramQ);
      setSearchQuery(paramQ);
    }
  }, [searchParams, setSearchQuery]);

  const categories = useMemo(() => {
    if (!state) return [];
    const counts = new Map<string, number>();
    for (const g of state.games) {
      counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
    }
    return [
      { value: "All", label: "All Categories", count: state.games.length },
      ...[...counts.entries()].map(([name, count]) => ({
        value: name,
        label: name,
        count,
      })),
    ];
  }, [state]);

  const ownedSet = useMemo(
    () =>
      new Set((state?.library ?? []).filter((l) => !l.licenseRevoked).map((l) => l.gameId)),
    [state]
  );

  const filteredGames = useMemo(() => {
    if (!state) return [];
    const q = localQuery.trim().toLowerCase();

    const list = state.games.filter((g) => {
      const matchesCat = category === "All" || g.category === category;
      const matchesQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      const matchesPrice =
        priceFilter === "all" ||
        (priceFilter === "free" && g.saleCents === 0) ||
        (priceFilter === "under20" && g.saleCents > 0 && g.saleCents <= 2000) ||
        (priceFilter === "sale" && g.discountPct > 0);
      const matchesOwned =
        ownershipFilter === "all" ||
        (ownershipFilter === "owned" && ownedSet.has(g.id)) ||
        (ownershipFilter === "unowned" && !ownedSet.has(g.id));
      const matchesTag =
        !selectedTag ||
        g.tags.some((t) => t.toLowerCase().includes(selectedTag.toLowerCase()));

      return matchesCat && matchesQ && matchesPrice && matchesOwned && matchesTag;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "rating") return b.ratingPct - a.ratingPct;
      if (sortBy === "price-asc") return a.saleCents - b.saleCents;
      if (sortBy === "price-desc") return b.saleCents - a.saleCents;
      if (sortBy === "discount") return b.discountPct - a.discountPct;
      return 0;
    });
  }, [state, category, localQuery, priceFilter, ownershipFilter, selectedTag, sortBy, ownedSet]);

  if (!state) return null;

  const hasActiveFilters =
    category !== "All" ||
    localQuery.trim().length > 0 ||
    priceFilter !== "all" ||
    ownershipFilter !== "all" ||
    selectedTag !== "" ||
    sortBy !== "featured";

  const resetFilters = () => {
    setCategory("All");
    setLocalQuery("");
    setSearchQuery("");
    setPriceFilter("all");
    setOwnershipFilter("all");
    setSelectedTag("");
    setSortBy("featured");
    setSearchParams({});
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline font-bold text-2xl tracking-tight text-on-surface">
            Kategori &amp; Filter Game
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Filter ARCA catalog by category, price tier, hardware tags, and verified license
            ownership.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-cyan tabular-nums">
          <Filter className="w-3.5 h-3.5" />
          Showing {filteredGames.length} of {state.games.length} titles
        </div>
      </div>

      {/* Category Sliding Tabs */}
      <SlidingTabs
        options={categories}
        value={category}
        onChange={(next) => {
          setCategory(next);
          if (next === "All") {
            searchParams.delete("category");
            setSearchParams(searchParams);
          } else {
            setSearchParams({ ...Object.fromEntries(searchParams.entries()), category: next });
          }
        }}
        layoutGroupId="categories-page-tabs"
      />

      {/* Multi-Facet Search & Filter Toolbar */}
      <div className="p-4 rounded bg-surface-low border border-outline-variant flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 flex items-center gap-2 px-3 py-2 rounded bg-surface-container border border-outline-variant focus-within:border-volt">
            <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                setSearchQuery(e.target.value);
              }}
              placeholder="Search game title, studio, genre, or feature..."
              className="w-full bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>

          {/* Price Tier */}
          <select
            aria-label="Filter by price"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
            className="md:col-span-2 rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
          >
            <option value="all">Price: Any</option>
            <option value="free">Free to Claim</option>
            <option value="under20">Under $20</option>
            <option value="sale">On Sale</option>
          </select>

          {/* Ownership / License Status */}
          <select
            aria-label="Filter by license ownership"
            value={ownershipFilter}
            onChange={(e) => setOwnershipFilter(e.target.value as OwnershipFilter)}
            className="md:col-span-2 rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
          >
            <option value="all">Ownership: All</option>
            <option value="owned">Owned &amp; Licensed</option>
            <option value="unowned">Not Owned</option>
          </select>

          {/* Sort */}
          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-on-surface-variant shrink-0" />
            <select
              aria-label="Sort games"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Biggest Discount</option>
            </select>
          </div>
        </div>

        {/* Feature Tags & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-on-surface-variant mr-1">
              Feature tags:
            </span>
            {FEATURE_TAGS.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? "" : tag)}
                  className={cn(
                    "px-2.5 py-1 rounded-sm text-[11px] font-semibold border transition-colors",
                    active
                      ? "bg-cyan/15 border-cyan text-cyan"
                      : "bg-surface-high border-outline-variant text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-volt hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Filtered Catalog Grid */}
      {filteredGames.length === 0 ? (
        <div className="p-10 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-2">
          <p className="text-sm font-bold text-on-surface">No games match those filters</p>
          <p className="text-xs text-on-surface-variant">
            Widen your search or clear one of the active category/price filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-4 py-2 rounded bg-volt text-on-volt text-xs font-bold"
          >
            Show All Titles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGames.map((game) => {
            const owned = ownedSet.has(game.id);
            return (
              <motion.article
                layout
                key={game.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: KINETIC_EASE }}
                className={cn(
                  "flex flex-col justify-between rounded bg-surface-container border p-3.5 gap-3",
                  owned ? "border-volt/50" : "border-outline-variant hover:border-outline"
                )}
              >
                <Link to={`/game/${game.slug}`} className="flex flex-col gap-3 group">
                  <div className="relative">
                    <img
                      src={game.coverImage}
                      alt={game.title}
                      className="h-36 w-full rounded-sm object-cover border border-outline-variant"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-sm bg-surface-lowest/90 border border-outline-variant font-mono text-[10px] text-cyan">
                      {game.category}
                    </span>
                    {owned && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-lowest/90 border border-volt font-mono text-[10px] text-volt">
                        <ShieldCheck className="w-3 h-3" /> Licensed
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-on-surface group-hover:text-volt truncate">
                        {game.title}
                      </h2>
                      <span className="font-mono text-xs text-cyan tabular-nums shrink-0">
                        {game.ratingPct}%
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{game.tagline}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {game.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded-sm bg-surface-low border border-outline-variant text-[10px] text-on-surface-variant"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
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
                      onClick={() => openLicenseModal(game.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Auth &amp; Play
                    </button>
                  ) : game.isWeeklyFree ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!state.authenticated) {
                          navigate("/login");
                          return;
                        }
                        void claimFreeGame(game.id);
                      }}
                      className="px-3 py-1.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      Claim Free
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
                      className="px-3 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface"
                    >
                      Add to Cart
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
