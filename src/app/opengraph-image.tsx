import { ImageResponse } from "next/og";

export const alt = "GitHub Wrapped 2026: Your year in code, by Kubesimplify";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "linear-gradient(145deg,#253c35,#0f171a)", color: "#edf7e8", padding: "56px 76px", fontSize: 28 }}>
      <div style={{ display: "flex", color: "#befd67", fontSize: 24, letterSpacing: 4 }}>GITHUB WRAPPED / 2026 EDITION</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 114, lineHeight: 1.01, fontWeight: 800, letterSpacing: -8 }}><span>Your year</span><span style={{ color: "#befd67" }}>in code.</span></div>
      <div style={{ display: "flex", fontSize: 26, letterSpacing: 2 }}>PUBLIC GITHUB ACTIVITY · BY KUBESIMPLIFY</div>
    </div>,
    size
  );
}
