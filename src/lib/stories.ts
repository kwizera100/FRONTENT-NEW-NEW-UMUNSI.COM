"use client";

export interface StoryEpisode {
  id: string;
  position: number;
  title: string;
  isFree: boolean;
  body?: string;
}

export interface Story {
  id: string;
  slug: string;
  title: string;
  writer: string;
  place: string;
  description: string;
  coverImage: string;
  priceRwf: number;
  published: boolean;
  episodeCount: number;
  episodes?: StoryEpisode[];
  unlocks?: number;
  gross?: number;
  createdAt?: string;
}

export const storyTokenKey = (storyId: string) => `umunsi_story_token_${storyId}`;
export const storyReceiptKey = (storyId: string) => `umunsi_story_receipt_${storyId}`;

export class StoriesError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function storiesFetch<T = any>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; token?: string | null } = {}
): Promise<T> {
  const res = await fetch(`/api/stories${path}`, {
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
    throw new StoriesError(data.error || data.message || "Request failed. Please try again.", res.status, data.code);
  }
  return data as T;
}

