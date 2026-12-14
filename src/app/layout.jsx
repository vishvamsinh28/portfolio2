import { AppLaunch } from "@/components/os/app-launch";
import { MotionRoot } from "@/components/os/motion-root";
import { GestureBar, StatusBar } from "@/components/os/status-bar";
import { Taskbar } from "@/components/os/taskbar";
import { Wallpaper } from "@/components/os/wallpaper";
import { getPosts } from "@/data/blog";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next";
import { Inter, Roboto_Flex } from "next/font/google";
import "./globals.css";

// Pixel's UI face on phones; Inter stands in for Segoe UI off Windows.
const roboto = Roboto_Flex({ subsets: ["latin"], variable: "--font-roboto" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  metadataBase: new URL(DATA.url),
  title: {
    default: `${DATA.name} — ${DATA.role}`,
    template: `%s | ${DATA.name}`,
  },
  description: DATA.description,
  openGraph: {
    title: DATA.name,
    description: DATA.description,
    url: DATA.url,
    siteName: DATA.name,
    locale: "en_US",
    type: "website",
  },
  robots: { index: true, follow: true },
  twitter: { title: DATA.name, card: "summary_large_image" },
};

export const viewport = {
  themeColor: "#111318",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  // Start's "Recommended" list: the newest posts, frontmatter only.
  const recommended = getPosts().map(({ slug, metadata }) => ({
    slug,
    title: metadata.title,
    publishedAt: metadata.publishedAt,
  }));

  return (
    <html lang="en">
      <body className={cn("font-sans", roboto.variable, inter.variable)}>
        <Wallpaper />
        <MotionRoot>
          <StatusBar latestPost={recommended[0]} />
          <main className="mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-4 pb-14 pt-[68px] sm:px-8 lg:pb-24 lg:pt-6">
            <div className="w-full lg:m-auto">{children}</div>
          </main>
          <AppLaunch />
          <GestureBar />
          <Taskbar posts={recommended} />
        </MotionRoot>
        <Analytics />
      </body>
    </html>
  );
}
