import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import type { CheckResult } from "@/lib/types";

const STATUS_STYLES = {
  pass: {
    icon: CheckCircle2,
    iconColor: "text-emerald-400",
    border: "border-emerald-400/20",
    badge: "bg-emerald-400/10 text-emerald-300",
  },
  warn: {
    icon: AlertTriangle,
    iconColor: "text-amber-400",
    border: "border-amber-400/25",
    badge: "bg-amber-400/10 text-amber-300",
  },
  fail: {
    icon: XCircle,
    iconColor: "text-red-400",
    border: "border-red-400/30",
    badge: "bg-red-400/10 text-red-300",
  },
} as const;

const STATUS_LABEL: Record<CheckResult["status"], string> = {
  pass: "Passed",
  warn: "Warning",
  fail: "Alert",
};

export function CheckCard({ result }: { result: CheckResult }) {
  const style = STATUS_STYLES[result.status];
  const Icon = style.icon;

  return (
    <div
      className={`rounded-xl border bg-white/[0.03] p-4 transition-colors hover:bg-white/[0.05] ${style.border}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium text-white">{result.title}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
              {STATUS_LABEL[result.status]}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{result.detail}</p>
        </div>
      </div>
    </div>
  );
}
