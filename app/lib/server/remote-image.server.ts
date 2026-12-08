const DOWNLOAD_TIMEOUT_MS = 10 * 1000;
const MAX_REDIRECTS = 3;

/** True for a value that is a web link rather than an uploaded object key. */
export function isRemoteImageUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

function isPrivateIp(address: string) {
  const ip = address.toLowerCase().replace(/^\[|\]$/g, "");

  // IPv6: loopback, unspecified, link-local, unique-local, IPv4-mapped.
  if (ip.includes(":")) {
    return (
      ip === "::1" ||
      ip === "::" ||
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb") ||
      ip.startsWith("fc") ||
      ip.startsWith("fd") ||
      ip.startsWith("::ffff:") ||
      ip.startsWith("64:ff9b:")
    );
  }

  const octets = ip.split(".").map(Number);
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n))) {
    return false; // Not an IPv4 literal.
  }
  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 || // multicast and reserved
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function isPrivateHostname(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    isPrivateIp(host)
  );
}

type Lookup = (
  hostname: string,
  options: { all: true; verbatim: true },
) => Promise<{ address: string }[]>;

let lookupPromise: Promise<Lookup | null> | null = null;

function getLookup() {
  lookupPromise ??= import("node:dns")
    .then((dns) => dns.promises.lookup as unknown as Lookup)
    .catch(() => null);
  return lookupPromise;
}

/**
 * Whether the link may be fetched: http(s) only, and neither the name nor any
 * address it resolves to is private, so a public-looking domain pointing at
 * 127.0.0.1 or the cloud metadata address is refused too.
 */
async function isAllowedUrl(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (isPrivateHostname(url.hostname)) return false;

  const lookup = await getLookup();
  if (!lookup) return true;
  try {
    const addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), {
      all: true,
      verbatim: true,
    });
    return (
      addresses.length > 0 &&
      addresses.every(({ address }) => !isPrivateIp(address))
    );
  } catch {
    return false; // Unresolvable: nothing to fetch.
  }
}

export async function downloadRemoteImage(
  rawUrl: string,
  maxBytes: number,
): Promise<File | null> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  const signal = AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS);

  try {
    let response: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      if (!(await isAllowedUrl(url))) return null;
      response = await fetch(url, {
        redirect: "manual",
        signal,
        // Many image hosts refuse requests that don't name a client.
        headers: {
          Accept: "image/*",
          "User-Agent": "Mozilla/5.0 (compatible; ImageFetcher/1.0)",
        },
      });
      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        url = new URL(location, url);
        continue;
      }
      break;
    }

    if (!response || !response.ok) return null;

    const type = (response.headers.get("content-type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (!type.startsWith("image/")) return null;

    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return null;
    }

    const body = await response.arrayBuffer();
    if (body.byteLength === 0 || body.byteLength > maxBytes) return null;

    const name =
      decodeURIComponent(url.pathname.split("/").pop() ?? "") || "image";
    return new File([body], name, { type });
  } catch {
    return null;
  }
}
