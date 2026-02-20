import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "No URL provided" }, { status: 400 });
  }

  try {
    // Server-side HEAD request bypasses CORS
    const res = await fetch(url, { method: "HEAD" });

    // Some servers block HEAD, fallback to GET of first byte
    let fileSize = res.headers.get("content-length");
    let acceptRanges = res.headers.get("accept-ranges") || "none";

    if (!fileSize) {
      const getRes = await fetch(url, {
        headers: { Range: "bytes=0-0" },
      });
      fileSize = getRes.headers.get("content-range")?.split("/")[1] || "0";
      acceptRanges = getRes.headers.get("accept-ranges") || "none";
    }

    return NextResponse.json({ fileSize, acceptRanges });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Unknown error" }, { status: 500 });
  }
}