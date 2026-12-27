import { ImageResponse } from "next/og";

export const alt = "Flashy: free language lessons and flashcards";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f8410f", color: "#fff6dc", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 900 }}>Flashy</div>
        <div style={{ display: "flex", fontSize: 104, fontWeight: 900, lineHeight: 1, maxWidth: 960 }}>Learn a language, keep the words</div>
        <div style={{ display: "flex", fontSize: 38, color: "#1c1210" }}>Free lessons and flashcards · Korean · Japanese · Chinese · Spanish · German</div>
      </div>
    ),
    size,
  );
}
