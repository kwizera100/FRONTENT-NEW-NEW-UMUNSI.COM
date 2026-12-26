import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.umunsi.com/api";

// Same-origin proxy for the D2F music API (JSON calls and upload chunks).
// Paid media is never proxied: the player streams it straight from the API
// with a short-lived token.
async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  if (params.path[0] === "stream") {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    Accept: "application/json",
  };
  const auth = req.headers.get("authorization");
  if (auth) headers.Authorization = auth;
  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  const init: RequestInit = { method: req.method, headers, cache: "no-store" };
  if (req.method !== "GET") init.body = await req.arrayBuffer();

  try {
    const path = params.path.map(encodeURIComponent).join("/");
    const res = await fetch(`${API_BASE}/d2f/${path}${req.nextUrl.search}`, init);
    return new NextResponse(await res.text(), {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") || "application/json", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("D2F proxy error:", error);
    return NextResponse.json({ success: false, error: "Service unavailable. Please try again." }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT };
