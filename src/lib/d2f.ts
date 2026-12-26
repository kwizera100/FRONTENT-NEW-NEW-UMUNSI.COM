"use client";

export const ARTIST_TOKEN_KEY = "umunsi_artist_token";
export const ADMIN_TOKEN_KEY = "umunsi_admin_token";

export interface D2fArtist {
  id: string;
  stageName: string;
  slug: string;
  bio: string;
  photoUrl: string;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  hasPin: boolean;
  email?: string;
  unlocks?: number;
  gross?: number;
  net?: number;
}

export interface D2fRelease {
  id: string;
  title: string;
  slug: string;
  description: string;
  mediaType: "AUDIO" | "VIDEO";
  releaseKind?: "SINGLE" | "EP" | "ALBUM";
  trackCount?: number;
  tracks?: { id: string; title: string; position?: number }[];
  coverUrl: string;
  priceRwf: number;
  presaleEndsAt: string;
  externalUrl: string;
  available: boolean;
  status?: string;
  artistName?: string;
  path?: string;
  unlocks?: number;
  gross?: number;
}

export const rwf = (n: number) => `${Number(n || 0).toLocaleString("en-US")} RWF`;

export const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

export class D2fError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function d2fFetch<T = any>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT"; body?: unknown; token?: string | null } = {}
): Promise<T> {
  const res = await fetch(`/api/d2f${path}`, {
    method: options.method || "GET",
    headers: {
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new D2fError(data.error || data.message || "Request failed. Please try again.", res.status, data.code);
  }
  return data as T;
}

// Uploads a file in small chunks (large videos would otherwise be rejected by
// the proxy body limit). Images resolve to a public URL; audio and video
// resolve to an upload id that is attached to a release.
export async function d2fUpload(
  file: File,
  kind: "image" | "audio" | "video",
  token: string,
  onProgress?: (percent: number) => void
): Promise<{ url?: string; uploadId?: string }> {
  const start = await d2fFetch<{ uploadId: string; chunkSize: number }>("/uploads", {
    method: "POST",
    token,
    body: { kind, size: file.size },
  });

  const total = Math.ceil(file.size / start.chunkSize);
  for (let index = 0; index < total; index++) {
    const chunk = file.slice(index * start.chunkSize, (index + 1) * start.chunkSize);
    const res = await fetch(`/api/d2f/uploads/${start.uploadId}/chunk?index=${index}`, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream", Authorization: `Bearer ${token}` },
      body: chunk,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new D2fError(data.error || "Upload failed. Check your connection and try again.", res.status, data.code);
    }
    onProgress?.(Math.round(((index + 1) / total) * 100));
  }

  return d2fFetch(`/uploads/${start.uploadId}/complete`, { method: "POST", token, body: {} });
}
