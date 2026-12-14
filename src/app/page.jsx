import { DesktopFiles } from "@/components/os/desktop-files";
import { DesktopNotes } from "@/components/os/desktop-notes";
import { Springboard } from "@/components/os/springboard";

export default function HomePage() {
  return (
    <>
      <Springboard />
      {/* Fixed desktop layers — the page itself holds no scrollable flow. */}
      <DesktopNotes />
      <DesktopFiles />
    </>
  );
}
