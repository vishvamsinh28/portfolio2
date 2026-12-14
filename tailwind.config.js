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
        // Set per form factor in globals.css: Roboto Flex on phones (Pixel),
        // Segoe UI Variable on desktop (Windows 11) with Inter as fallback.
        sans: ["var(--font-ui)", ...fontFamily.sans],
        mono: ["ui-monospace", "Cascadia Code", "Roboto Mono", "Menlo", ...fontFamily.mono],
      },
      fontSize: {
        large: ["34px", { lineHeight: "42px", fontWeight: "500" }],
        title1: ["28px", { lineHeight: "36px", fontWeight: "500" }],
        title2: ["22px", { lineHeight: "28px", fontWeight: "500" }],
        title3: ["20px", { lineHeight: "26px", fontWeight: "600" }],
        headline: ["16px", { lineHeight: "22px", letterSpacing: "0.1px", fontWeight: "600" }],
        body: ["16px", { lineHeight: "24px", letterSpacing: "0.15px" }],
        callout: ["15px", { lineHeight: "22px", letterSpacing: "0.1px" }],
        subhead: ["14px", { lineHeight: "20px", letterSpacing: "0.1px" }],
        foot: ["13px", { lineHeight: "18px", letterSpacing: "0.1px" }],
        cap1: ["12px", { lineHeight: "16px", letterSpacing: "0.2px" }],
        cap2: ["11px", { lineHeight: "14px", letterSpacing: "0.3px" }],
      },
      colors: {
        paper: "hsl(var(--paper))",
        ink: {
          DEFAULT: "hsl(var(--ink))",
          2: "hsl(var(--ink-2))",
        },
        line: "hsl(var(--line))",
        tint: "hsl(var(--tint))",
        "on-tint": "hsl(var(--on-tint))",
        "tint-container": "hsl(var(--tint-container))",
        "on-tint-container": "hsl(var(--on-tint-container))",
        surface: {
          DEFAULT: "hsl(var(--surface))",
          2: "hsl(var(--surface-2))",
          3: "hsl(var(--surface-3))",
        },
      },
      borderRadius: {
        // Material You is round, Windows 11 is crisp: one name, two shapes.
        card: "var(--radius-card)",
        control: "var(--radius-control)",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
};

module.exports = config;
