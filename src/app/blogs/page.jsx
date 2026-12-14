import { KeepNotes } from "@/components/apps/blogs/keep";
import { Notepad } from "@/components/apps/blogs/notepad";
import { getPost, getPostSlugs } from "@/data/blog";

export const metadata = {
  title: "Blogs",
  description: "Notes on open source, GSoC, LFX and building things.",
};

export default async function BlogsPage() {
  // The desktop Blogs window shows articles in place, so every post ships with
  // its rendered body; the phone's notes show a snippet of it.
  const posts = (await Promise.all(getPostSlugs().map(getPost))).sort(
    (a, b) => new Date(b.metadata.publishedAt) - new Date(a.metadata.publishedAt),
  );

  return (
    <>
      <KeepNotes posts={posts} />
      <Notepad posts={posts} />
    </>
  );
}
