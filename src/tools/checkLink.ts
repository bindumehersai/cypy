/**
 * check_link: a rule-based URL checker the model can call.
 *
 * It only reads the text of the URL. It never opens the link, so it is safe to
 * run on malicious input, and the same URL always gives the same result.
 */

export type RiskLevel = "low" | "medium" | "high" | "invalid";

export interface LinkCheckResult {
  url: string;
  hostname: string | null;
  riskLevel: RiskLevel;
  riskScore: number;
  signals: string[];
  note: string;
}

const NOTE =
  "Checks the text of the URL only. The page was not opened, so a low score does not prove the link is safe.";

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "ow.ly", "cutt.ly", "rb.gy", "shorturl.at",
]);

const RISKY_TLDS = new Set(["zip", "mov", "top", "xyz", "tk", "ml", "ga", "cf", "gq", "click", "icu"]);

// Public suffixes with two labels, so "example.co.in" is read as one domain.
const TWO_PART_SUFFIXES = new Set([
  "co.in", "org.in", "net.in", "gov.in", "ac.in", "bank.in", "co.uk", "org.uk", "gov.uk", "com.au",
]);

const BRANDS: Record<string, string[]> = {
  paypal: ["paypal.com"],
  google: ["google.com", "google.co.in", "google.co.uk"],
  microsoft: ["microsoft.com"],
  apple: ["apple.com"],
  amazon: ["amazon.com", "amazon.in", "amazon.co.uk"],
  netflix: ["netflix.com"],
  facebook: ["facebook.com"],
  instagram: ["instagram.com"],
  whatsapp: ["whatsapp.com"],
  linkedin: ["linkedin.com"],
  paytm: ["paytm.com"],
  phonepe: ["phonepe.com"],
  hdfcbank: ["hdfcbank.com", "hdfc.bank.in"],
  icicibank: ["icicibank.com", "icici.bank.in"],
};

const SENSITIVE_WORDS = /(login|signin|verify|update|secure|account|password|kyc|otp|wallet|refund)/i;

const getRegistrableDomain = (hostname: string): string => {
  const labels = hostname.split(".");
  const size = TWO_PART_SUFFIXES.has(labels.slice(-2).join(".")) ? 3 : 2;
  return labels.slice(-size).join(".");
};

/** Undo common character swaps, such as "paypa1" for "paypal". */
const normalizeLookalikes = (text: string): string =>
  text
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");

const findImpersonatedBrand = (hostname: string, domain: string): string | null => {
  // Split on dots and hyphens and match whole words, so "pineapple" is not "apple".
  const words = hostname.split(/[.-]/);
  for (const [brand, officialDomains] of Object.entries(BRANDS)) {
    if (officialDomains.includes(domain)) return null;
    if (words.some((word) => word === brand || normalizeLookalikes(word) === brand)) return brand;
  }
  return null;
};

const invalid = (url: string, reason: string): LinkCheckResult => ({
  url, hostname: null, riskLevel: "invalid", riskScore: 0, signals: [reason], note: NOTE,
});

export function checkLink(input: string): LinkCheckResult {
  const raw = input.trim();
  if (!raw) return invalid(raw, "No URL was given");

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(raw) && !/^[^/:]+:\d+(\/|$)/.test(raw);
  let parsed: URL;
  try {
    parsed = new URL(hasScheme ? raw : `https://${raw}`);
  } catch {
    return invalid(raw, "Not a valid URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      url: raw, hostname: null, riskLevel: "high", riskScore: 100,
      signals: [`Uses the "${parsed.protocol}" scheme instead of a normal web address`], note: NOTE,
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith("[");
  if (!isIp && !hostname.includes(".")) return invalid(raw, "Not a public web address");

  const domain = isIp ? hostname : getRegistrableDomain(hostname);
  const signals: string[] = [];
  let score = 0;
  const flag = (points: number, reason: string) => {
    score += points;
    signals.push(reason);
  };

  if (parsed.protocol === "http:") flag(20, "Uses http, so the connection is not encrypted");
  if (isIp) flag(50, "Uses a raw IP address instead of a domain name");
  if (parsed.username) flag(60, `Text before "@" hides the real destination, which is ${hostname}`);
  if (hostname.includes("xn--")) flag(40, "Uses encoded international characters, which can imitate other letters");
  if (SHORTENERS.has(domain)) flag(30, "Uses a link shortener that hides the final destination");

  if (!isIp) {
    const brand = findImpersonatedBrand(hostname, domain);
    if (brand) flag(60, `Mentions or imitates "${brand}", but the real domain is ${domain}`);
    const tld = hostname.split(".").pop() ?? "";
    if (RISKY_TLDS.has(tld)) flag(20, `Uses the .${tld} ending, which is common in spam`);
    if (hostname.split(".").length - domain.split(".").length >= 3) {
      flag(20, "Has an unusually long chain of subdomains");
    }
  }

  // Words like "login" are normal on real sites, so they only count next to another signal.
  if (score > 0 && SENSITIVE_WORDS.test(hostname + parsed.pathname + parsed.search)) {
    flag(15, "Mentions a login, account or verification alongside other warning signs");
  }

  const riskScore = Math.min(score, 100);
  const riskLevel: RiskLevel = riskScore >= 50 ? "high" : riskScore >= 20 ? "medium" : "low";
  return { url: raw, hostname, riskLevel, riskScore, signals, note: NOTE };
}

/** Description sent to the model so it knows when and how to call the tool. */
export const checkLinkTool = {
  type: "function",
  function: {
    name: "check_link",
    description:
      "Check a URL for phishing warning signs such as imitated brands, hidden destinations and link shorteners. " +
      "Call it once for every URL the user shares. It does not open the page.",
    parameters: {
      type: "object",
      properties: { url: { type: "string", description: "The URL exactly as the user wrote it" } },
      required: ["url"],
      additionalProperties: false,
    },
  },
} as const;
