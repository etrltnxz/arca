import { CheckCircle2, Gift, Lock, Plus, Tag } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import type { OrderRecord } from "../lib/types";
import { cn, formatPrice } from "../lib/format";

const PROMO_RATES: Record<string, number> = {
  ARCA10: 0.1,
  VOLT20: 0.2,
};

export function CartCheckoutPage() {
  const { state, addToCart, removeFromCart, checkout, pushToast } = useKinetic();
  const navigate = useNavigate();

  const [isGift, setIsGift] = useState(false);
  const [giftRecipient, setGiftRecipient] = useState("Mina_K");
  const [paymentMethod, setPaymentMethod] = useState("ARCA Wallet");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  const cartRows = useMemo(() => {
    if (!state) return [];
    return state.cart
      .map((item) => {
        const game = state.games.find((g) => g.id === item.gameId);
        if (!game) return null;
        const retail = item.edition === "Deluxe" ? game.retailCents + 1500 : game.retailCents;
        const price = item.edition === "Deluxe" ? game.deluxeCents : game.saleCents;
        return { item, game, retail, price };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [state]);

  const crossSellGames = useMemo(() => {
    if (!state) return [];
    const inCartIds = new Set(state.cart.map((c) => c.gameId));
    return state.games.filter((g) => !inCartIds.has(g.id) && !g.isWeeklyFree).slice(0, 3);
  }, [state]);

  if (!state) return null;

  if (!state.authenticated || !state.profile) {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-3">
        <Lock className="w-8 h-8 text-volt" strokeWidth={1.75} />
        <h1 className="font-headline font-bold text-xl text-on-surface">
          Sign In to Complete Checkout
        </h1>
        <p className="text-xs text-on-surface-variant max-w-sm">
          Sign in with your ARCA account to manage your cart, redeem promo codes (ARCA10 / VOLT20),
          and receive verified game license keys instantly.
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

  const retailSubtotal = cartRows.reduce((sum, r) => sum + r.retail, 0);
  const saleSubtotal = cartRows.reduce((sum, r) => sum + r.price, 0);
  const promoRate = appliedPromo ? PROMO_RATES[appliedPromo] ?? 0 : 0;
  const promoSavings = Math.round(saleSubtotal * promoRate);
  const totalCents = Math.max(0, saleSubtotal - promoSavings);
  const totalDiscount = retailSubtotal - totalCents;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (PROMO_RATES[code]) {
      setAppliedPromo(code);
      pushToast({
        title: `Promo ${code} applied`,
        detail: `Extra ${Math.round(PROMO_RATES[code] * 100)}% off your order`,
        tone: "volt",
      });
    } else {
      pushToast({
        title: "Invalid promo code",
        detail: "Try ARCA10 or VOLT20",
        tone: "error",
      });
    }
  };

  const handleCompletePurchase = async () => {
    setProcessing(true);
    const order = await checkout({
      paymentMethod,
      promoCode: appliedPromo ?? undefined,
      giftRecipient: isGift ? giftRecipient : null,
      sandboxConfirm: paymentMethod !== "ARCA Wallet",
    });
    setProcessing(false);
    if (order) {
      setCompletedOrder(order);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-2xl mx-auto p-6 rounded bg-surface-container border border-volt flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-7 h-7 text-volt shrink-0" strokeWidth={1.75} />
          <div>
            <h1 className="font-headline font-bold text-2xl text-on-surface">
              Order {completedOrder.id} Confirmed
            </h1>
            <p className="text-xs text-on-surface-variant">
              {completedOrder.giftRecipient
                ? `Digital license keys delivered to ${completedOrder.giftRecipient} on ARCA.`
                : "Verified game licenses have been issued to your ARCA Library."}
            </p>
          </div>
        </div>

        <div className="rounded bg-surface-low border border-outline-variant p-4 space-y-2">
          {completedOrder.items.map((item) => (
            <div key={`${item.gameId}-${item.edition}`} className="flex justify-between text-sm">
              <span className="text-on-surface font-medium">
                {item.title}{" "}
                <span className="text-on-surface-variant text-xs">({item.edition})</span>
              </span>
              <span className="font-mono text-on-surface tabular-nums">
                {formatPrice(item.priceCents)}
              </span>
            </div>
          ))}
          <div className="border-t border-outline-variant pt-2 flex justify-between text-sm font-bold">
            <span>Total Paid ({completedOrder.paymentMethod})</span>
            <span className="font-mono text-volt tabular-nums">
              {formatPrice(completedOrder.totalCents)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/library")}
            className="px-5 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-sm font-bold"
          >
            Open Library &amp; Keys
          </button>
          <button
            type="button"
            onClick={() => {
              setCompletedOrder(null);
              navigate("/");
            }}
            className="px-4 py-2.5 rounded bg-surface-high border border-outline-variant text-sm font-semibold text-on-surface"
          >
            Back to Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline font-bold text-2xl tracking-tight text-on-surface">
          Your Cart &amp; Checkout
        </h1>
        <span className="font-mono text-xs text-on-surface-variant tabular-nums">
          {cartRows.length} {cartRows.length === 1 ? "item" : "items"} in cart
        </span>
      </div>

      {cartRows.length === 0 ? (
        <div className="p-10 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-3">
          <p className="text-base font-semibold text-on-surface">Your cart is empty</p>
          <p className="text-xs text-on-surface-variant max-w-md">
            Explore current deals or filter titles by category to add games to your cart.
          </p>
          <Link
            to="/categories"
            className="mt-1 px-5 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
          >
            Browse Categories
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            {cartRows.map(({ item, game, retail, price }) => (
              <div
                key={item.id}
                className="p-4 rounded bg-surface-container border border-outline-variant flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Link to={`/game/${game.slug}`}>
                    <img
                      src={game.coverImage}
                      alt={game.title}
                      className="w-24 h-14 rounded-sm object-cover border border-outline-variant shrink-0"
                    />
                  </Link>
                  <div className="flex flex-col gap-1 min-w-0">
                    <Link
                      to={`/game/${game.slug}`}
                      className="text-base font-bold text-on-surface hover:text-volt truncate"
                    >
                      {game.title}
                    </Link>
                    <span className="text-xs text-on-surface-variant">
                      {item.edition} Edition • Digital License Key
                    </span>
                    <div className="flex items-center gap-3 pt-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => void removeFromCart(game.id, true)}
                        className="text-cyan hover:text-volt"
                      >
                        Move to Wishlist
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeFromCart(game.id, false)}
                        className="text-on-surface-variant hover:text-error"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {game.discountPct > 0 && (
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded-sm bg-volt text-on-volt tabular-nums">
                      -{game.discountPct}%
                    </span>
                  )}
                  <div className="flex items-baseline gap-2">
                    {retail > price && (
                      <span className="font-mono text-xs text-on-surface-variant line-through tabular-nums">
                        {formatPrice(retail)}
                      </span>
                    )}
                    <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                      {formatPrice(price)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <div className="p-4 rounded bg-surface-low border border-outline-variant flex flex-col gap-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isGift}
                    onChange={(e) => setIsGift(e.target.checked)}
                    className="w-4 h-4 rounded-sm accent-volt bg-surface-container border-outline"
                  />
                  <div>
                    <div className="text-sm font-semibold text-on-surface">Gift to a Friend</div>
                    <div className="text-xs text-on-surface-variant">
                      Issue verified game license keys directly to a player on your friends list.
                    </div>
                  </div>
                </div>
                <Gift className="w-4 h-4 text-cyan shrink-0" strokeWidth={1.75} />
              </label>

              {isGift && (
                <div className="flex items-center gap-2 pt-2 border-t border-outline-variant">
                  <span className="text-xs text-on-surface-variant">Recipient:</span>
                  <select
                    value={giftRecipient}
                    onChange={(e) => setGiftRecipient(e.target.value)}
                    className="rounded bg-surface-container border border-outline-variant px-2.5 py-1 text-xs text-on-surface focus:border-volt focus:outline-none"
                  >
                    {state.friends.map((f) => (
                      <option key={f.id} value={f.handle}>
                        {f.handle} ({f.presence})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="font-headline font-semibold text-lg text-on-surface">Payment Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: "ARCA Wallet",
                    sub: `${formatPrice(state.profile.walletCents)} available`,
                  },
                  { id: "Visa •••• 4242", sub: "Exp 09/28" },
                  { id: "PayPal", sub: state.profile.email },
                ].map((m) => {
                  const selected = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={cn(
                        "p-3.5 rounded bg-surface-container border text-left transition-colors duration-120",
                        selected ? "border-volt" : "border-outline-variant hover:border-outline"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-on-surface">{m.id}</span>
                        <span
                          className={cn(
                            "w-3 h-3 rounded-full border",
                            selected ? "bg-volt border-volt" : "border-outline"
                          )}
                        />
                      </div>
                      <div
                        className={cn(
                          "font-mono text-xs mt-1 tabular-nums truncate",
                          selected ? "text-volt" : "text-on-surface-variant"
                        )}
                      >
                        {m.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded bg-surface-container border border-outline-variant p-5 flex flex-col gap-4">
            <h2 className="font-headline font-semibold text-lg text-on-surface">Order Summary</h2>

            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded bg-surface-low border border-outline-variant focus-within:border-volt">
                <Tag className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (try VOLT20)"
                  className="w-full bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-3.5 py-2 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface"
              >
                Apply
              </button>
            </div>

            <div className="space-y-2 text-sm border-y border-outline-variant py-3.5">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Retail Subtotal</span>
                <span className="font-mono text-on-surface tabular-nums">
                  {formatPrice(retailSubtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">
                  Store Discounts {appliedPromo ? `(+ ${appliedPromo})` : ""}
                </span>
                <span className="font-mono text-volt tabular-nums">
                  -{formatPrice(totalDiscount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Estimated Tax</span>
                <span className="font-mono text-on-surface tabular-nums">$0.00</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-on-surface">Estimated Total</span>
              <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                {formatPrice(totalCents)}
              </span>
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={() => void handleCompletePurchase()}
              className="w-full py-3 rounded bg-volt hover:bg-volt-hover disabled:opacity-50 text-on-volt text-sm font-bold transition-colors duration-120"
            >
              {processing ? "Issuing Licenses..." : "Complete Purchase"}
            </button>
          </div>
        </div>
      )}

      {crossSellGames.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-outline-variant pt-5">
          <h2 className="font-headline font-semibold text-lg text-on-surface">
            Complete Your Collection
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {crossSellGames.map((game) => (
              <div
                key={game.id}
                className="p-3 rounded bg-surface-container border border-outline-variant flex items-center justify-between gap-3"
              >
                <Link to={`/game/${game.slug}`} className="flex items-center gap-3 min-w-0">
                  <img
                    src={game.coverImage}
                    alt={game.title}
                    className="w-12 h-12 rounded-sm object-cover shrink-0 border border-outline-variant"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-on-surface truncate">
                      {game.title}
                    </span>
                    <span className="font-mono text-xs text-volt tabular-nums">
                      {game.discountPct > 0 ? `-${game.discountPct}% • ` : ""}
                      {formatPrice(game.saleCents)}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => void addToCart(game.id, "Standard")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
