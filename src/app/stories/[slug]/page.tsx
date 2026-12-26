import type { Metadata } from "next";
import { StoryDetail } from "@/components/stories/StoryDetail";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.umunsi.com/api";

async function getStory(slug: string) {
  try {
    const res = await fetch(`${API}/stories/public/story/${encodeURIComponent(slug)}`, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      cache: "no-store",
    });
    const d = await res.json();
    return d.story || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const story = await getStory(params.slug);
  if (!story) return { title: "Story | Umunsi Stories" };
  const description = story.description || `Read "${story.title}" by ${story.writer || "Michou"} on Umunsi Stories.`;
  return {
    title: `${story.title} — by ${story.writer || "Michou"} | Umunsi Stories`,
    description,
    openGraph: {
      title: story.title,
      description,
      url: `https://www.umunsi.com/stories/${story.slug}`,
      siteName: "Umunsi.com",
      type: "article",
      ...(story.coverImage
        ? {
            images: [
              {
                url: story.coverImage,
                secureUrl: story.coverImage,
                type: "image/jpeg",
                width: 1200,
                height: 630,
                alt: story.title,
              },
            ],
          }
        : {}),
    },
  };
}

export default function StoryPage({ params }: { params: { slug: string } }) {
  return <StoryDetail slug={params.slug} />;
}

