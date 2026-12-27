import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { OCTOPUS, OCTOPUS_WITH_CARDS } from "@/components/art/octopus-shapes";
import { OFFER, SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME}: ${TAGLINE.toLowerCase()}. ${OFFER}.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const drawing = (viewBox: string, shapes: string) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1080" height="1000">${shapes}</svg>`).toString("base64")}`;

/** A Google font as the .ttf this picture needs; next/font only gives .woff2. Without it the picture falls back to a plain font. */
async function googleFont(family: string, weight: number) {
  "use cache";
  cacheLife("max");
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`)).text();
    const url = css.match(/src: url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/)?.[1];
    const font = url && (await fetch(url));
    return font && font.ok ? Buffer.from(await font.arrayBuffer()).toString("base64") : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const [poster, text] = await Promise.all([googleFont("Londrina+Solid", 900), googleFont("Plus+Jakarta+Sans", 700)]);
  const fonts = [
    ...(poster ? [{ name: "Poster", data: Buffer.from(poster, "base64"), weight: 900 as const }] : []),
    ...(text ? [{ name: "Text", data: Buffer.from(text, "base64"), weight: 700 as const }] : []),
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8410f", color: "#fff6dc", padding: "56px 56px 56px 72px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: 640 }}>
          <div style={{ display: "flex", alignItems: "center", fontFamily: "Poster", fontSize: 68, fontWeight: 900, lineHeight: 1 }}>
            WORD
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={drawing("0 0 108 100", OCTOPUS)} width={91} height={84} alt="" style={{ marginTop: 6, marginRight: -6 }} />
            PUS
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Poster", fontSize: 122, fontWeight: 900, lineHeight: 0.88 }}>
            {TAGLINE.toUpperCase().split(", ").map((word) => (
              <span key={word}>{word}</span>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Text", fontSize: 26, fontWeight: 700, color: "#1c1210", lineHeight: 1.35 }}>
            <span>{OFFER}</span>
            <span>Korean · Japanese · Chinese · Spanish · German</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 420, height: 518, borderRadius: 56, background: "#fff6dc", transform: "rotate(3deg)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={drawing("-4 0 108 100", OCTOPUS_WITH_CARDS)} width={380} height={352} alt="" />
        </div>
      </div>
    ),
    { ...size, ...(fonts.length ? { fonts } : {}) },
  );
}
