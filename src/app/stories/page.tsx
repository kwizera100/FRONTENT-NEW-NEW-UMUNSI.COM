import type { Metadata } from "next";
import { StoriesHome } from "@/components/stories/StoriesHome";

export const metadata: Metadata = {
  title: "Michou — The Story Teller | Umunsi Stories",
  description: "Read serialized stories by Michou on Umunsi.com. First episodes are free — unlock the full story with MTN MoMo.",
  openGraph: {
    title: "Michou — The Story Teller | Umunsi Stories",
    description: "Read serialized stories by Michou on Umunsi.com. First episodes are free — unlock the full story with MTN MoMo.",
    url: "https://www.umunsi.com/stories",
    siteName: "Umunsi.com",
    type: "website",
  },
};

export default function StoriesPage() {
  return <StoriesHome />;
}

