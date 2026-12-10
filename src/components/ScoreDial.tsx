import { ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";

interface ScoreDialProps {
  score: number;
  failCount: number;
  warnCount: number;
  passCount: number;
}

function verdictFor(score: number, failCount: number): { label: string; blurb: string } {
  if (failCount > 0) {
    return {
      label: "High risk",
      blurb: "Strong warning signs were found. Be very careful with this link — do not enter personal details.",
    };
  }
  if (score >= 85) {
    return {
      label: "No local warning signs",
      blurb:
        "Every local check passed. This is a trust score based on the link's text alone — it is not a guarantee the site is safe, since this scan cannot see the page itself, its owner, or any threat lists.",
    };
  }
  if (score >= 60) {
    return {
      label: "Caution",
      blurb: "Some soft warning signs were found. Look at the details below before trusting the link.",
    };
  }
  return {
    label: "Suspicious",
    blurb: "Multiple warning signs were found. Treat this link as untrusted.",
  };
}

export function ScoreDial({ score, failCount, warnCount, passCount }: ScoreDialProps) {
  const { label, blurb } = verdictFor(score, failCount);
  const danger = failCount > 0;
  const Icon = danger ? ShieldAlert : score >= 85 ? ShieldCheck : ShieldQuestion;

  const ringColor =
    danger
      ? "text-red-400"
      : score >= 85
        ? "text-emerald-400"
        : score >= 60
          ? "text-amber-400"
          : "text-orange-400";

  // SVG circle progress: circumference of r=52 is ~326.7
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;

  const counts = [
    { label: "Passed", value: passCount, dot: "bg-emerald-400" },
    { label: "Warnings", value: warnCount, dot: "bg-amber-400" },
    { label: "Alerts", value: failCount, dot: "bg-red-400" },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-10">
        <div className="relative h-36 w-36 shrink-0" role="img" aria-label={`Trust score ${score} out of 100`}>
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="8" className="text-white/10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={`${ringColor} transition-all duration-700 ease-out`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-semibold tabular-nums text-white">{score}</span>
            <span className="text-xs uppercase tracking-widest text-slate-400">trust score</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <Icon className={`h-6 w-6 ${ringColor}`} aria-hidden="true" />
            <h2 className="text-xl font-semibold text-white sm:text-2xl">{label}</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{blurb}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 sm:justify-start">
            {counts.map((c) => (
              <div key={c.label} className="flex items-center gap-1.5 text-sm text-slate-300">
                <span className={`h-2 w-2 rounded-full ${c.dot}`} aria-hidden="true" />
                <span className="tabular-nums font-medium text-white">{c.value}</span>
                <span>{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
