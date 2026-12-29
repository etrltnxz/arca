import { Search, CornerDownLeft, type LucideIcon } from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/format";

/**
 * Adapted from 21st.dev BeUI Command Palette (id 16253) into the
 * KINETIC Volt Obsidian sharp industrial design system.
 */
export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  meta?: string;
  keywords?: string[];
  icon?: LucideIcon;
  onSelect: () => void;
}

interface CommandPaletteProps {
  items: CommandItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function fuzzyMatch(needle: string, hay: string): boolean {
  if (!needle) return true;
  const q = needle.toLowerCase();
  const h = hay.toLowerCase();
  if (h.includes(q)) return true;
  let i = 0;
  for (const ch of h) {
    if (ch === q[i]) i++;
    if (i === q.length) return true;
  }
  return false;
}

export function CommandPalette({ items, open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return items;
    return items.filter((item) => {
      const haystack = [item.label, item.group, item.meta ?? "", ...(item.keywords ?? [])].join(" ");
      return fuzzyMatch(trimmed, haystack);
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const arr = map.get(item.group) ?? [];
      arr.push(item);
      map.set(item.group, arr);
    }
    return [...map.entries()];
  }, [filtered]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const selectItem = useCallback(
    (item: CommandItem) => {
      onOpenChange(false);
      item.onSelect();
    },
    [onOpenChange]
  );

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      selectItem(filtered[activeIndex]);
    }
  };

  if (!open) return null;

  let flatIndex = -1;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-surface-lowest/80 pt-[14vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="KINETIC quick command palette"
        className="w-full max-w-xl overflow-hidden rounded bg-surface-low border border-outline-variant shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-outline-variant bg-surface-lowest">
          <Search className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to game, launch title, or run launcher command..."
            aria-controls={listId}
            className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded-sm bg-surface-high border border-outline-variant font-mono text-[11px] text-on-surface-variant">
            ESC
          </kbd>
        </div>

        <div id={listId} role="listbox" className="max-h-80 overflow-y-auto p-2 space-y-3">
          {grouped.length === 0 ? (
            <div className="py-8 text-center text-sm text-on-surface-variant">
              No matching games or commands for "{query}"
            </div>
          ) : (
            grouped.map(([group, groupItems]) => (
              <div key={group}>
                <div className="px-2.5 pb-1 text-[11px] font-medium text-on-surface-variant">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    flatIndex += 1;
                    const idx = flatIndex;
                    const active = idx === activeIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectItem(item)}
                        className={cn(
                          "w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded text-left transition-colors duration-100",
                          active
                            ? "bg-surface-high text-on-surface border border-outline-variant"
                            : "text-on-surface-variant hover:text-on-surface border border-transparent"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {Icon && (
                            <Icon
                              className={cn("w-4 h-4 shrink-0", active ? "text-volt" : "text-on-surface-variant")}
                              strokeWidth={1.75}
                            />
                          )}
                          <span className="text-sm font-medium text-on-surface truncate">{item.label}</span>
                          {item.meta && (
                            <span className="font-mono text-xs text-on-surface-variant tabular-nums truncate">
                              {item.meta}
                            </span>
                          )}
                        </div>
                        {item.hint && (
                          <span className="font-mono text-[11px] text-cyan shrink-0">{item.hint}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-outline-variant bg-surface-lowest text-[11px] text-on-surface-variant font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" /> Select
            </span>
          </div>
          <span>KINETIC Quick Command</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
