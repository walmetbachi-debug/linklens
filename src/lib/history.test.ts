import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  loadHistory,
  saveHistoryEntry,
  persistHistory,
  clearHistory,
} from "./history";
import type { HistoryEntry } from "./history";

function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    url: "https://example.com",
    score: 100,
    failCount: 0,
    warnCount: 0,
    passCount: 9,
    inspectedAt: 1700000000000,
    ...overrides,
  };
}

describe("history storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("returns an empty list when nothing is stored", () => {
    expect(loadHistory()).toEqual([]);
  });

  it("persists and reloads an entry", () => {
    const stored = [entry()];
    persistHistory(stored);
    expect(loadHistory()).toEqual(stored);
  });

  it("moves a re-inspected URL to the top instead of duplicating it", () => {
    const first = entry({ url: "https://a.com", inspectedAt: 1 });
    const second = entry({ url: "https://b.com", inspectedAt: 2 });
    let list = saveHistoryEntry([], first);
    list = saveHistoryEntry(list, second);
    list = saveHistoryEntry(list, entry({ url: "https://a.com", inspectedAt: 3 }));

    expect(list.map((e) => e.url)).toEqual(["https://a.com", "https://b.com"]);
    expect(list[0].inspectedAt).toBe(3);
  });

  it("caps the list at 50 entries, dropping the oldest", () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < 55; i++) {
      list = saveHistoryEntry(list, entry({ url: `https://site-${i}.com`, inspectedAt: i }));
    }
    expect(list).toHaveLength(50);
    expect(list[0].url).toBe("https://site-54.com");
    expect(list[list.length - 1].url).toBe("https://site-5.com");
  });

  it("ignores corrupted or malformed stored data", () => {
    window.localStorage.setItem("linklens.history.v1", "not json at all");
    expect(loadHistory()).toEqual([]);

    window.localStorage.setItem(
      "linklens.history.v1",
      JSON.stringify([{ url: 42 }, "junk", entry()]),
    );
    expect(loadHistory()).toEqual([entry()]);
  });

  it("clears stored history", () => {
    persistHistory([entry()]);
    clearHistory();
    expect(loadHistory()).toEqual([]);
  });
});
