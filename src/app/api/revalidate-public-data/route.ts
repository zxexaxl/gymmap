import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { canRefreshPublicCache, publicCacheTags, publicStaticPaths, publicDynamicPaths } from "@/lib/public-cache-refresh";

export const runtime = "nodejs";

// Call only after a successful publication. No secrets or arbitrary paths in URLs.
export async function POST(request: Request) {
  if (!canRefreshPublicCache(request.headers.get("authorization"), process.env.GYMMAP_REVALIDATE_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  for (const tag of publicCacheTags) revalidateTag(tag, { expire: 0 });
  for (const path of publicStaticPaths) revalidatePath(path);
  for (const path of publicDynamicPaths) revalidatePath(path, "page");

  // In a route handler, regeneration is deferred until the next visit.
  return NextResponse.json({ revalidated: true }, { headers: { "Cache-Control": "no-store" } });
}
