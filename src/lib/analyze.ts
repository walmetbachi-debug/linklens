import type { CheckResult, CheckStatus, Severity, UrlAnalysis } from "./types";

// --- helpers -----------------------------------------------------------

/** Parse a user-supplied string into a URL object, tolerating missing scheme. */
export function parseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed);
  } catch {
    try {
      return new URL(`https://${trimmed}`);
    } catch {
      return null;
    }
  }
}

function getHostname(url: URL): string {
  return url.hostname.toLowerCase();
}

/** True for any valid IPv4 or bracketed IPv6 hostname, private or public. */
function isIpHostname(host: string): boolean {
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) return ipv4.slice(1).every((octet) => Number(octet) <= 255);
  return host.startsWith("[") && host.endsWith("]");
}

/** True for RFC 1918 / loopback / link-local IPv4, IPv6 equivalents, and localhost. */
function isPrivateHost(host: string): boolean {
  if (host === "localhost" || host.endsWith(".localhost")) return true;

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const octets = host.split(".").map(Number);
    if (octets.some((n) => n > 255)) return false;
    const [a, b] = octets;
    return (
      a === 10 ||
      a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254)
    );
  }

  // Bracketed IPv6: loopback (::1), link-local (fe80::/10), unique local (fc00::/7).
  if (host.startsWith("[") && host.endsWith("]")) {
    const v6 = host.slice(1, -1);
    return (
      v6 === "::1" ||
      /^fe[89ab]/.test(v6) ||
      /^f[cd][0-9a-f]{2}/.test(v6)
    );
  }
  return false;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    count++;
    i = haystack.indexOf(needle, i + 1);
  }
  return count;
}

/** Rough digit ratio across the whole registrable-looking domain part. */
function digitRatio(s: string): number {
  const digits = (s.match(/\d/g) ?? []).length;
  return s.length > 0 ? digits / s.length : 0;
}

// --- individual checks ---------------------------------------------------

/**
 * HTTPS check. Pure string logic — no network request is made, so this
 * reflects what the URL claims, not a live verification.
 */
function checkHttps(raw: string, url: URL): CheckResult {
  const id = "https";
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw.trim());
  const isHttp = hasScheme && url.protocol === "http:";

  if (isHttp) {
    return {
      id,
      title: "HTTPS encryption",
      status: "fail",
      severity: "high",
      detail:
        "This link uses plain HTTP. Anyone between the visitor and the server could read or alter the traffic.",
    };
  }
  if (!hasScheme) {
    return {
      id,
      title: "HTTPS encryption",
      status: "warn",
      severity: "low",
      detail:
        "No protocol was given, so HTTPS was assumed. An attacker could have stripped the scheme to hide an insecure link.",
    };
  }
  return {
    id,
    title: "HTTPS encryption",
    status: "pass",
    severity: "info",
    detail: "The link uses HTTPS, so traffic is encrypted in transit.",
  };
}

function checkCredentials(url: URL): CheckResult {
  const id = "embedded-credentials";
  if (url.username || url.password) {
    return {
      id,
      title: "Embedded credentials",
      status: "fail",
      severity: "high",
      detail:
        "The URL contains a username and/or password before the domain (https://user:pass@example.com). This is a classic trick to make a link look like a trusted site: everything before @ is ignored by the browser, and the real destination is what follows.",
    };
  }
  return {
    id,
    title: "Embedded credentials",
    status: "pass",
    severity: "info",
    detail: "No username or password is embedded in the URL.",
  };
}

function checkIpHost(url: URL): CheckResult {
  const id = "ip-host";
  const host = getHostname(url);

  if (isPrivateHost(host)) {
    return {
      id,
      title: "Private or local IP address",
      status: "warn",
      severity: "low",
      detail:
        'The link points to a private network address (such as 192.168.x.x or "localhost"). These only work inside a home or office network — your router\'s settings page looks like this. A private address in a message is odd, since it cannot be a public website, but it is not automatically malicious.',
    };
  }

  if (isIpHostname(host)) {
    return {
      id,
      title: "IP address as hostname",
      status: "fail",
      severity: "high",
      detail:
        "The link points to a raw public IP address instead of a domain name. Legitimate public websites almost never do this; it is common in phishing kits and malware staging hosts.",
    };
  }
  return {
    id,
    title: "IP address as hostname",
    status: "pass",
    severity: "info",
    detail: "The hostname is a domain name, not a raw IP address.",
  };
}

function checkPunycode(url: URL): CheckResult {
  const id = "punycode";
  const host = getHostname(url);
  const hasPunycodeLabel = host.split(".").some((label) => label.startsWith("xn--"));

  if (hasPunycodeLabel) {
    return {
      id,
      title: "Punycode domain",
      status: "warn",
      severity: "medium",
      detail:
        "Part of the domain uses Punycode (xn--…), an encoding for non-ASCII characters. Attackers abuse it to register look-alike domains (e.g. аpple.com with a Cyrillic а) that are visually almost identical to real ones. Many legitimate international sites use it too, so treat this as a prompt to look carefully.",
    };
  }
  return {
    id,
    title: "Punycode domain",
    status: "pass",
    severity: "info",
    detail: "The domain uses standard ASCII characters only.",
  };
}

function checkSuspiciousPattern(url: URL): CheckResult {
  const id = "suspicious-pattern";
  const host = getHostname(url);
  const pathAndQuery = `${url.pathname}${url.search}${url.hash}`.toLowerCase();

  const brandKeywords = [
    "paypal",
    "apple",
    "icloud",
    "microsoft",
    "office",
    "outlook",
    "google",
    "gmail",
    "amazon",
    "netflix",
    "facebook",
    "instagram",
    "whatsapp",
    "bank",
    "chase",
    "wellsfargo",
    "hsbc",
    "dhl",
    "fedex",
    "ups",
  ];
  const lureKeywords = [
    "login",
    "signin",
    "sign-in",
    "verify",
    "verification",
    "account",
    "secure",
    "security",
    "update",
    "confirm",
    "billing",
    "invoice",
    "payment",
    "recover",
    "unlock",
    "suspended",
    "limited",
    "webscr",
    "authenticate",
  ];

  const brandInHost = brandKeywords.filter((kw) => host.includes(kw));
  const lureInHost = lureKeywords.filter((kw) => host.includes(kw));
  const lureInPath = lureKeywords.filter((kw) => pathAndQuery.includes(kw));
  const lureInPathOnly = lureInPath.filter((kw) => !lureInHost.includes(kw));

  // A brand term is genuine when it IS the registrable domain (paypal.com);
  // it signals impersonation when it appears anywhere else in the hostname,
  // such as a subdomain label (paypal.com.attacker.example) or a compound
  // name (paypal-secure-login.example.com).
  const coreHost = host.replace(/^www\./, "");
  const hostLabels = coreHost.split(".");
  const registrableLabel = hostLabels.length >= 2 ? hostLabels[hostLabels.length - 2] : coreHost;
  const brandOutsideOfficialDomain = brandInHost.filter(
    (kw) => kw !== registrableLabel && !registrableLabel.includes(kw),
  );

  // Grade on combinations rather than single keywords: lure words are common
  // on legitimate sites ("paypal.com/login"), so only density and brand-mixing
  // are treated as strong signals.
  if (brandOutsideOfficialDomain.length > 0 && (lureInHost.length > 0 || lureInPathOnly.length > 0)) {
    return {
      id,
      title: "Suspicious URL patterns",
      status: "fail",
      severity: "high",
      detail: `The domain mentions "${brandOutsideOfficialDomain.join('", "')}" outside an official domain${
        lureInHost.length > 0 ? ` together with "${lureInHost.join('", "')}"` : ""
      }${
        lureInPathOnly.length > 0
          ? `${lureInHost.length > 0 ? " and" : " together with"} the path mentioning "${lureInPathOnly.join('", "')}"`
          : ""
      }. Impersonating a brand while asking for a login or verification is a hallmark of phishing pages.`,
    };
  }
  if (brandOutsideOfficialDomain.length > 0) {
    return {
      id,
      title: "Suspicious URL patterns",
      status: "warn",
      severity: "medium",
      detail: `The domain mentions "${brandOutsideOfficialDomain.join(
        '", "',
      )}" but is not the official domain. Attackers often register look-alike domains containing a trusted brand name.`,
    };
  }
  if (lureInHost.length >= 2) {
    return {
      id,
      title: "Suspicious URL patterns",
      status: "fail",
      severity: "high",
      detail: `The domain itself contains multiple lure keywords ("${lureInHost.join(
        '", "',
      )}"). Legitimate domains rarely need words like "login" or "verify" in the hostname; packing them into a domain name is a common phishing tactic.`,
    };
  }
  if (lureInHost.length === 1 || lureInPathOnly.length >= 2) {
    const hits = lureInHost.length > 0 ? lureInHost : lureInPathOnly;
    return {
      id,
      title: "Suspicious URL patterns",
      status: "warn",
      severity: "medium",
      detail: `The ${lureInHost.length > 0 ? "domain" : "path"} contains "${hits.join(
        '", "',
      )}". On its own this can be perfectly innocent, but phishers lean on words like these.`,
    };
  }
  return {
    id,
    title: "Suspicious URL patterns",
    status: "pass",
    severity: "info",
    detail: "No impersonation or lure keywords were found.",
  };
}

function checkSubdomains(url: URL): CheckResult {
  const id = "excessive-subdomains";
  const host = getHostname(url);
  const labels = host.split(".");
  // Strip a likely registrable suffix: treat the last label as the TLD and the
  // one before it as the domain. This is a heuristic, not the public suffix list.
  const subdomainDepth = Math.max(0, labels.length - 2);

  if (subdomainDepth >= 4) {
    return {
      id,
      title: "Excessive subdomains",
      status: "fail",
      severity: "medium",
      detail: `The hostname has ${subdomainDepth} subdomain levels (${host}). Deep nesting is often used to bury the real domain, e.g. bank.com actually being the end of a longer, unrelated name.`,
    };
  }
  if (subdomainDepth === 3) {
    return {
      id,
      title: "Excessive subdomains",
      status: "warn",
      severity: "low",
      detail: `The hostname uses ${subdomainDepth} subdomain levels. That is unusual for consumer sites and can be a way to push the real domain out of sight.`,
    };
  }
  return {
    id,
    title: "Excessive subdomains",
    status: "pass",
    severity: "info",
    detail: "The hostname uses a normal number of subdomain levels.",
  };
}

function checkLength(raw: string, url: URL): CheckResult {
  const id = "url-length";
  const len = raw.trim().length;

  if (len > 100) {
    return {
      id,
      title: "Unusually long URL",
      status: "warn",
      severity: "low",
      detail: `The URL is ${len} characters long. Long URLs are harder to read, which makes it easier to hide a redirect or a fake domain in the middle. Tracking URLs and shared-drive links are often long too, so this is a soft signal.`,
    };
  }
  return {
    id,
    title: "Unusually long URL",
    status: "pass",
    severity: "info",
    detail: "The URL length is typical.",
  };
}

function checkHomoglyphs(url: URL): CheckResult {
  const id = "special-characters";
  const host = getHostname(url);
  const asciiOnly = /^[\x00-\x7F]*$/.test(host);
  const atSignInFull = url.href.includes("@");
  // An IP address is all digits by definition; digit ratio is meaningless there.
  const isIp = isIpHostname(host) || host === "localhost";
  const digits = digitRatio(host.replace(/^www\./, ""));

  const flags: string[] = [];
  if (!asciiOnly) flags.push("non-ASCII characters in the domain");
  if (atSignInFull) flags.push("an @ sign");
  if (!isIp && digits > 0.4) flags.push("a high proportion of digits");

  if (flags.length >= 2) {
    return {
      id,
      title: "Character trickery",
      status: "warn",
      severity: "medium",
      detail: `The URL shows ${flags.join(" and ")}. Combinations like these are used to sneak look-alike characters past a reader.`,
    };
  }
  if (flags.length === 1) {
    return {
      id,
      title: "Character trickery",
      status: "warn",
      severity: "low",
      detail: `The URL shows ${flags[0]}. Unusual characters or heavy digit use can be a disguise for a look-alike domain.`,
    };
  }
  return {
    id,
    title: "Character trickery",
    status: "pass",
    severity: "info",
    detail: "The domain uses ordinary characters.",
  };
}

function checkHyphens(url: URL): CheckResult {
  const id = "hyphens";
  const host = getHostname(url);
  const core = host.replace(/^www\./, "");
  const hyphenCount = countOccurrences(core, "-");

  if (hyphenCount >= 3) {
    return {
      id,
      title: "Hyphen-heavy domain",
      status: "warn",
      severity: "medium",
      detail: `The hostname contains ${hyphenCount} hyphens ("${core}"). Strings of hyphens are common in fake domains trying to imitate a brand ("secure-paypal-login-…").`,
    };
  }
  return {
    id,
    title: "Hyphen-heavy domain",
    status: "pass",
    severity: "info",
    detail: "The domain name uses hyphens sparingly.",
  };
}

// --- scoring -------------------------------------------------------------

const SEVERITY_WEIGHT: Record<Severity, number> = {
  high: 34,
  medium: 18,
  low: 8,
  info: 0,
};

export function computeScore(results: CheckResult[]): number {
  let penalty = 0;
  for (const r of results) {
    if (r.status === "pass") continue;
    penalty += SEVERITY_WEIGHT[r.severity];
  }
  return Math.max(5, 100 - penalty);
}

// --- entry point -----------------------------------------------------------

export function analyzeUrl(raw: string): UrlAnalysis {
  const url = parseUrl(raw);
  if (!url) {
    return {
      valid: false,
      error: "That does not look like a valid URL. Try something like example.com/page.",
      results: [],
      score: 0,
    };
  }

  const results: CheckResult[] = [
    checkHttps(raw, url),
    checkCredentials(url),
    checkIpHost(url),
    checkPunycode(url),
    checkSuspiciousPattern(url),
    checkSubdomains(url),
    checkLength(raw, url),
    checkHomoglyphs(url),
    checkHyphens(url),
  ];

  return {
    valid: true,
    error: null,
    results,
    score: computeScore(results),
  };
}
