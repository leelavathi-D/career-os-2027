import { ImageResponse } from "next/og";

// Generates PNG app icons on demand: /icons/192, /icons/512, /icons/180, /icons/maskable-512
export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  const maskable = raw.startsWith("maskable-");
  const size = Number(raw.replace("maskable-", ""));
  if (![180, 192, 512].includes(size)) return new Response("Not found", { status: 404 });

  const radius = maskable ? 0 : Math.round(size * 0.22);
  const glyph = Math.round(size * (maskable ? 0.36 : 0.46));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#5b5bf0,#8b5cf6)", borderRadius: radius, color: "white", fontWeight: 800 }}>
        <div style={{ fontSize: glyph, lineHeight: 1, display: "flex" }}>C</div>
        <div style={{ fontSize: Math.round(size * 0.14), letterSpacing: 2, opacity: 0.9, display: "flex" }}>2027</div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  );
}
