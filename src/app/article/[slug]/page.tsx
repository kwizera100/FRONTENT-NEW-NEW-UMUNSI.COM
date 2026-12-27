export const runtime = "edge";

import { api, mapApiPost, type ApiCategory } from "@/lib/api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArticleCard } from "@/components/home/ArticleCard";
import { SmartImage } from "@/components/home/SmartImage";
import { ShareBar } from "@/components/article/ShareBar";
import { ArticleContent } from "@/components/article/ArticleContent";
import { ArticleViewTracker } from "@/components/article/ArticleViewTracker";
import { AuthorCard } from "@/components/article/AuthorCard";
import { AuthorAvatar } from "@/components/article/AuthorAvatar";
import { SponsorBanner } from "@/components/article/SponsorBanner";
import { ArticlePaywall } from "@/components/article/ArticlePaywall";
import { CommentSection } from "@/components/article/CommentSection";
import { InFeedAd } from "@/components/ads/InFeedAd";
import { MultiplexAd } from "@/components/ads/MultiplexAd";
import { ArtistBanner } from "@/components/music/ArtistBanner";
import { formatDate, formatTimeAgo, normalizeMediaUrl } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;
export const dynamicParams = true;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "https://www.umunsi.com";

type Props = { params: { slug: string }; searchParams?: { accessRef?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await api.getPostBySlug(params.slug);
  if (!post) {
    return {
      title: "Article not found | Umunsi.com",
    };
  }

  const mapped = mapApiPost(post);
  const ogImage = mapped.coverImage;
  const description = mapped.excerpt || post.title;
  const url = `${SITE_URL}/article/${post.slug}`;

  return {
    title: post.title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      locale: "rw_RW",
      url,
      title: post.title,
      description,
      siteName: "Umunsi.com",
      publishedTime: mapped.publishedAt,
      authors: [mapped.author.name],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@umunsi",
      title: post.title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ArticlePage({ params, searchParams }: Props) {
  // Retry the post fetch once on failure to avoid caching a 404 from a transient API error
  const accessRef = searchParams?.accessRef;
  let post = null;
  for (let attempt = 0; attempt < 2 && !post; attempt++) {
    post = await api.getPostBySlug(params.slug, accessRef);
  }

  const [allCategories, trendingPosts, latestAll] = await Promise.all([
    api.getCategories(),
    api.getTrendingPosts(8),
    api.getLatestPosts(12),
  ]);

  const categories = allCategories as ApiCategory[];

  if (!post) notFound();

  const latestPosts = await api.getPostsByCategory(post.category?.slug || "", 8, 1, categories);

  const mappedPost = mapApiPost(post);
  const coverImage = mappedPost.coverImage;
  const publishedDate = mappedPost.publishedAt;

  const rawAuthor = post.authorId ? await api.getUserById(post.authorId) : null;
  const author = rawAuthor
    ? {
        ...mappedPost.author,
        id: rawAuthor.id || mappedPost.author.id,
        username: rawAuthor.username || mappedPost.author.username,
        name: [rawAuthor.firstName, rawAuthor.lastName].filter(Boolean).join(" ") || rawAuthor.username || mappedPost.author.name,
        avatar: rawAuthor.avatar ? normalizeMediaUrl(rawAuthor.avatar) : null,
        bio: rawAuthor.bio || mappedPost.author.bio,
        socialLinks: rawAuthor.socialLinks
          ? (typeof rawAuthor.socialLinks === "string" ? JSON.parse(rawAuthor.socialLinks) : rawAuthor.socialLinks)
          : mappedPost.author.socialLinks,
        profileColor: rawAuthor.profileColor || mappedPost.author.profileColor,
        coverImage: normalizeMediaUrl(rawAuthor.coverImage),
      }
    : mappedPost.author;

  const authorName = author.name;
  const authorSlug = author.username || author.id;
  const hasAuthorSlug = Boolean(authorSlug);

  const related = latestPosts
    .filter((p) => p.id !== post.id)
    .slice(0, 6)
    .map(mapApiPost);

  const popular = trendingPosts.map(mapApiPost);

  const moreArticles = latestAll
    .filter((p) => p.id !== post.id && !related.some((r) => r.id === p.id))
    .slice(0, 6)
    .map(mapApiPost);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: mappedPost.excerpt || post.title,
    image: [coverImage],
    datePublished: mappedPost.publishedAt,
    dateModified: (post as any).updatedAt || mappedPost.publishedAt,
    author: [{ "@type": "Person", name: authorName, url: `${SITE_URL}/author/${authorSlug}` }],
    publisher: {
      "@type": "Organization",
      name: "Umunsi.com",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/images/umunsi-logo.jpg` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/article/${post.slug}` },
  };

  return (
    <>
      <ArticleViewTracker articleId={post.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header categories={categories} />

      <div className="relative bg-gray-900">
        <div className="absolute inset-0 overflow-hidden">
          <SmartImage src={coverImage} alt={post.title} fill priority sizes="100vw" className="object-cover object-top opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/80 to-gray-900/40" />
        </div>
        <div className="relative px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-24">
          <div className="max-w-3xl">
            <Link
              href={`/category/${post.category?.slug || ""}`}
              className="inline-flex items-center px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold text-white mb-4 sm:mb-6"
              style={{ backgroundColor: post.category?.color || "#e5b60d" }}
            >
              {post.category?.name || ""}
            </Link>
            <h1 className="text-2xl sm:text-3xl lg:text-5xl font-black text-white text-balance leading-tight mb-4 sm:mb-6 font-display">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-white/70 text-xs sm:text-sm">
              <span className="font-bold text-white text-sm sm:text-base">{authorName}</span>
              {author.socialLinks?.studentProfile && (
                <a
                  href={author.socialLinks.studentProfile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center"
                  title="Student profile"
                >
                  <img src="/images/student-umunsi-logo.png" alt="Student" className="h-5 w-5 object-contain" />
                </a>
              )}
              {author.socialLinks?.writerProfile && (
                <a
                  href={author.socialLinks.writerProfile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center"
                  title="Writer profile"
                >
                  <img src="/images/umunsimedia-logo.jpg" alt="Writer" className="h-5 w-5 object-contain" />
                </a>
              )}
              {post.coAuthors && Array.isArray(post.coAuthors) && post.coAuthors.map((coAuthor: string, idx: number) => (
                <span key={idx} className="font-bold text-white text-sm sm:text-base">
                  &middot; {coAuthor}
                </span>
              ))}
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />{formatDate(publishedDate)}</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />{mappedPost.readTime} min gusoma</span>
            </div>
          </div>
        </div>
      </div>

      <article className="py-8 lg:py-16">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-14">
            <div className="lg:col-span-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl sm:rounded-2xl mb-6 sm:mb-8">
                <SmartImage src={coverImage} alt={post.title} fill sizes="(max-width: 1024px) 100vw, 66vw" className="object-cover object-top" />
              </div>

              <InFeedAd adConfig={(mappedPost as any).adConfig} isPremium={(mappedPost as any).isPremium} className="mb-6 sm:mb-8" />

              <ShareBar title={post.title} slug={post.slug} />

              {mappedPost.excerpt && mappedPost.excerpt !== post.title && (
                <p className="text-lg sm:text-xl text-gray-800 leading-8 mb-6 sm:mb-8 font-bold italic">
                  {mappedPost.excerpt}
                </p>
              )}

              <ArticleContent html={mappedPost.content || ""} isPremium={(mappedPost as any).isPremium} adConfig={(mappedPost as any).adConfig} postId={post.id} />

              <MultiplexAd adConfig={(mappedPost as any).adConfig} isPremium={(mappedPost as any).isPremium} className="my-8" />

              <ArticlePaywall postId={post.id} postTitle={post.title} postSlug={post.slug} articlePayment={(mappedPost as any).articlePayment} adConfig={(mappedPost as any).adConfig} isPremium={(mappedPost as any).isPremium} isLocked={(mappedPost as any).isLocked} />

              <SponsorBanner adConfig={(mappedPost as any).adConfig} isPremium={(mappedPost as any).isPremium} />

              <CommentSection postId={post.id} postTitle={post.title} />

              <AuthorCard author={author} />
            </div>

            <aside className="space-y-6">
              <div className="hidden lg:block bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <Link href={`/author/${author.username || author.id}`} className="shrink-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden">
                      <AuthorAvatar
                        src={author.avatar}
                        name={authorName}
                        color={author.profileColor || "#e5b60d"}
                        className="w-full h-full rounded-full"
                        textClassName="text-lg sm:text-xl"
                      />
                    </div>
                  </Link>
                  <div className="min-w-0">
                    <Link href={`/author/${author.username || author.id}`}>
                      <h3 className="font-bold text-gray-900 truncate transition-colors" style={{ color: author.profileColor }}>{authorName}</h3>
                    </Link>
                    <p className="text-sm" style={{ color: author.profileColor || "#9ca3af" }}>Author</p>
                  </div>
                </div>
                {post.coAuthors && Array.isArray(post.coAuthors) && post.coAuthors.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">Co-Authors</p>
                    <div className="space-y-2">
                      {post.coAuthors.map((coAuthor: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                            {coAuthor.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm font-semibold text-gray-700 truncate">{coAuthor}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 lg:sticky lg:top-24">
                <h3 className="text-base sm:text-lg font-black text-gray-900 mb-4 sm:mb-5 font-display">Inkuru zizwi cyane</h3>
                <div className="space-y-1">
                  {popular.map((p, i) => (
                    <Link key={p.id} href={`/article/${p.slug}`} className="group flex gap-3 items-start py-3 border-b border-gray-50 last:border-0">
                      <span className="text-2xl font-black text-[#e5b60d]/30 group-hover:text-[#e5b60d] transition-colors leading-none w-7 shrink-0">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-gray-800 group-hover:text-[#e5b60d] transition-colors line-clamp-2">{p.title}</h4>
                        <span className="text-xs text-gray-400 mt-1 block">{formatTimeAgo(p.publishedAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </article>

      <ArtistBanner />

      {related.length > 0 && (
        <section className="py-10 lg:py-14 bg-gray-50/50">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <span className="w-1.5 h-8 rounded-full bg-[#e5b60d]" />
              <h2 className="text-2xl lg:text-3xl font-black text-gray-900 font-display">Inkuru zerekeye</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {related.map((p) => (
                <ArticleCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {moreArticles.length > 0 && (
        <section className="py-10 lg:py-14">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <span className="w-1.5 h-8 rounded-full bg-[#e5b60d]" />
              <h2 className="text-2xl lg:text-3xl font-black text-gray-900 font-display">Inkuru zishyashya</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {moreArticles.map((p) => (
                <ArticleCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </>
  );
}
