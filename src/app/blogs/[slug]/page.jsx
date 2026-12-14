import { NotesApp } from "@/components/apps/notes-app";
import { getPost, getPosts, getPostSlugs } from "@/data/blog";
import { DATA } from "@/data/resume";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }) {
  const post = await getPost(params.slug);
  if (!post) return {};

  const { title, summary, publishedAt, image } = post.metadata;
  const images = image ? [{ url: `${DATA.url}${image}` }] : undefined;

  return {
    title,
    description: summary,
    openGraph: {
      title,
      description: summary,
      type: "article",
      publishedTime: publishedAt,
      url: `${DATA.url}/blogs/${post.slug}`,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: summary,
      images,
    },
  };
}

export default async function BlogPost({ params }) {
  const post = await getPost(params.slug);
  if (!post) notFound();

  const { title, summary, publishedAt, image } = post.metadata;

  // The desktop opens the Blogs window with this post selected instead.
  const posts = (await Promise.all(getPostSlugs().map(getPost))).sort(
    (a, b) => new Date(b.metadata.publishedAt) - new Date(a.metadata.publishedAt),
  );

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: title,
            datePublished: publishedAt,
            dateModified: publishedAt,
            description: summary,
            image: image ? `${DATA.url}${image}` : undefined,
            url: `${DATA.url}/blogs/${post.slug}`,
            author: { "@type": "Person", name: DATA.name },
          }),
        }}
      />
      <NotesApp posts={posts} initialSlug={post.slug} />

      <div className="mx-auto max-w-2xl lg:hidden">
        <Link
          href="/blogs"
          aria-label="Back to Blogs"
          className="rise -ml-2 inline-flex size-12 items-center justify-center rounded-full text-ink transition-colors active:bg-white/10"
        >
          <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden>
            <path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
          </svg>
        </Link>

        <h1 className="rise mt-3 text-[30px] font-normal leading-[38px] [animation-delay:60ms] sm:text-[36px] sm:leading-[44px]">
          {title}
        </h1>
        <p className="rise mt-2 text-subhead text-ink-2 [animation-delay:100ms]">
          {formatDate(publishedAt)}
        </p>

        <article
          className="prose prose-invert mt-7 max-w-none prose-headings:font-medium prose-a:text-tint prose-img:rounded-2xl"
          dangerouslySetInnerHTML={{ __html: post.source }}
        />
      </div>
    </>
  );
}
