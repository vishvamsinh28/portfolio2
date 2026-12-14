import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const CONTENT_DIR = path.join(process.cwd(), "content");

const markdownToHtml = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  // https://rehype-pretty.pages.dev/#usage
  .use(rehypePrettyCode, {
    theme: { light: "min-light", dark: "min-dark" },
    keepBackground: false,
  })
  .use(rehypeStringify);

function readPost(slug) {
  const filePath = path.join(CONTENT_DIR, `${slug}.mdx`);
  return fs.existsSync(filePath)
    ? matter(fs.readFileSync(filePath, "utf-8"))
    : null;
}

export function getPostSlugs() {
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => path.extname(file) === ".mdx")
    .map((file) => path.basename(file, ".mdx"));
}

/** Frontmatter only, newest first — enough to render the blog index. */
export function getPosts() {
  return getPostSlugs()
    .map((slug) => ({ slug, metadata: readPost(slug).data }))
    .sort(
      (a, b) =>
        new Date(b.metadata.publishedAt) - new Date(a.metadata.publishedAt)
    );
}

/** Frontmatter plus the rendered HTML body. Null when the slug has no file. */
export async function getPost(slug) {
  const file = readPost(slug);
  if (!file) return null;

  const html = await markdownToHtml.process(file.content);
  // Markdown images render as plain <img>; keep them off the critical path.
  const source = String(html).replace(
    /<img /g,
    '<img loading="lazy" decoding="async" ',
  );
  return { slug, metadata: file.data, source };
}
