import { Users } from "lucide-react";
import { useKinetic } from "../lib/KineticContext";

export function FriendsRail() {
  const { state, pushToast } = useKinetic();
  if (!state) return null;

  return (
    <aside
      aria-label="Friends and recent activity"
      className="w-full xl:w-72 shrink-0 bg-surface-low border-t xl:border-t-0 xl:border-l border-outline-variant p-4 flex flex-col gap-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-volt" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-on-surface">Friends</h2>
        </div>
        <span className="font-mono text-xs text-volt tabular-nums">
          {state.friends.length} Online
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {state.friends.map((friend) => (
          <div
            key={friend.id}
            className="flex items-center justify-between gap-2 p-2.5 rounded bg-surface-container border border-outline-variant"
          >
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-on-surface truncate">{friend.handle}</span>
              <span
                className={`text-xs truncate ${
                  friend.accent === "volt"
                    ? "text-volt"
                    : friend.accent === "cyan"
                      ? "text-cyan"
                      : "text-on-surface-variant"
                }`}
              >
                {friend.presence}
              </span>
            </div>

            {friend.actionType === "watch" && (
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: `Spectating ${friend.handle}`,
                    detail: `Connected to ${friend.gameTitle} stream (1080p60)`,
                    tone: "cyan",
                  })
                }
                className="px-2.5 py-1 rounded bg-surface-high border border-outline-variant hover:border-volt text-xs font-semibold text-on-surface transition-colors duration-120 shrink-0"
              >
                Watch
              </button>
            )}

            {friend.actionType === "join" && (
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: `Joined ${friend.handle}'s Squad`,
                    detail: `Staging lobby for ${friend.gameTitle}`,
                    tone: "volt",
                  })
                }
                className="px-2.5 py-1 rounded bg-volt hover:bg-volt-hover text-xs font-semibold text-on-volt transition-colors duration-120 shrink-0"
              >
                Join
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
        <span className="text-xs font-semibold text-on-surface-variant">Recent activity</span>
        <div className="flex flex-col gap-2.5">
          {state.activities.map((act) => (
            <p key={act.id} className="text-xs leading-relaxed text-on-surface-variant">
              <span className="text-on-surface font-semibold">{act.actor}</span> {act.verb}{" "}
              <span className={act.accent === "volt" ? "text-volt" : "text-cyan"}>{act.highlight}</span>{" "}
              {act.context} <span className="font-mono text-[11px] opacity-75">• {act.timeAgo}</span>
            </p>
          ))}
        </div>
      </div>
    </aside>
  );
}
