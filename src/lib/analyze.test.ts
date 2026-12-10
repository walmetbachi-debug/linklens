import { describe, it, expect } from "vitest";
import { analyzeUrl, parseUrl } from "./analyze";

function statuses(raw: string) {
  const a = analyzeUrl(raw);
  expect(a.valid).toBe(true);
  const map = new Map(a.results.map((r) => [r.id, r.status]));
  return map;
}

function statusOf(raw: string, id: string) {
  return statuses(raw).get(id);
}

describe("parseUrl", () => {
  it("parses full URLs, bare hostnames, and rejects garbage", () => {
    expect(parseUrl("https://example.com/x")?.hostname).toBe("example.com");
    expect(parseUrl("example.com/x")?.hostname).toBe("example.com");
    expect(parseUrl("not a url")).toBeNull();
    expect(parseUrl("")).toBeNull();
  });
});

describe("suspicious keywords in the hostname", () => {
  it("alerts when the domain packs multiple lure words", () => {
    expect(statusOf("https://login-verify.example.com", "suspicious-pattern")).toBe("fail");
  });

  it("alerts on a brand term in the domain with a lure word", () => {
    expect(statusOf("https://paypal.account-verify.ru/confirm", "suspicious-pattern")).toBe("fail");
  });

  it("warns on a single lure word in the domain", () => {
    expect(statusOf("https://verify.example.net", "suspicious-pattern")).toBe("warn");
  });

  it("stays a pass for a lure word in the path of a clean domain", () => {
    expect(statusOf("https://example.com/login", "suspicious-pattern")).toBe("pass");
  });

  it("does not flag the official brand domain with a lure path", () => {
    expect(statusOf("https://paypal.com/login", "suspicious-pattern")).toBe("pass");
  });

  it("alerts when the brand name is a subdomain of another domain", () => {
    expect(statusOf("https://paypal.com.attacker.example/login", "suspicious-pattern")).toBe("fail");
  });

  it("alerts on a compound domain containing the brand and lure words", () => {
    expect(statusOf("https://paypal-secure-login.example.com", "suspicious-pattern")).toBe("fail");
  });

  it("warns when a brand name appears outside an official domain", () => {
    expect(statusOf("https://paypal.phishing-example.ru", "suspicious-pattern")).toBe("warn");
  });

  it("treats the brand as genuine on its own subdomains", () => {
    expect(statusOf("https://www.paypal.com/signin", "suspicious-pattern")).toBe("pass");
  });

  it("stays a pass for a normal domain and path", () => {
    expect(statusOf("https://example.com/blog/hello-world", "suspicious-pattern")).toBe("pass");
  });
});

describe("IP address hostnames", () => {
  it("alerts on a public IP", () => {
    expect(statusOf("http://93.184.216.34/login", "ip-host")).toBe("fail");
  });

  it("warns (not alerts) on private-range IPv4 addresses", () => {
    expect(statusOf("http://192.168.1.1", "ip-host")).toBe("warn");
    expect(statusOf("http://10.0.0.5", "ip-host")).toBe("warn");
    expect(statusOf("http://172.16.0.1", "ip-host")).toBe("warn");
    expect(statusOf("http://127.0.0.1", "ip-host")).toBe("warn");
  });

  it("warns on localhost and link-local addresses", () => {
    expect(statusOf("http://localhost:8080", "ip-host")).toBe("warn");
    expect(statusOf("http://169.254.1.1", "ip-host")).toBe("warn");
  });

  it("treats non-private dotted strings as domains", () => {
    // 999 is out of range for an octet, so this is a hostname, not an IP.
    expect(statusOf("http://999.1.1.1", "ip-host")).not.toBe("fail");
  });

  it("does not flag digit proportion on IP-address hosts", () => {
    expect(statusOf("http://8.8.8.8", "special-characters")).toBe("pass");
    expect(statusOf("http://192.168.1.1", "special-characters")).toBe("pass");
  });

  it("keeps the public-IP alert and HTTP alert alongside that fix", () => {
    expect(statusOf("http://8.8.8.8", "ip-host")).toBe("fail");
    expect(statusOf("http://8.8.8.8", "https")).toBe("fail");
  });
});

describe("normal domains score cleanly", () => {
  it("gives a top score with every check passing", () => {
    const a = analyzeUrl("https://www.wikipedia.org/article/links");
    expect(a.valid).toBe(true);
    expect(a.score).toBe(100);
    expect(a.results.every((r) => r.status === "pass")).toBe(true);
  });

  it("never reports a perfect score when any warning exists", () => {
    const a = analyzeUrl("http://example.com");
    expect(a.score).toBeLessThan(100);
  });
});

describe("other heuristics still behave", () => {
  it("alerts on plain HTTP", () => {
    expect(statusOf("http://example.com", "https")).toBe("fail");
  });

  it("alerts on embedded credentials", () => {
    expect(statusOf("https://user:pass@example.com", "embedded-credentials")).toBe("fail");
  });

  it("warns on punycode domains", () => {
    expect(statusOf("https://xn--pple-43d.com", "punycode")).toBe("warn");
  });

  it("alerts on extreme subdomain depth", () => {
    expect(statusOf("https://a.b.c.d.example.com", "excessive-subdomains")).toBe("fail");
  });

  it("flags overly long URLs", () => {
    const long = `https://example.com/${"x".repeat(120)}`;
    expect(statusOf(long, "url-length")).toBe("warn");
  });

  it("returns an invalid analysis for garbage input", () => {
    const a = analyzeUrl("not a url");
    expect(a.valid).toBe(false);
    expect(a.error).toBeTruthy();
  });
});
