import { KeepNote } from "@/components/apps/blogs/keep";
import { Notepad } from "@/components/apps/blogs/notepad";
import { getPost, getPosts, getPostSlugs } from "@/data/blog";
import { DATA } from "@/data/resume";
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
      <Notepad posts={posts} initialSlug={post.slug} />
      <KeepNote post={post} />
    </>
  );
}
