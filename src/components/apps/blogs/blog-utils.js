/** Plain text of a rendered post, for list snippets and character counts. */
export const plainText = (post) =>
  post.source
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The first image in a post, shown as its note's cover. */
export const coverOf = (post) =>
  post.metadata.image ?? post.source.match(/<img[^>]+src="([^"]+)"/)?.[1] ?? null;

export const shortDate = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(new Date(value).getFullYear() !== new Date().getFullYear() && { year: "numeric" }),
  });
