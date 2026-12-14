import { Dock } from "@/components/os/dock";
import { MenuBar } from "@/components/os/menu-bar";
import { StatusBar } from "@/components/os/status-bar";
import { TopFade } from "@/components/os/top-fade";
import { Wallpaper } from "@/components/os/wallpaper";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next";
import { Inter } from "next/font/google";
import "./globals.css";

// Stand-in for SF Pro on anything that isn't an Apple device.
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
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={cn("font-sans", inter.variable)}>
        <Wallpaper />
        <MenuBar />
        <StatusBar />
        <main className="mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-5 pb-14 pt-[68px] sm:px-8 lg:pb-40 lg:pt-24">
          <div className="w-full lg:m-auto">{children}</div>
        </main>
        <TopFade />
        <Dock />
        <Analytics />
      </body>
    </html>
  );
}
