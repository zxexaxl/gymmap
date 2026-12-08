import type { HyroxMonitorBaseline } from "./hyrox-monitor";

// Current public facts take precedence; historical records are observation targets only.
// Never treat a missing public row as current confirmation.
export function combineHyroxInventory(historical: HyroxMonitorBaseline[], published: HyroxMonitorBaseline[]) {
  if (!historical.length) throw new Error("Missing durable HYROX inventory");
  const byId = new Map<string, HyroxMonitorBaseline>();
  const locationIds = new Map<string, string>();
  for (const b of historical) {
    if (byId.has(b.hgyId) || locationIds.has(b.locationId)) throw new Error("Duplicate inventory identity");
    byId.set(b.hgyId, b);
    locationIds.set(b.locationId, b.hgyId);
  }
  const missing = new Set(byId.keys());
  const unenrolled: string[] = [];
  const seen = new Set<string>();
  for (const b of published) {
    if (seen.has(b.hgyId)) throw new Error("Duplicate published identity");
    seen.add(b.hgyId);
    const prior = byId.get(b.hgyId);
    if ((prior && prior.locationId !== b.locationId) || (locationIds.has(b.locationId) && locationIds.get(b.locationId) !== b.hgyId)) {
      throw new Error("HYROX inventory identity conflict; manual review required");
    }
    if (!prior) unenrolled.push(b.hgyId);
    byId.set(b.hgyId, b);
    locationIds.set(b.locationId, b.hgyId);
    missing.delete(b.hgyId);
  }
  return { baselines: [...byId.values()].sort((a,b) => a.hgyId.localeCompare(b.hgyId)), missing: [...missing].sort(), unenrolled: unenrolled.sort() };
}
