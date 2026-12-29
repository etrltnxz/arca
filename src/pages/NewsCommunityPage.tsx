import { ArrowUpRight, Clock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import { cn } from "../lib/format";

const CATEGORIES = ["All", "Patch Notes", "Dev Dispatch", "Community Event"] as const;

export function NewsCommunityPage() {
  const { state } = useKinetic();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  if (!state) return null;

  const posts =
    category === "All" ? state.news : state.news.filter((p) => p.category === category);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline font-bold text-2xl tracking-tight text-on-surface">
            News &amp; Community
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Patch dispatches, developer breakdowns, and weekly spotlight events across your library.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-sm text-xs font-semibold border transition-colors duration-120",
                category === cat
                  ? "bg-volt text-on-volt border-volt"
                  : "bg-surface-high text-on-surface border-outline-variant hover:border-volt"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded overflow-hidden bg-surface-container border border-outline-variant hover:border-outline transition-colors flex flex-col"
          >
            <img
              src={post.imageUrl}
              alt={post.title}
              className="h-44 w-full object-cover border-b border-outline-variant"
            />
            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={cn(
                      "font-mono font-semibold uppercase",
                      post.category === "Community Event" ? "text-volt" : "text-cyan"
                    )}
                  >
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-on-surface-variant">
                    <Clock className="w-3 h-3" /> {post.readTime}
                  </span>
                </div>
                <h2 className="font-headline font-semibold text-lg text-on-surface leading-snug">
                  {post.title}
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">{post.summary}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-xs">
                <span className="font-mono text-on-surface-variant">{post.publishedAt}</span>
                <Link
                  to={`/game/${post.gameSlug}`}
                  className="inline-flex items-center gap-1 font-semibold text-cyan hover:text-volt"
                >
                  Inspect Game <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
