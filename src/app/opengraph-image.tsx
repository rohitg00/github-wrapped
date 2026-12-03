import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "GitHub Wrapped 2026, by Kubesimplify";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const font = await readFile(join(process.cwd(), "public/fonts/mona-sans-800.woff"));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#3fcf6a", color: "#0f1a13", padding: "56px 64px", fontFamily: "Mona Sans" }}>
      <div style={{ display: "flex", fontSize: 32 }}>GitHub Wrapped</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 178, lineHeight: 0.95, letterSpacing: -8 }}><span>Your 2026</span><span>in code</span></div>
      <div style={{ display: "flex", fontSize: 28 }}>Any public profile or repository. By Kubesimplify.</div>
    </div>,
    { ...size, fonts: [{ name: "Mona Sans", data: font, weight: 800, style: "normal" }] }
  );
}
