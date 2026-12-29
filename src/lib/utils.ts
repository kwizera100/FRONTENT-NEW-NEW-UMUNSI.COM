import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

const MEDIA_ASSET_BASE = "https://api.umunsi.com";
export const DEFAULT_IMAGE_FALLBACK = "https://api.umunsi.com/uploads/media/umunsi-default-cover.jpg";

export function normalizeMediaUrl(url: string | null | undefined) {
  if (!url) return DEFAULT_IMAGE_FALLBACK;

  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_IMAGE_FALLBACK;

  // Handle string "null", "undefined", "NaN" etc
  if (/^(null|undefined|nan|none|empty)$/i.test(trimmed)) return DEFAULT_IMAGE_FALLBACK;

  // Handle full URLs
  if (/^https?:\/\//i.test(trimmed)) {
    // Replace localhost with production API domain
    if (/localhost/i.test(trimmed)) {
      return trimmed.replace(/https?:\/\/localhost[^/]*\//i, `${MEDIA_ASSET_BASE}/`);
    }
    // Upgrade http to https for api.umunsi.com
    if (/^http:\/\/api\.umunsi\.com/i.test(trimmed)) {
      return trimmed.replace(/^http:/i, "https:");
    }
    // Redirect old umunsi.com (non-api) upload URLs to api.umunsi.com
    // Old WordPress URLs like https://umunsi.com/uploads/media/... and
    // https://umunsi.com/wp-content/uploads/... are broken (403/404).
    // The same files exist on api.umunsi.com for /uploads/media/...
    if (/^https?:\/\/(?!api\.)umunsi\.com\/uploads\/media\//i.test(trimmed)) {
      return trimmed.replace(/^https?:\/\/umunsi\.com/i, MEDIA_ASSET_BASE);
    }
    // Old WordPress wp-content URLs: the files still live on the API host —
    // rewrite the domain so the real article images render again.
    if (/^https?:\/\/(?!api\.)umunsi\.com\/wp-content\//i.test(trimmed)) {
      return trimmed.replace(/^https?:\/\/(www\.)?umunsi\.com/i, MEDIA_ASSET_BASE);
    }
    return trimmed;
  }

  // Handle relative paths (e.g. /uploads/...)
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${MEDIA_ASSET_BASE}${normalizedPath}`;
}

export function normalizeArticleMediaUrls(html: string): string {
  if (!html || !html.trim()) return "";

  return html
    .replace(/(src|data-src)=(["'])([^"']+)\2/gi, (_match, attr, quote, value) => {
      return `${attr}=${quote}${normalizeMediaUrl(value)}${quote}`;
    })
    .replace(/(srcset)=(["'])([^"']+)\2/gi, (_match, attr, quote, value) => {
      const normalized = value
        .split(",")
        .map((entry: string) => entry.trim())
        .filter(Boolean)
        .map((entry: string) => {
          const [url, ...rest] = entry.split(/\s+/);
          return `${normalizeMediaUrl(url)}${rest.length ? ` ${rest.join(" ")}` : ""}`;
        })
        .join(", ");

      return `${attr}=${quote}${normalized}${quote}`;
    })
    .replace(/<figure>\s*<figure>/gi, "<figure>")
    .replace(/<\/figure>\s*<\/figure>/gi, "</figure>");
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null) {
  if (!date) return "";
  return new Intl.DateTimeFormat("rw-RW", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function formatTimeAgo(date: string | Date | null) {
  if (!date) return "";
  const now = new Date();
  const then = new Date(date);
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
  if (seconds < 60) return "za noneho";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `iminota ${minutes} zashize`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `amasaha ${hours} yashize`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `iminsi ${days} yashize`;
  return formatDate(date);
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function getYouTubeId(url: string) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function getYouTubeThumb(url: string) {
  const id = getYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/maxresdefault.jpg` : null;
}

export function isValidUrl(url: string) {
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function getLinkDomain(url: string) {
  try {
    const u = new URL(url.trim());
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

export function getLinkFavicon(url: string) {
  try {
    const u = new URL(url.trim());
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`;
  } catch {
    return "";
  }
}

const BLOCK_TAG_RE =/<\s*(?:p|div|h[1-6]|ul|ol|li|blockquote|figure|figcaption|pre|table|thead|tbody|tr|td|th|section|article|header|footer|hr|br|img|iframe|video|audio|source|embed|object|canvas|svg|form|input|button|label|select|textarea|address|fieldset|legend|dl|dt|dd|details|summary|main|nav|aside|picture|noscript)[\s\/>]/i;

const MAX_PLAIN_TEXT_BLOCK = 600;
const SENTENCE_RE = /[^.!?]+[.!?]+/g;

function splitLongBlockIntoParagraphs(text: string): string[] {
  const sentences = text.match(SENTENCE_RE);
  if (!sentences || sentences.length <= 1) return [text];

  const paragraphs: string[] = [];
  const groupSize = 3;
  for (let i = 0; i < sentences.length; i += groupSize) {
    const group = sentences.slice(i, i + groupSize).map((s) => s.trim()).join(" ");
    if (group) paragraphs.push(group);
  }

  // If regex grouping left trailing text, append it to the last paragraph.
  const consumed = paragraphs.join(" ").length;
  if (consumed < text.trim().length) {
    const tail = text.trim().slice(consumed).trim();
    if (tail) {
      if (paragraphs.length > 0) {
        paragraphs[paragraphs.length - 1] += " " + tail;
      } else {
        paragraphs.push(tail);
      }
    }
  }

  return paragraphs.length > 0 ? paragraphs : [text];
}

export function formatArticleHtml(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return "";

  // Normalize div-soup from pasted content: top-level <div> wrappers → <p>
  // so pasted Notes/Word content keeps paragraphing without huge gaps.
  let html = trimmed
    .replace(/<div[^>]*>/gi, "<p>")
    .replace(/<\/div>/gi, "</p>")
    // Strip empty paragraphs and whitespace-only ones
    .replace(/<p[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    // Collapse 3+ consecutive <br> into paragraph break
    .replace(/(<br\s*\/?>\s*){3,}/gi, "</p><p>")
    // Strip inline styles that inject big margins/fonts from Word/Notes
    .replace(/\sstyle="[^"]*"/gi, (m) =>
      /(font-family|margin|padding|text-align|background|color|font-size|line-height)/i.test(m) ? "" : m
    );

  // If the content already contains <p> tags, leave it as-is so
  // existing paragraph formatting is preserved.
  if (/^\s*<\s*p[\s\/>]/i.test(html) || /<\s*p[\s\/>]/i.test(html)) {
    return html;
  }

  // Split by double newlines and wrap each text block in <p> tags.
  // Blocks that are purely embedded HTML (e.g. <figure>...</figure>) are left as-is.
  return html
    .split(/\n\s*\n/)
    .flatMap((block) => {
      const text = block.trim();
      if (!text) return [];
      // Leave standalone HTML blocks (like <figure>, <div>, <iframe>) untouched.
      if (/^\s*</.test(text) && />\s*$/.test(text) && /<\/\w+>/.test(text)) {
        return [text];
      }
      const chunks = text.length > MAX_PLAIN_TEXT_BLOCK ? splitLongBlockIntoParagraphs(text) : [text];
      return chunks.map((chunk) => {
        const withBreaks = chunk.replace(/\n/g, "<br>");
        return `<p>${withBreaks}</p>`;
      });
    })
    .filter(Boolean)
    .join("\n\n");
}
