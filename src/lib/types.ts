export type Severity = "high" | "medium" | "low" | "info";

/** pass = looks fine, warn = soft signal, fail = strong signal of a problem. */
export type CheckStatus = "pass" | "warn" | "fail";

export interface CheckResult {
  id: string;
  title: string;
  status: CheckStatus;
  /** How much weight this carries in the score when not passing. */
  severity: Severity;
  /** Plain-language explanation, written so a non-expert can act on it. */
  detail: string;
}

export interface UrlAnalysis {
  valid: boolean;
  error: string | null;
  results: CheckResult[];
  score: number;
}
