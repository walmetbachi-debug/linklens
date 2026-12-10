import { Trash2, History as HistoryIcon, ArrowUpRight } from "lucide-react";
import type { HistoryEntry } from "@/lib/history";

interface HistoryListProps {
  entries: HistoryEntry[];
  onSelect: (url: string) => void;
  onClear: () => void;
}

function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

function scoreTone(entry: HistoryEntry): string {
  if (entry.failCount > 0) return "text-red-300 border-red-400/30 bg-red-400/10";
  if (entry.score >= 85) return "text-emerald-300 border-emerald-400/25 bg-emerald-400/10";
  if (entry.score >= 60) return "text-amber-300 border-amber-400/25 bg-amber-400/10";
  return "text-orange-300 border-orange-400/25 bg-orange-400/10";
}

export function HistoryList({ entries, onSelect, onClear }: HistoryListProps) {
  if (entries.length === 0) return null;

  return (
    <section aria-label="Inspection history">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-slate-400">
          <HistoryIcon className="h-4 w-4" aria-hidden="true" />
          Recent inspections
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear history
        </button>
      </div>

      <ul className="grid gap-2">
        {entries.map((entry) => (
          <li key={`${entry.url}-${entry.inspectedAt}`}>
            <button
              type="button"
              onClick={() => onSelect(entry.url)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition-colors hover:border-white/20 hover:bg-white/[0.06]"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold tabular-nums ${scoreTone(entry)}`}
              >
                {entry.score}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm text-slate-200">{entry.url}</span>
                <span className="block text-xs text-slate-500">{timeAgo(entry.inspectedAt)}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-slate-500">
        History is stored only in this browser and never leaves your device. Clearing it removes
        all saved inspections.
      </p>
    </section>
  );
}
