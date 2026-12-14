import { redirect } from "next/navigation";

/** Shareable invite links: /join/X7K2P9 drops straight into RogueFire's room. */
export default function JoinPage({ params }) {
  const code = String(params?.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  redirect(code ? `/arcade/roguefire?room=${code}` : "/arcade/roguefire");
}
