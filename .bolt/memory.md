# Project memory

## Product intent & audience

- **LinkLens** — URL Security Inspector: user pastes a URL, gets a transparent security report with a trust score (0–100) plus explanatory cards per check.
- Audience: general users wanting quick, understandable URL risk assessment.
- Frontend-only by design: all analysis is local string heuristics in the browser; no URL is visited or sent anywhere; no backend, no live threat intelligence. UI (report footer) states this limitation explicitly.

## Brand personality & voice

- Professional, trustworthy, transparent — the anti-"black-box" security tool.
- Plain-language explanations: every finding says what was found and why it matters.
- Honest about scope and uncertainty; no overclaiming — especially that a high score is not a safety guarantee.

## Visual design & UX direction

- Dark slate theme with cyan accents; Inter font.
- Security-dashboard layout: prominent URL input bar, animated circular score dial, single-column stack of check cards.
- Responsive-first (phone → desktop); severity communicated via card flags (e.g. "High risk").
- Score dial explicitly labeled "Trust score"; best verdict reads "No local warning signs" with wording that this is based on the link's text alone and not a guarantee.
- History panel sits below the input bar: score badge (color by outcome), link, relative timestamp; tap to re-run instantly; "Clear history" button; small note that data stays in the browser.

## Decisions, constraints & rationale

- **Trust vs risk:** score is a *trust* score (higher = fewer warning signs, not proof of safety). Dial label, verdict text, and footer disclaimer all state this.
- **History feature (first persistence):** stored in browser localStorage, *not* the project's Supabase database — cloud storage would break the core "nothing leaves the browser" promise. Survives reloads/tab close; no cross-device sync. Consequences: keeps 50 most recent, re-inspecting the same link updates its entry instead of duplicating, corrupted saved data is ignored gracefully. Small UI note states local-only storage.
- **Brand impersonation rule (registrable-domain based, not a URL whitelist):** a brand term counts as genuine only when it *is* the registrable domain label (after stripping `www`). So `paypal.com/login` passes, but `paypal.com.attacker.example` or `paypal-secure-login.example.com` are impersonation → alert when combined with lure words. Brand name outside an official domain with *no* lure words → warning (was a fall-through gap).
- **Keyword detection (general rule):** lure keywords (login, verify, account…) searched in hostname *and* path/query. Graded by combination: impersonation + any lure term → alert; ≥2 lure terms in hostname → alert; 1 lure term in hostname or 2 in path → warning; single lure term in path passes. "live" removed from brand list as too generic (`login.live.com`).
- **IP handling:** one shared IP-detection helper used by the IP check, private-range check, and character check so they can't disagree. Private/loopback/link-local ranges → *warning*; only public IPs get the high-severity alert. Valid IPv4/IPv6 hostnames skip the digit-ratio character-trickery check.
- Hyphen check generalized to count across the whole hostname (subdomain hyphen stuffing visible).
- Scoring model: alert −34, warning −18, soft warning −8; any alert flags "High risk" regardless of score.
- Other implemented checks: HTTPS vs HTTP, embedded credentials, punycode, subdomain depth, URL length, non-ASCII/`@`/heavy-digit character trickery.
- Code organization: engine (all detection + scoring) in one file for easy tuning; UI split into input bar, score dial, result cards, history panel.
- Stack: Vite + React + Tailwind, Lucide icons, `@/` alias, Vitest (31 tests; jsdom environment installed for `window`-dependent tests — note TS target lacks `.at()`). Tests, type check, and production build all green.
- No dead code kept; watch for duplication when editing the engine's keyword lists.

## Open questions & assumptions

- Severity weights (34/18/8) are initial; may need tuning.
- Cross-device history sync was explicitly deferred — it would require sending URLs to a server and revisiting the privacy wording; only do so if the user requests it.
- No live reputation/threat checks assumed acceptable until user requests a backend.