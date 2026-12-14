"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A Material snackbar: one short line at the bottom of the screen that
 * clears itself. `useSnackbar()` returns the element to render and `show`.
 */
export function useSnackbar() {
  const [message, setMessage] = useState(null); // { text, id }
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (text) => {
    clearTimeout(timer.current);
    setMessage({ text, id: Date.now() });
    timer.current = setTimeout(() => setMessage(null), 2600);
  };

  const node = message && (
    <div
      key={message.id}
      role="status"
      className="flyout-in fixed inset-x-4 bottom-24 z-[46] mx-auto max-w-sm rounded bg-[#e2e2e9] px-4 py-3.5 text-subhead text-[#2f3036] shadow-[0_4px_12px_rgba(0,0,0,.4)]"
    >
      {message.text}
    </div>
  );

  return [node, show];
}

/**
 * Share a page the way the platform does: the system share sheet where
 * there is one, otherwise copy the link and say so.
 */
export async function sharePage({ title, path }, show) {
  const url = new URL(path, location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    show("Link copied");
  } catch {
    show("Couldn't copy the link");
  }
}
