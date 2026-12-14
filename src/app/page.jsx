import { DesktopFiles } from "@/components/os/desktop-files";
import { DesktopIcons } from "@/components/os/desktop-icons";
import { DesktopNotes } from "@/components/os/desktop-notes";
import { PixelHome } from "@/components/os/pixel-home";

export default function HomePage() {
  return (
    <>
      <PixelHome />
      {/* Fixed desktop layers — the page itself holds no scrollable flow. */}
      <DesktopIcons />
      <DesktopNotes />
      <DesktopFiles />
    </>
  );
}
