import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { canRefreshPublicCache, publicCacheTags, publicStaticPaths, publicDynamicPaths } from "../public-cache-refresh";

const read = (file: string) => fs.readFileSync(file, "utf8");

test("cache refresh fails closed and requires the exact authorization header", () => {
  const secret = "test-only-secret-0123456789-abcdef";
  assert.equal(canRefreshPublicCache("Bearer " + secret, secret), true);
  assert.equal(canRefreshPublicCache(null, secret), false);
  assert.equal(canRefreshPublicCache("Bearer " + secret, undefined), false);
  assert.equal(canRefreshPublicCache("Bearer short", "short"), false);
  assert.equal(canRefreshPublicCache("Bearer " + secret + "x", secret), false);
  assert.equal(canRefreshPublicCache("Bearer " + secret.slice(0, -1) + "z", secret), false);
});

test("refresh allowlist covers all existing shared data tags and public paths", () => {
  const data = read("src/lib/data.ts");
  for (const match of data.matchAll(/tags:\s*\[([^\]]*)\]/g)) {
    for (const tag of match[1].matchAll(/"([^"]+)"/g)) {
      assert.ok((publicCacheTags as readonly string[]).includes(tag[1]), "missing tag: " + tag[1]);
    }
  }
  assert.ok(publicCacheTags.includes("hyrox-public-discovery"));
  assert.deepEqual(publicStaticPaths, ["/", "/programs", "/training/hyrox"]);
  assert.deepEqual(publicDynamicPaths, ["/locations/[slug]", "/programs/[slug]", "/areas/[area]/[program]", "/training/hyrox/[slug]"]);
});

test("cache lifetimes and static route allowlists remain deliberate", () => {
  for (const path of ["src/app/page.tsx", "src/app/programs/page.tsx", "src/app/training/hyrox/page.tsx", "src/app/training/hyrox/[slug]/page.tsx"]) {
    assert.match(read(path), /export const revalidate = 86400;/);
  }
  for (const path of ["src/app/locations/[slug]/page.tsx", "src/app/programs/[slug]/page.tsx", "src/app/areas/[area]/[program]/page.tsx"]) {
    assert.match(read(path), /export const revalidate = 604800;/);
    assert.match(read(path), /export const dynamicParams = false;/);
  }
  assert.match(read("src/lib/hyrox-discovery-server.ts"), /unstable_cache\(/);
  assert.match(read("src/app/search/page.tsx"), /robots: \{ index: false, follow: true \}/);
  assert.match(read("src/components/search/search-form.tsx"), /prefetch=\{false\}/);
  assert.match(read("src/components/search/results-list.tsx"), /<Link prefetch=\{false\}/);
  const route = read("src/app/api/revalidate-public-data/route.ts");
  assert.match(route, /export async function POST/);
  assert.doesNotMatch(route, /export async function GET/);
  assert.match(route, /revalidateTag\(tag, \{ expire: 0 \}\)/);
});
