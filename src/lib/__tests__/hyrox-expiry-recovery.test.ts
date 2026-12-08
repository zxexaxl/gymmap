import assert from "node:assert/strict";
import test from "node:test";
import { readHistoricalHyroxBaselines } from "../hyrox-expiry-recovery";

const baseline = {
  hgyId: "HGY_A1", locationId: "12345678-1234-1234-1234-123456789abc",
  locationSlug: "example", locationName: "Example", brandName: "Example",
  officialUrl: "https://example.com",
  discipline: { lastConfirmedAt: "2026-08-30T00:00:00Z", staleAt: "2026-11-28T00:00:00Z" },
  affiliation: { lastConfirmedAt: "2026-08-30T00:00:00Z", staleAt: "2026-11-28T00:00:00Z" },
};
const record = { hgyId: baseline.hgyId, locationId: baseline.locationId, baseline };
const report = { schemaVersion: 1, monitoredCount: 1, checkedAt: "2026-11-24T00:00:00Z", records: [record] };
test("historical recovery preserves original claim timestamps", () => {
  assert.deepEqual(readHistoricalHyroxBaselines(report, 1), [baseline]);
});
test("historical recovery fails closed for missing, duplicate or inconsistent identities", () => {
  assert.throws(() => readHistoricalHyroxBaselines(report, 82));
  assert.throws(() => readHistoricalHyroxBaselines({...report, monitoredCount: 2, records: [record, record]}, 2));
  assert.throws(() => readHistoricalHyroxBaselines({...report, records: [{...record, hgyId: "HGY_B2"}]}, 1));
  assert.throws(() => readHistoricalHyroxBaselines({...report, records: [{...record, baseline: {...baseline, officialUrl: "file:///etc/passwd"}}]}, 1));
});
