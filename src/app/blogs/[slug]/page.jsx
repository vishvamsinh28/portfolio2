import { NotesApp } from "@/components/apps/notes-app";
import { TopAppBar } from "@/components/os/top-app-bar";
import { getPost, getPosts, getPostSlugs } from "@/data/blog";
import { DATA } from "@/data/resume";
import { formatDate } from "@/lib/utils";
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

      <TopAppBar title={title} backHref="/blogs" backLabel="Back to Blogs" />

      <div className="mx-auto max-w-2xl px-1 pt-10 lg:hidden">
        <h1 className="rise text-[30px] font-normal leading-[38px] [animation-delay:60ms] sm:text-[36px] sm:leading-[44px]">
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
