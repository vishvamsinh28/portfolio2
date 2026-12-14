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

  // The Mac opens the Notes app with this note selected instead.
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
          className="rise inline-flex items-center gap-1.5 rounded-full bg-ink/[0.07] px-3 py-1.5 text-[13px] font-medium text-ink/70 transition-colors hover:bg-ink/[0.12]"
        >
          ‹ Blogs
        </Link>

        <h1 className="rise mt-5 text-[28px] font-bold leading-tight tracking-[-0.03em] [animation-delay:60ms] sm:text-[34px]">
          {title}
        </h1>
        <p className="rise mt-2 font-mono text-[12px] text-ink-2 [animation-delay:100ms]">
          {formatDate(publishedAt)}
        </p>

        <article
          className="prose prose-invert mt-7 max-w-none prose-headings:tracking-[-0.02em] prose-a:text-tint prose-img:rounded-xl"
          dangerouslySetInnerHTML={{ __html: post.source }}
        />
      </div>
    </>
  );
}
