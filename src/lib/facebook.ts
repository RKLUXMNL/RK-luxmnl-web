const facebookHosts = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "fb.com",
  "www.fb.com",
]);

export type FacebookEmbed = {
  src: string;
  href: string;
  width: number;
  height: number;
};

function isFacebookHost(hostname: string) {
  return facebookHosts.has(hostname.toLowerCase());
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&#38;/g, "&")
    .replace(/&#x26;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'");
}

function parseVideoUrl(value: string | null) {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !isFacebookHost(url.hostname)) return null;
  const path = url.pathname;
  if (
    /\/(videos|reel)\/[^/]+/.test(path) ||
    path === "/watch" ||
    path === "/video.php" ||
    url.searchParams.has("v")
  )
    return url;
  return null;
}

function dimension(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 2000
    ? Math.round(parsed)
    : fallback;
}

function buildEmbed(href: URL, width: number, height: number): FacebookEmbed {
  const src = new URL("https://www.facebook.com/plugins/video.php");
  src.searchParams.set("height", String(height));
  src.searchParams.set("href", href.toString());
  src.searchParams.set("show_text", "false");
  src.searchParams.set("width", String(width));
  return {
    src: src.toString(),
    href: href.toString(),
    width,
    height,
  };
}

export function parseFacebookEmbed(value: string): FacebookEmbed | null {
  const input = value.trim();
  if (!input) return null;
  const srcMatch = input.match(/\bsrc\s*=\s*(["'])(.*?)\1/i);
  const raw = decodeHtmlEntities(srcMatch ? srcMatch[2] : input).trim();
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    !isFacebookHost(url.hostname) ||
    url.pathname !== "/plugins/video.php"
  )
    return null;
  const href = parseVideoUrl(url.searchParams.get("href"));
  if (!href) return null;
  return buildEmbed(
    href,
    dimension(url.searchParams.get("width"), 267),
    dimension(url.searchParams.get("height"), 476),
  );
}

export function facebookEmbedFromInput(value: string) {
  const embed = parseFacebookEmbed(value);
  if (embed) return embed;
  const href = parseVideoUrl(value);
  return href ? buildEmbed(href, 267, 476) : null;
}

export function isFacebookReplayUrl(value: string) {
  const input = value.trim();
  if (!input) return false;
  if (parseVideoUrl(input)) return true;
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || !isFacebookHost(url.hostname)) return false;
    return (
      url.pathname.startsWith("/share/") ||
      url.pathname === "/story.php" ||
      /\/posts\/[^/]+/.test(url.pathname)
    );
  } catch {
    return false;
  }
}
