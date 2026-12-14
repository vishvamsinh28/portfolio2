import { DATA } from "@/data/resume";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Without this, link unfurlers scrape the page and grab whichever app icon
// they find first in the Springboard — hence the stray Claude logo.
export const alt = `${DATA.name} — ${DATA.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const pikachu = await readFile(join(process.cwd(), "public", "pikachu.png"));
  const src = `data:image/png;base64,${pikachu.toString("base64")}`;
  // The description leads with the role, which the line above already shows.
  const tagline = DATA.description.replace(`${DATA.role} · `, "");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 40,
          padding: "0 76px",
          background:
            "radial-gradient(120% 120% at 22% 30%, #1d1b12 0%, #0a0a0f 58%)",
        }}
      >
        <img src={src} width={400} height={400} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 58, fontWeight: 700, color: "#f5f5f7" }}>
            {DATA.name}
          </div>
          <div style={{ fontSize: 34, color: "#fbd34d" }}>{DATA.role}</div>
          <div style={{ fontSize: 26, color: "#9a9aa2" }}>{tagline}</div>
          <div style={{ fontSize: 26, color: "#6e6e78", marginTop: 14 }}>
            vishvam.me
          </div>
        </div>
      </div>
    ),
    size,
  );
}
