import { timingSafeEqual } from "node:crypto";

// Fixed allowlist: never accept tags or arbitrary paths from a caller.
export const publicCacheTags = [
  "lesson-location-memberships", "class-schedules", "map-lesson-search-index",
  "lesson-map-program-aggregate", "gym-locations", "gym-brands",
  "popular-programs", "programs", "hyrox-public-discovery",
] as const;

export const publicStaticPaths = ["/", "/programs", "/training/hyrox"] as const;
export const publicDynamicPaths = [
  "/locations/[slug]", "/programs/[slug]", "/areas/[area]/[program]", "/training/hyrox/[slug]",
] as const;

export function canRefreshPublicCache(authorization: string | null, secret: string | undefined) {
  if (!secret || secret.length < 32 || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const received = Buffer.from(authorization, "utf8");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
