import { useState } from "react";
import { ScanSearch, Info } from "lucide-react";
import { UrlInput } from "@/components/UrlInput";
import { ScoreDial } from "@/components/ScoreDial";
import { CheckCard } from "@/components/CheckCard";
import { HistoryList } from "@/components/HistoryList";
import { analyzeUrl, parseUrl } from "@/lib/analyze";
import {
  loadHistory,
  saveHistoryEntry,
  persistHistory,
  clearHistory as clearStoredHistory,
} from "@/lib/history";
import type { HistoryEntry } from "@/lib/history";
import type { UrlAnalysis } from "@/lib/types";

function prettyHost(raw: string): string {
  const url = parseUrl(raw);
  return url ? url.hostname : raw.trim();
}

export default function App() {
  const [analysis, setAnalysis] = useState<UrlAnalysis | null>(null);
  const [inspectedUrl, setInspectedUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const handleInspect = (raw: string) => {
    const result = analyzeUrl(raw);
    setAnalysis(result);
    const trimmed = raw.trim();
    setInspectedUrl(trimmed);

    if (result.valid) {
      const entry: HistoryEntry = {
        url: trimmed,
        score: result.score,
        failCount: result.results.filter((r) => r.status === "fail").length,
        warnCount: result.results.filter((r) => r.status === "warn").length,
        passCount: result.results.filter((r) => r.status === "pass").length,
        inspectedAt: Date.now(),
      };
      const updated = saveHistoryEntry(history, entry);
      setHistory(updated);
      persistHistory(updated);
    }
  };

  const handleClearHistory = () => {
    clearStoredHistory();
    setHistory([]);
  };

  const failCount = analysis?.results.filter((r) => r.status === "fail").length ?? 0;
  const warnCount = analysis?.results.filter((r) => r.status === "warn").length ?? 0;
  const passCount = analysis?.results.filter((r) => r.status === "pass").length ?? 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* subtle background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.08),transparent_60%)]"
      />

      <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <header className="text-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5">
            <ScanSearch className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span className="text-sm font-medium tracking-wide text-slate-300">LinkLens</span>
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            URL Security Inspector
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Paste any link and get an instant safety report. Every check runs right here in your
            browser — the link is never opened, visited, or sent anywhere.
          </p>
        </header>

        <main className="mt-8 space-y-6">
          <UrlInput onSubmit={handleInspect} />

          <HistoryList entries={history} onSelect={handleInspect} onClear={handleClearHistory} />

          {analysis && !analysis.valid && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200"
            >
              {analysis.error}
            </div>
          )}

          {analysis && analysis.valid && inspectedUrl && (
            <section aria-live="polite" className="space-y-6">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <span className="text-xs uppercase tracking-widest text-slate-500">Inspected link</span>
                <p className="mt-1 truncate font-mono text-sm text-cyan-300" title={inspectedUrl}>
                  {inspectedUrl}
                </p>
                <p className="mt-1 text-xs text-slate-500">Host: {prettyHost(inspectedUrl)}</p>
              </div>

              <ScoreDial
                score={analysis.score}
                failCount={failCount}
                warnCount={warnCount}
                passCount={passCount}
              />

              <div>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-400">
                  Security checks
                </h2>
                <div className="grid gap-3">
                  {analysis.results.map((result) => (
                    <CheckCard key={result.id} result={result} />
                  ))}
                </div>
              </div>
            </section>
          )}

          <footer className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-slate-400 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p>
              LinkLens uses transparent, local heuristics only. The score is a measure of trust —
              how many warning signs the link's text shows — not a guarantee of safety. It does not
              check live blocklists, reputation feeds, or the actual content of the page, and it
              will never catch everything. When in doubt, navigate by typing the address yourself.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
