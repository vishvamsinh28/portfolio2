const { fontFamily } = require("tailwindcss/defaultTheme");

/** @type {import("tailwindcss").Config} */
const config = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./app/**/*.{js,jsx}",
    "./src/**/*.{js,jsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        // Real SF Pro on Apple devices, Inter as the closest stand-in elsewhere.
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "SF Pro Text",
          "var(--font-inter)",
          ...fontFamily.sans,
        ],
        mono: ["ui-monospace", "SFMono-Regular", "SF Mono", "Menlo", ...fontFamily.mono],
      },
      fontSize: {
        large: ["34px", { lineHeight: "41px", letterSpacing: "0.374px", fontWeight: "700" }],
        title1: ["28px", { lineHeight: "34px", letterSpacing: "0.364px", fontWeight: "700" }],
        title2: ["22px", { lineHeight: "28px", letterSpacing: "0.352px", fontWeight: "700" }],
        title3: ["20px", { lineHeight: "25px", letterSpacing: "0.38px", fontWeight: "600" }],
        headline: ["17px", { lineHeight: "22px", letterSpacing: "-0.408px", fontWeight: "600" }],
        body: ["17px", { lineHeight: "24px", letterSpacing: "-0.408px" }],
        callout: ["16px", { lineHeight: "22px", letterSpacing: "-0.32px" }],
        subhead: ["15px", { lineHeight: "20px", letterSpacing: "-0.24px" }],
        foot: ["13px", { lineHeight: "18px", letterSpacing: "-0.078px" }],
        cap1: ["12px", { lineHeight: "16px" }],
        cap2: ["11px", { lineHeight: "13px" }],
      },
      colors: {
        paper: "hsl(var(--paper))",
        ink: {
          DEFAULT: "hsl(var(--ink))",
          2: "hsl(var(--ink-2))",
        },
        line: "hsl(var(--line))",
        tint: "hsl(var(--tint))",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
};

module.exports = config;
