import {
  Ban,
  CheckCircle2,
  Database,
  DollarSign,
  Gamepad2,
  KeyRound,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArcaLogo } from "../components/ArcaLogo";
import { SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";
import type { Game, LicenseAuditEntry, OrderRecord, PublicUserSummary } from "../lib/types";
import { cn, formatPrice } from "../lib/format";

interface AdminOverviewData {
  stats: {
    totalRevenueCents: number;
    totalOrders: number;
    totalUsers: number;
    totalGames: number;
    activeLicenses: number;
    storageEngine: string;
  };
  games: Game[];
  users: PublicUserSummary[];
  orders: OrderRecord[];
  licenseAudit: LicenseAuditEntry[];
}

const COVER_PRESETS = [
  { label: "Solaris Orbital", value: "/images/hero_solaris_drift.jpg" },
  { label: "Ashen Citadel", value: "/images/hero_ashen_crown.jpg" },
  { label: "Ironbound Mech", value: "/images/hero_ironbound_protocol.jpg" },
  { label: "Kiln Foundry", value: "/images/cover_kiln_circuit.jpg" },
  { label: "Hollowstar Abyss", value: "/images/cover_hollowstar.jpg" },
  { label: "Nightfall Noir", value: "/images/cover_nightfall_sector.jpg" },
  { label: "Vanguard Rally", value: "/images/cover_vanguard_drift.jpg" },
];

const CATEGORY_OPTIONS = [
  "Extraction",
  "Action RPG",
  "Mech Tactics",
  "Automation",
  "Metroidvania",
  "Racing Sim",
  "Strategy",
];

export function AdminDashboardPage() {
  const { state, refresh, pushToast } = useKinetic();
  const [tab, setTab] = useState<"catalog" | "users" | "audit">("catalog");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add New Game Form
  const [title, setTitle] = useState("");
  const [developer, setDeveloper] = useState("");
  const [category, setCategory] = useState("Extraction");
  const [retailDollars, setRetailDollars] = useState("39.99");
  const [discountPct, setDiscountPct] = useState("20");
  const [isWeeklyFree, setIsWeeklyFree] = useState(false);
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].value);
  const [tagline, setTagline] = useState("");

  // Grant license state per user
  const [grantSelection, setGrantSelection] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { credentials: "same-origin" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (state?.profile?.role === "admin") {
      void loadOverview();
    } else {
      setLoading(false);
    }
  }, [state?.profile?.role, loadOverview]);

  if (!state?.authenticated || state.profile?.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded bg-surface-container border border-outline-variant text-center flex flex-col items-center gap-3">
        <Shield className="w-8 h-8 text-volt" strokeWidth={1.75} />
        <h1 className="font-headline font-bold text-xl text-on-surface">
          Admin Authorization Required
        </h1>
        <p className="text-xs text-on-surface-variant max-w-sm">
          Sign in with an Administrator account (admin@arca.gg / admin123) to manage the
          game catalog, issue or revoke user game licenses, and inspect live order telemetry.
        </p>
        <Link
          to="/login"
          className="mt-2 px-5 py-2.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
        >
          Go to Admin Login
        </Link>
      </div>
    );
  }

  const handleCreateGame = async (e: FormEvent) => {
    e.preventDefault();
    const retailCents = Math.round(parseFloat(retailDollars || "0") * 100);
    const res = await fetch("/api/admin/games", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        developer: developer || "ARCA Studios",
        category,
        retailCents,
        discountPct: Number(discountPct || 0),
        isWeeklyFree,
        coverImage,
        tagline,
      }),
    });
    const json = (await res.json()) as { error?: string; game?: Game };
    if (!res.ok) {
      pushToast({ title: "Create game failed", detail: json.error, tone: "error" });
      return;
    }
    pushToast({ title: `Published ${json.game?.title}`, detail: `Category: ${category}`, tone: "volt" });
    setTitle("");
    setDeveloper("");
    setTagline("");
    setShowAddForm(false);
    await Promise.all([loadOverview(), refresh()]);
  };

  const handleQuickDiscount = async (game: Game, nextDiscount: number) => {
    const res = await fetch("/api/admin/games", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: game.id, discountPct: nextDiscount, isWeeklyFree: false }),
    });
    if (res.ok) {
      pushToast({
        title: `Updated ${game.title}`,
        detail: `Discount set to -${nextDiscount}%`,
        tone: "cyan",
      });
      await Promise.all([loadOverview(), refresh()]);
    }
  };

  const handleToggleWeeklyFree = async (game: Game) => {
    const res = await fetch("/api/admin/games", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: game.id, isWeeklyFree: !game.isWeeklyFree }),
    });
    if (res.ok) {
      pushToast({
        title: `${game.title} ${!game.isWeeklyFree ? "set as Weekly Free" : "restored to paid"}`,
        tone: "volt",
      });
      await Promise.all([loadOverview(), refresh()]);
    }
  };

  const handleDeleteGame = async (game: Game) => {
    const res = await fetch("/api/admin/games", {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: game.id }),
    });
    if (res.ok) {
      pushToast({ title: `Removed ${game.title} from catalog`, tone: "cyan" });
      await Promise.all([loadOverview(), refresh()]);
    }
  };

  const handleLicenseAction = async (
    action: "grant" | "revoke" | "restore" | "wallet_topup",
    userId: string,
    gameId?: string
  ) => {
    const res = await fetch("/api/admin/licenses", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, userId, gameId, amountCents: 2500 }),
    });
    if (res.ok) {
      pushToast({
        title:
          action === "wallet_topup"
            ? "Added $25.00 to user wallet"
            : action === "grant"
              ? "Game license granted"
              : action === "revoke"
                ? "Game license revoked"
                : "Game license restored",
        tone: action === "revoke" ? "error" : "volt",
      });
      await Promise.all([loadOverview(), refresh()]);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ArcaLogo className="w-9 h-9" />
          <div>
            <h1 className="font-headline font-bold text-2xl tracking-tight text-on-surface">
              ARCA Admin Console
            </h1>
            <p className="text-xs text-on-surface-variant">
              Manage storefront catalog, game categories, user accounts, and cryptographic game
              licenses.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {data && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant font-mono text-xs text-cyan">
              <Database className="w-3.5 h-3.5" /> DB: {data.stats.storageEngine}
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              label: "Gross Store Revenue",
              value: formatPrice(data.stats.totalRevenueCents),
              sub: `${data.stats.totalOrders} verified orders`,
              icon: DollarSign,
              accent: "text-volt",
            },
            {
              label: "Active Game Licenses",
              value: String(data.stats.activeLicenses),
              sub: "HMAC-SHA256 authenticated",
              icon: KeyRound,
              accent: "text-cyan",
            },
            {
              label: "Registered Accounts",
              value: String(data.stats.totalUsers),
              sub: "Players & Administrators",
              icon: Users,
              accent: "text-on-surface",
            },
            {
              label: "Published Catalog",
              value: String(data.stats.totalGames),
              sub: "Across active categories",
              icon: Gamepad2,
              accent: "text-volt",
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="p-4 rounded bg-surface-container border border-outline-variant flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-on-surface-variant">{kpi.label}</span>
                  <Icon className="w-4 h-4 text-on-surface-variant" strokeWidth={1.75} />
                </div>
                <div className={cn("font-mono text-2xl font-bold tabular-nums", kpi.accent)}>
                  {kpi.value}
                </div>
                <span className="text-[11px] text-on-surface-variant">{kpi.sub}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          options={[
            { value: "catalog", label: "Catalog Manager", count: data?.games.length },
            { value: "users", label: "Users & Licenses", count: data?.users.length },
            { value: "audit", label: "Orders & License Audit", count: data?.licenseAudit.length },
          ]}
          value={tab}
          onChange={setTab}
          layoutGroupId="admin-workspace-tabs"
        />

        {tab === "catalog" && (
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> {showAddForm ? "Close Form" : "Add New Game"}
          </button>
        )}
      </div>

      {loading || !data ? (
        <div className="p-10 rounded bg-surface-container border border-outline-variant text-center font-mono text-xs text-on-surface-variant">
          Loading Admin Console telemetry...
        </div>
      ) : tab === "catalog" ? (
        <div className="flex flex-col gap-4">
          {/* Create Game Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreateGame}
              className="p-5 rounded bg-surface-low border border-volt/50 grid grid-cols-1 md:grid-cols-12 gap-3.5"
            >
              <div className="md:col-span-12 text-sm font-bold text-on-surface">
                Publish New Game to Storefront
              </div>

              <label className="md:col-span-4 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Game Title *</span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Orbital Breach"
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
                />
              </label>

              <label className="md:col-span-4 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Studio / Developer</span>
                <input
                  value={developer}
                  onChange={(e) => setDeveloper(e.target.value)}
                  placeholder="e.g. Foundry Nine"
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
                />
              </label>

              <label className="md:col-span-4 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-3 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Retail Price (USD)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={retailDollars}
                  onChange={(e) => setRetailDollars(e.target.value)}
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 font-mono text-xs text-on-surface focus:border-volt focus:outline-none"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Discount %</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPct}
                  onChange={(e) => setDiscountPct(e.target.value)}
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 font-mono text-xs text-on-surface focus:border-volt focus:outline-none"
                />
              </label>

              <label className="md:col-span-4 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Cover Artwork</span>
                <select
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
                >
                  {COVER_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-3 flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isWeeklyFree}
                  onChange={(e) => setIsWeeklyFree(e.target.checked)}
                  className="w-4 h-4 accent-volt"
                />
                <span className="text-xs font-semibold text-on-surface">Weekly Free Spotlight</span>
              </label>

              <label className="md:col-span-9 flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Tagline</span>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short one-line pitch shown on Beranda & Kategori cards"
                  className="rounded bg-surface-container border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-volt focus:outline-none"
                />
              </label>

              <div className="md:col-span-3 flex items-end justify-end">
                <button
                  type="submit"
                  className="w-full py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                >
                  Publish to Catalog
                </button>
              </div>
            </form>
          )}

          {/* Catalog Table */}
          <div className="rounded bg-surface-container border border-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-lowest text-[11px] font-mono text-on-surface-variant">
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">Quick Promo</th>
                  <th className="py-2.5 px-3">Weekly Free</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-xs">
                {data.games.map((g) => (
                  <tr key={g.id} className="hover:bg-surface-high/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={g.coverImage}
                          alt={g.title}
                          className="w-10 h-10 rounded-sm object-cover border border-outline-variant shrink-0"
                        />
                        <div>
                          <div className="font-bold text-on-surface">{g.title}</div>
                          <div className="text-[11px] text-on-surface-variant">{g.developer}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-sm bg-surface-low border border-outline-variant font-mono text-[11px] text-cyan">
                        {g.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span className="text-on-surface font-semibold">
                        {formatPrice(g.saleCents)}
                      </span>
                      {g.discountPct > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-volt text-on-volt text-[10px] font-bold">
                          -{g.discountPct}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1">
                        {[0, 25, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => void handleQuickDiscount(g, pct)}
                            className={cn(
                              "px-2 py-0.5 rounded-sm border font-mono text-[10px]",
                              g.discountPct === pct && !g.isWeeklyFree
                                ? "bg-volt text-on-volt border-volt font-bold"
                                : "bg-surface-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                            )}
                          >
                            {pct === 0 ? "Full" : `-${pct}%`}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleWeeklyFree(g)}
                        className={cn(
                          "px-2.5 py-1 rounded-sm border font-mono text-[10px] font-semibold",
                          g.isWeeklyFree
                            ? "bg-volt/15 border-volt text-volt"
                            : "bg-surface-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                        )}
                      >
                        {g.isWeeklyFree ? "FREE ACTIVE" : "Set Free"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteGame(g)}
                        title={`Delete ${g.title}`}
                        className="p-1.5 rounded bg-surface-low border border-outline-variant hover:border-error text-on-surface-variant hover:text-error"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === "users" ? (
        <div className="flex flex-col gap-4">
          {data.users.map((u) => {
            const selectedGrant = grantSelection[u.id] ?? data.games[0]?.id ?? "";
            return (
              <div
                key={u.id}
                className="p-4 rounded bg-surface-container border border-outline-variant flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={u.avatarUrl}
                      alt={u.handle}
                      className="w-10 h-10 rounded object-cover border border-outline-variant"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-on-surface">{u.handle}</span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-sm font-mono text-[10px] font-bold uppercase",
                            u.role === "admin"
                              ? "bg-volt text-on-volt"
                              : "bg-surface-high text-cyan"
                          )}
                        >
                          {u.role}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-on-surface-variant">
                        {u.email} • Wallet:{" "}
                        <span className="text-volt">{formatPrice(u.walletCents)}</span> •{" "}
                        {u.ownedCount} active licenses
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleLicenseAction("wallet_topup", u.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface"
                    >
                      <Wallet className="w-3.5 h-3.5 text-volt" /> +$25 Wallet
                    </button>

                    <select
                      value={selectedGrant}
                      onChange={(e) =>
                        setGrantSelection((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      className="rounded bg-surface-low border border-outline-variant px-2.5 py-1.5 text-xs text-on-surface"
                    >
                      {data.games.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => void handleLicenseAction("grant", u.id, selectedGrant)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Grant License
                    </button>
                  </div>
                </div>

                {/* User's Issued Licenses */}
                {u.library.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 pt-3 border-t border-outline-variant">
                    {u.library.map((lic) => {
                      const g = data.games.find((x) => x.id === lic.gameId);
                      return (
                        <div
                          key={`${u.id}-${lic.gameId}`}
                          className={cn(
                            "p-2.5 rounded bg-surface-low border flex items-center justify-between gap-2 text-xs",
                            lic.licenseRevoked ? "border-error/50" : "border-outline-variant"
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-on-surface truncate">
                              {g?.title ?? lic.gameId}
                            </div>
                            <div className="font-mono text-[10px] text-on-surface-variant truncate">
                              {lic.licenseKey}
                            </div>
                          </div>

                          {lic.licenseRevoked ? (
                            <button
                              type="button"
                              onClick={() => void handleLicenseAction("restore", u.id, lic.gameId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-volt/15 border border-volt text-volt font-mono text-[10px] shrink-0"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleLicenseAction("revoke", u.id, lic.gameId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-high border border-outline-variant hover:border-error text-on-surface-variant hover:text-error font-mono text-[10px] shrink-0"
                            >
                              <Ban className="w-3 h-3" /> Revoke
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* License Audit Log */}
          <div className="lg:col-span-7 rounded bg-surface-container border border-outline-variant overflow-hidden">
            <div className="px-4 py-3 bg-surface-lowest border-b border-outline-variant flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-volt" /> Game License Authentication Audit Log
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">Live Server Log</span>
            </div>
            <div className="divide-y divide-outline-variant text-xs">
              {data.licenseAudit.map((entry) => (
                <div key={entry.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-on-surface font-semibold">
                      {entry.userHandle}{" "}
                      <span className="text-on-surface-variant font-normal">→</span>{" "}
                      {entry.gameTitle}
                    </div>
                    <div className="font-mono text-[11px] text-on-surface-variant truncate">
                      {entry.licenseKey ?? "NO_KEY"} •{" "}
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-sm font-mono text-[10px] font-bold shrink-0",
                      entry.outcome === "VERIFIED" || entry.outcome === "GRANTED_BY_ADMIN"
                        ? "bg-volt/15 text-volt border border-volt/40"
                        : "bg-error/15 text-error border border-error/40"
                    )}
                  >
                    {entry.outcome}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Orders Ledger */}
          <div className="lg:col-span-5 rounded bg-surface-container border border-outline-variant overflow-hidden">
            <div className="px-4 py-3 bg-surface-lowest border-b border-outline-variant">
              <span className="text-xs font-bold text-on-surface">Recent Orders</span>
            </div>
            <div className="divide-y divide-outline-variant text-xs">
              {data.orders.map((ord) => (
                <div key={ord.id} className="p-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-cyan">{ord.id}</span>
                    <span className="font-mono font-bold text-volt tabular-nums">
                      {formatPrice(ord.totalCents)}
                    </span>
                  </div>
                  <div className="text-on-surface">
                    {ord.userHandle} • {ord.items.map((i) => i.title).join(", ")}
                  </div>
                  <div className="font-mono text-[11px] text-on-surface-variant">
                    {ord.paymentMethod} {ord.promoCode ? `• Promo ${ord.promoCode}` : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
