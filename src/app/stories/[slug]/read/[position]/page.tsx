import { EpisodeReader } from "@/components/stories/EpisodeReader";

export default function EpisodePage({ params }: { params: { slug: string; position: string } }) {
  const position = parseInt(params.position, 10);
  return <EpisodeReader slug={params.slug} position={Number.isInteger(position) ? position : 1} />;
}

