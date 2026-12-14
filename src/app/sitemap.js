import { getPosts } from "@/data/blog";
import { DATA } from "@/data/resume";

/** Every surface has a URL; this is the canonical list of them. */
export default function sitemap() {
  const now = new Date();

  const pages = [
    { path: "", priority: 1 },
    { path: "/projects", priority: 0.9 },
    { path: "/arcade", priority: 0.8 },
    { path: "/arcade/roguefire", priority: 0.6 },
    { path: "/arcade/ludo", priority: 0.6 },
    { path: "/arcade/dodgerun", priority: 0.6 },
    { path: "/arcade/taptap", priority: 0.6 },
    { path: "/blogs", priority: 0.8 },
    { path: "/experience", priority: 0.7 },
    { path: "/mail", priority: 0.5 },
  ].map(({ path, priority }) => ({
    url: `${DATA.url}${path}`,
    lastModified: now,
    priority,
  }));

  const work = DATA.projects.map((project) => ({
    url: `${DATA.url}/work/${project.slug}`,
    lastModified: now,
    priority: 0.7,
  }));

  const posts = getPosts().map((post) => ({
    url: `${DATA.url}/blogs/${post.slug}`,
    lastModified: new Date(post.metadata.publishedAt),
    priority: 0.6,
  }));

  return [...pages, ...work, ...posts];
}
