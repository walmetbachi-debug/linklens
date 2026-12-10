export interface HistoryEntry {
  url: string;
  score: number;
  failCount: number;
  warnCount: number;
  passCount: number;
  inspectedAt: number;
}

const STORAGE_KEY = "linklens.history.v1";
const MAX_ENTRIES = 50;

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.url === "string" &&
    typeof e.score === "number" &&
    typeof e.failCount === "number" &&
    typeof e.warnCount === "number" &&
    typeof e.passCount === "number" &&
    typeof e.inspectedAt === "number"
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isHistoryEntry);
  } catch {
    return [];
  }
}

export function saveHistoryEntry(
  existing: HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  // Latest first; re-inspecting the same URL moves it to the top instead of
  // duplicating it, and the list is capped so storage stays bounded.
  const updated = [entry, ...existing.filter((e) => e.url !== entry.url)];
  return updated.slice(0, MAX_ENTRIES);
}

export function clearHistory(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function persistHistory(entries: HistoryEntry[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
