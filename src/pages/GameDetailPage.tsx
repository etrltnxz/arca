import {
  Bookmark,
  ChevronRight,
  KeyRound,
  Play,
  ShieldCheck,
  ShoppingCart,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import { cn, formatPrice } from "../lib/format";

export function GameDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    state,
    addToCart,
    toggleWishlist,
    claimFreeGame,
    openLicenseModal,
    submitReview,
  } = useKinetic();

  const game =
    state?.games.find((g) => g.slug === slug || g.id === slug) ?? state?.games[0] ?? null;

  const [activeShotIdx, setActiveShotIdx] = useState(0);
  const [edition, setEdition] = useState<"Standard" | "Deluxe">("Standard");
  const [reviewText, setReviewText] = useState("");
  const [recommended, setRecommended] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!state || !game) return null;

  const shots = game.screenshots.length > 0 ? game.screenshots : [game.heroImage];
  const currentShot = shots[Math.min(activeShotIdx, shots.length - 1)];
  const activePrice = edition === "Deluxe" ? game.deluxeCents : game.saleCents;
  const activeRetail = edition === "Deluxe" ? game.retailCents + 1500 : game.retailCents;

  const owned = state.library.find((l) => l.gameId === game.id);
  const hasActiveLicense = Boolean(owned && !owned.licenseRevoked);
  const wishlisted = state.wishlist.includes(game.id);
  const reviews = state.reviews.filter((r) => r.gameId === game.id);
  const friendsWhoOwn = state.friends.filter((f) => f.ownsSolaris);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!state.authenticated) {
      navigate("/login");
      return;
    }
    if (!reviewText.trim()) return;
    setSubmitting(true);
    const ok = await submitReview(game.id, recommended, reviewText);
    setSubmitting(false);
    if (ok) setReviewText("");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Release */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant">
          <Link to="/" className="hover:text-on-surface">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link
            to={`/categories?category=${encodeURIComponent(game.category)}`}
            className="hover:text-volt text-cyan"
          >
            {game.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-on-surface font-semibold">{game.title}</span>
        </nav>
        <span className="font-mono text-cyan">Released {game.releaseDate}</span>
      </div>

      {/* Media Gallery + Purchase Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative rounded overflow-hidden border border-outline-variant bg-surface-lowest aspect-[16/9]">
            <img
              src={currentShot}
              alt={`${game.title} screenshot ${activeShotIdx + 1}`}
              className="w-full h-full object-cover"
            />
            {activeShotIdx === 0 && (
              <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-surface-lowest/90 border border-outline-variant text-xs font-mono text-on-surface">
                <Play className="w-3.5 h-3.5 text-volt fill-current" />
                Official Launch Showcase (02:14)
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {shots.map((src, idx) => (
              <button
                key={src}
                type="button"
                onClick={() => setActiveShotIdx(idx)}
                className={cn(
                  "rounded-sm overflow-hidden border aspect-[16/9] transition-colors duration-120",
                  idx === activeShotIdx
                    ? "border-volt ring-1 ring-volt"
                    : "border-outline-variant hover:border-outline opacity-80 hover:opacity-100"
                )}
              >
                <img src={src} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Purchase & Ownership Auth Card */}
        <div className="lg:col-span-4 rounded bg-surface-container border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="font-headline font-bold text-2xl tracking-tight text-on-surface">
                {game.title.toUpperCase()}
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {game.developer} • {game.category}
              </p>
            </div>
            {hasActiveLicense && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-volt/15 border border-volt/50 font-mono text-[10px] text-volt shrink-0">
                <ShieldCheck className="w-3 h-3" /> Licensed
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">Select edition</span>
            <div className="grid grid-cols-2 gap-2.5">
              {(["Standard", "Deluxe"] as const).map((ed) => {
                const price = ed === "Deluxe" ? game.deluxeCents : game.saleCents;
                const active = edition === ed;
                return (
                  <button
                    key={ed}
                    type="button"
                    onClick={() => setEdition(ed)}
                    className={cn(
                      "p-3 rounded border text-left transition-colors duration-120",
                      active
                        ? "bg-surface-low border-volt"
                        : "bg-surface-low border-outline-variant hover:border-outline"
                    )}
                  >
                    <div className="text-sm font-semibold text-on-surface">{ed}</div>
                    <div
                      className={cn(
                        "font-mono text-xs mt-0.5 tabular-nums",
                        active ? "text-volt" : "text-on-surface-variant"
                      )}
                    >
                      {formatPrice(price)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {game.discountPct > 0 && (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-volt text-on-volt tabular-nums">
                  -{game.discountPct}%
                </span>
              )}
              {game.offerEnds && (
                <span className="text-xs text-on-surface-variant">Offer ends {game.offerEnds}</span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              {game.discountPct > 0 && (
                <span className="font-mono text-xs text-on-surface-variant line-through tabular-nums">
                  {formatPrice(activeRetail)}
                </span>
              )}
              <span className="font-mono text-xl font-semibold text-on-surface tabular-nums">
                {formatPrice(activePrice)}
              </span>
            </div>
          </div>

          {hasActiveLicense ? (
            <button
              type="button"
              onClick={() => openLicenseModal(game.id)}
              className="w-full py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-120"
            >
              <KeyRound className="w-4 h-4" />
              Authenticate License &amp; Play
            </button>
          ) : game.isWeeklyFree && edition === "Standard" ? (
            <button
              type="button"
              onClick={() => {
                if (!state.authenticated) {
                  navigate("/login");
                  return;
                }
                void claimFreeGame(game.id);
              }}
              className="w-full py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
            >
              Claim Free Forever
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                if (!state.authenticated) {
                  navigate("/login");
                  return;
                }
                const ok = await addToCart(game.id, edition);
                if (ok) navigate("/cart");
              }}
              className="w-full py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold transition-colors duration-120"
            >
              Buy Now
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!state.authenticated) {
                  navigate("/login");
                  return;
                }
                void addToCart(game.id, edition);
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface transition-colors duration-120"
            >
              <ShoppingCart className="w-3.5 h-3.5" strokeWidth={1.75} /> Add to Cart
            </button>
            <button
              type="button"
              onClick={() => {
                if (!state.authenticated) {
                  navigate("/login");
                  return;
                }
                void toggleWishlist(game.id);
              }}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 py-2 rounded border text-xs font-semibold transition-colors duration-120",
                wishlisted
                  ? "bg-surface-high border-volt text-volt"
                  : "bg-surface-high border-outline-variant hover:border-outline text-on-surface"
              )}
            >
              <Bookmark
                className={cn("w-3.5 h-3.5", wishlisted && "fill-current")}
                strokeWidth={1.75}
              />
              {wishlisted ? "Wishlisted" : "Wishlist"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => openLicenseModal(game.id)}
            className="w-full py-2 rounded bg-surface-low border border-outline-variant hover:border-cyan text-xs font-mono text-cyan inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" /> Check Game Ownership / License Key
          </button>

          <div className="p-2.5 rounded bg-surface-low border border-outline-variant flex items-center gap-2 text-xs text-on-surface-variant">
            <Users className="w-4 h-4 text-cyan shrink-0" strokeWidth={1.75} />
            <span>
              <strong className="text-on-surface">
                {friendsWhoOwn
                  .slice(0, 2)
                  .map((f) => f.handle)
                  .join(", ")}
              </strong>{" "}
              and {Math.max(1, friendsWhoOwn.length - 2)} other friend own this
            </span>
          </div>
        </div>
      </div>

      {/* Synopsis + PC Requirements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 flex flex-col gap-3">
          <h2 className="font-headline font-semibold text-lg text-on-surface">About This Game</h2>
          <p className="text-sm leading-relaxed text-on-surface-variant">{game.description}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {game.tags.map((tag) => (
              <Link
                key={tag}
                to={`/categories?q=${encodeURIComponent(tag)}`}
                className="px-2.5 py-1 rounded-sm bg-surface-high border border-outline-variant hover:border-volt text-xs font-medium text-on-surface transition-colors"
              >
                {tag}
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 flex flex-col gap-3">
          <h2 className="font-headline font-semibold text-lg text-on-surface">
            PC System Requirements
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "Minimum", accent: "text-cyan", specs: game.minSpecs },
              { label: "Recommended", accent: "text-volt", specs: game.recSpecs },
            ].map((tier) => (
              <div
                key={tier.label}
                className="p-3.5 rounded bg-surface-container border border-outline-variant flex flex-col gap-1.5"
              >
                <span className={`font-mono text-xs font-semibold uppercase ${tier.accent}`}>
                  {tier.label}
                </span>
                <dl className="text-xs text-on-surface-variant space-y-1">
                  <div>
                    <dt className="inline text-on-surface font-medium">CPU: </dt>
                    <dd className="inline">{tier.specs.cpu}</dd>
                  </div>
                  <div>
                    <dt className="inline text-on-surface font-medium">RAM: </dt>
                    <dd className="inline">{tier.specs.ram}</dd>
                  </div>
                  <div>
                    <dt className="inline text-on-surface font-medium">GPU: </dt>
                    <dd className="inline">{tier.specs.gpu}</dd>
                  </div>
                  <div>
                    <dt className="inline text-on-surface font-medium">Storage: </dt>
                    <dd className="inline">{tier.specs.storage}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Player Reviews */}
      <section className="flex flex-col gap-4 border-t border-outline-variant pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="font-headline font-semibold text-lg text-on-surface">Player Reviews</h2>
            <span className="font-mono text-xs text-cyan tabular-nums">
              {game.ratingPct}% Very Positive ({game.reviewCount.toLocaleString()} reviews)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="p-4 rounded bg-surface-container border border-outline-variant flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {rev.recommended ? (
                    <ThumbsUp className="w-4 h-4 text-volt" strokeWidth={1.75} />
                  ) : (
                    <ThumbsDown className="w-4 h-4 text-error" strokeWidth={1.75} />
                  )}
                  <span className="text-sm font-semibold text-on-surface">{rev.author}</span>
                </div>
                <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                  {rev.hoursPlayed.toFixed(1)} hrs played
                </span>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed">{rev.body}</p>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="p-4 rounded bg-surface-low border border-outline-variant flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface">
              {state.authenticated && state.profile
                ? `Write a review as ${state.profile.handle}`
                : "Sign in to publish a verified review"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRecommended(true)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border text-xs font-semibold",
                  recommended
                    ? "bg-volt text-on-volt border-volt"
                    : "bg-surface-high text-on-surface-variant border-outline-variant"
                )}
              >
                <ThumbsUp className="w-3.5 h-3.5" /> Recommended
              </button>
              <button
                type="button"
                onClick={() => setRecommended(false)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border text-xs font-semibold",
                  !recommended
                    ? "bg-surface-high text-error border-error"
                    : "bg-surface-high text-on-surface-variant border-outline-variant"
                )}
              >
                <ThumbsDown className="w-3.5 h-3.5" /> Not Recommended
              </button>
            </div>
          </div>

          <textarea
            rows={2}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder={`Share your performance telemetry or gameplay thoughts on ${game.title}...`}
            className="w-full rounded bg-surface-container border border-outline-variant focus:border-volt px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || (state.authenticated && !reviewText.trim())}
              className="px-4 py-1.5 rounded bg-volt hover:bg-volt-hover disabled:opacity-40 text-on-volt text-xs font-bold transition-colors"
            >
              {!state.authenticated
                ? "Sign In to Review"
                : submitting
                  ? "Publishing..."
                  : "Publish Review"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
