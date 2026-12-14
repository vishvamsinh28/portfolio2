import { Desk } from "@/components/apps/desk";
import { NotesApp } from "@/components/apps/notes-app";
import { AppShell } from "@/components/os/app-shell";
import { getPost, getPostSlugs } from "@/data/blog";

export const metadata = {
  title: "Blogs",
  description: "Notes on open source, GSoC, LFX and building things.",
};

export default async function BlogsPage() {
  // The desktop Blogs window shows articles in place, so every post ships with
  // its rendered body; the phone grid only reads the metadata.
  const posts = (await Promise.all(getPostSlugs().map(getPost))).sort(
    (a, b) => new Date(b.metadata.publishedAt) - new Date(a.metadata.publishedAt),
  );

  return (
    <AppShell title="Blogs" subtitle="Guides from the programs I went through.">
      <Desk posts={posts} />
      <NotesApp posts={posts} />
    </AppShell>
  );
}
