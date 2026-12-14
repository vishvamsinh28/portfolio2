import { MailApp } from "@/components/apps/mail/mail-app";
import { getPosts } from "@/data/blog";
import { buildInbox } from "@/data/mail";

export const metadata = {
  title: "Mail",
  description: "Say hi — a few notes from me, and a compose button that reaches my inbox.",
};

export default function MailPage() {
  const posts = getPosts().map(({ slug, metadata }) => ({ slug, ...metadata }));
  return <MailApp inbox={buildInbox(posts)} />;
}
