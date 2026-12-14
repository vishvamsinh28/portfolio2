import { Mukta_Vaani, Yatra_One } from "next/font/google";

/**
 * Two faces, both self-hosted at build: Yatra One's brush strokes for
 * the Latin display text, Mukta Vaani for body copy and for the Gujarati
 * script — the title, the numerals on the kodi readout.
 */
export const display = Yatra_One({
  weight: "400",
  subsets: ["latin", "devanagari"],
  display: "swap",
});

export const body = Mukta_Vaani({
  weight: ["400", "600", "700"],
  subsets: ["gujarati", "latin"],
  display: "swap",
});
