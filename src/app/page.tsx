export const runtime = "edge";

import { api, mapApiPost, type ApiCategory, type ApiPost } from "@/lib/api";
import { DEFAULT_IMAGE_FALLBACK } from "@/lib/utils";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroFeaturedSection } from "@/components/home/HeroFeaturedSection";
import { EntertainmentSection } from "@/components/home/EntertainmentSection";
import { CategoryGridSection } from "@/components/home/CategoryGridSection";
import { HomepageViewTracker } from "@/components/article/HomepageViewTracker";
import { ArtistBanner } from "@/components/music/ArtistBanner";
import { MusicForSale } from "@/components/music/MusicForSale";
import { LatestStories } from "@/components/stories/LatestStories";
import { FluidAd } from "@/components/ads/FluidAd";
import { AdSenseInline } from "@/components/ads/AdSenseInline";

const AD_CLS = "px-4 sm:px-6 lg:px-8 mt-6";
function sectionAd(slug: string) {
  switch (slug.toLowerCase()) {
    case "inkuru-nyamukuru": return <FluidAd slot="2220160459" className={AD_CLS} />;
    case "imikino": return <FluidAd slot="2328447993" inArticle className={AD_CLS} />;
    case "imyidagaduro": return <FluidAd slot="1398509708" className={AD_CLS} />;
    case "ikoranabuhanga": return <FluidAd slot="8641952780" className={AD_CLS} />;
    case "ubuzima": return <FluidAd slot="5664435650" inArticle className={AD_CLS} />;
    case "hanze": return <FluidAd slot="5250124803" inArticle className={AD_CLS} />;
    case "akazi": return <AdSenseInline slot="1773914224" className={AD_CLS} />;
    default: return null;
  }
}

// ISR: the homepage is served from the CDN cache and re-generated in the
// background at most once a minute, instead of hitting the backend per visit.
export const revalidate = 60;

// Filter out posts whose coverImage resolves to the fallback (either no
// featuredImage or a broken old WordPress URL that gets replaced).
function hasRealImage(post: { coverImage: string }): boolean {
  return post.coverImage !== DEFAULT_IMAGE_FALLBACK;
}

// Listing cards only need a handful of fields; stripping the rest (body,
// author bio/socials, adConfig, tags, media…) keeps the RSC payload small.
function mapListPost(post: ApiPost) {
  const p = mapApiPost(post);
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    content: "",
    featured: p.featured,
    published: p.published,
    views: p.views,
    publishedAt: p.publishedAt,
    createdAt: p.createdAt,
    category: p.category,
    author: { id: p.author.id, username: p.author.username, name: p.author.name },
    media: [],
    tags: [],
    readTime: p.readTime,
    coverImage: p.coverImage,
    isPremium: p.isPremium,
  };
}

export default async function HomePage() {
  const [featuredPosts, trendingPosts, categories] = await Promise.all([
    api.getFeaturedPosts(15),
    api.getTrendingPosts(8),
    api.getCategories(),
  ]);

  const featured = featuredPosts.map(mapListPost).filter(hasRealImage);
  const popular = trendingPosts.map(mapListPost).filter(hasRealImage);

  const orderedSlugs = [
    "inkuru-nyamukuru",
    "imikino",
    "imyidagaduro",
    "ikoranabuhanga",
    "ubuzima",
    "amatangazo",
    "amakuru",
  ];

  const allCats = categories as ApiCategory[];
  const activeCats = allCats.filter((c) => c.isActive);

  const orderedCategories = orderedSlugs
    .map((slug) => activeCats.find((c) => c.slug.toLowerCase() === slug))
    .filter((c): c is ApiCategory => c !== undefined);

  const remainingCategories = activeCats.filter(
    (c) => !orderedSlugs.includes(c.slug.toLowerCase())
  );

  const allDisplayCategories = [...orderedCategories, ...remainingCategories];

  const categoryPosts = await Promise.all(
    allDisplayCategories.map((cat) => api.getPostsByCategory(cat.slug, 12, 1, allCats))
  );

  // Map and filter out posts whose coverImage is the fallback
  const categoryPostsWithImages = categoryPosts.map((posts) =>
    posts.map(mapListPost).filter(hasRealImage)
  );

  return (
    <>
      <HomepageViewTracker articleId={featured[0]?.id || popular[0]?.id || ""} />
      <Header categories={allCats} />

      <main>
        <HeroFeaturedSection featured={featured} popular={popular} />

        <ArtistBanner />
        <MusicForSale limit={8} />
        <LatestStories limit={8} />

        {allDisplayCategories.map((cat, i) => {
          const posts = categoryPostsWithImages[i];
          if (posts.length === 0) return null;

          if (cat.slug.toLowerCase() === "imyidagaduro") {
            const amatangazoCat = activeCats.find(
              (c) => c.slug.toLowerCase() === "amatangazo"
            );
            const amatangazoIdx = allDisplayCategories.findIndex(
              (c) => c.slug.toLowerCase() === "amatangazo"
            );
            const amatangazoPosts =
              amatangazoIdx >= 0 ? categoryPostsWithImages[amatangazoIdx] : [];

            if (amatangazoCat && amatangazoPosts.length > 0) {
              return (
                <div key={cat.id}>
                  {sectionAd(cat.slug)}
                  <EntertainmentSection
                    entertainment={posts}
                    amatangazo={amatangazoPosts}
                  />
                </div>
              );
            }
          }

          if (cat.slug.toLowerCase() === "amatangazo") {
            const hasEntertainment = activeCats.some(
              (c) => c.slug.toLowerCase() === "imyidagaduro"
            );
            if (hasEntertainment) return null;
          }

          return (
            <div key={cat.id}>
              {sectionAd(cat.slug)}
              <CategoryGridSection
                title={cat.name}
                slug={cat.slug}
                color={cat.color}
                posts={posts}
              />
            </div>
          );
        })}
      </main>

      <Footer />
    </>
  );
}

