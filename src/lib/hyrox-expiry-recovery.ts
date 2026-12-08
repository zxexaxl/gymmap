import type { HyroxMonitorBaseline } from "./hyrox-monitor";

// Accept only the explicitly selected, trusted previous monitor report. Old timestamps
// are preserved as evidence; this function cannot refresh or publish anything.
export function readHistoricalHyroxBaselines(value: unknown, expectedCount: number): HyroxMonitorBaseline[] {
  if (!Number.isSafeInteger(expectedCount) || expectedCount < 1 || expectedCount > 1000) {
    throw new Error("Invalid expected historical baseline count");
  }
  if (!value || typeof value !== "object") throw new Error("Invalid historical report");
  const report = value as { schemaVersion?: unknown; monitoredCount?: unknown; checkedAt?: unknown; records?: unknown };
  if (report.schemaVersion !== 1 || report.monitoredCount !== expectedCount ||
      typeof report.checkedAt !== "string" || !Number.isFinite(Date.parse(report.checkedAt)) ||
      !Array.isArray(report.records) || report.records.length !== expectedCount) {
    throw new Error("Historical report schema/count mismatch");
  }
  const ids = new Set<string>();
  const locations = new Set<string>();
  return report.records.map((record) => {
    const b = record?.baseline as HyroxMonitorBaseline | undefined;
    if (!b || typeof b.hgyId !== "string" || !/^HGY_[A-Za-z0-9]+$/.test(b.hgyId) ||
        typeof b.locationId !== "string" || !/^[a-f0-9-]{36}$/i.test(b.locationId) ||
        typeof b.locationSlug !== "string" || !b.locationSlug || typeof b.locationName !== "string" ||
        record.hgyId !== b.hgyId || record.locationId !== b.locationId ||
        ids.has(b.hgyId) || locations.has(b.locationId)) throw new Error("Historical baseline identity mismatch");
    for (const claim of [b.discipline, b.affiliation]) {
      if (!claim || !Number.isFinite(Date.parse(claim.lastConfirmedAt)) ||
          !Number.isFinite(Date.parse(claim.staleAt)) ||
          Date.parse(claim.staleAt) <= Date.parse(claim.lastConfirmedAt)) {
        throw new Error("Historical baseline timestamp mismatch");
      }
    }
    if (b.officialUrl !== null) {
      if (typeof b.officialUrl !== "string") throw new Error("Invalid facility URL");
      const url = new URL(b.officialUrl);
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
        throw new Error("Invalid facility URL");
      }
    }
    ids.add(b.hgyId);
    locations.add(b.locationId);
    return b;
  });
}
