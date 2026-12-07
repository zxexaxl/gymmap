import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { loadPublishedHyroxBaselines, runLiveHyroxMonitor } from "../../src/lib/hyrox-monitor-source";
import { readHistoricalHyroxBaselines } from "../../src/lib/hyrox-expiry-recovery";
import { summarizeMonitorRun, type MonitorAuthorityEquivalence } from "../../src/lib/hyrox-monitor";

async function main() {
  const reportPath = process.argv[2];
  if (!reportPath) throw new Error("A trusted prior monitor report path is required");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) throw new Error("Public Supabase environment not configured");
  const raw = await fs.readFile(reportPath, "utf8");
  const historical = readHistoricalHyroxBaselines(JSON.parse(raw), 82);
  const current = await loadPublishedHyroxBaselines({ supabaseUrl, supabaseAnonKey });
  const checkedAt = new Date().toISOString();
  const equivalences = (JSON.parse(await fs.readFile("data/hyrox/h3-2a-monitor-authority-equivalences.json", "utf8")) as {equivalences: MonitorAuthorityEquivalence[]}).equivalences;
  const report = await runLiveHyroxMonitor({
    supabaseUrl, supabaseAnonKey, checkedAt, historicalBaselines: historical,
    requestOptions: { concurrency: 4, maxAttempts: 2 }, equivalences,
  });
  const summary = {
    checkedAt,
    baselineSha256: createHash("sha256").update(raw).digest("hex"),
    previousCount: historical.length,
    currentPublicCount: current.length,
    expiredDiscipline: historical.filter(b => Date.parse(b.discipline.staleAt) <= Date.parse(checkedAt)).length,
    expiredAffiliation: historical.filter(b => Date.parse(b.affiliation.staleAt) <= Date.parse(checkedAt)).length,
    finderAvailable: report.records.filter(r => r.finderStatus === "AVAILABLE").length,
    noChange: report.records.filter(r => r.changes.includes("NO_CHANGE")).length,
    requiresMaterialReview: report.records.filter(r => r.changes.some(c => c !== "NO_CHANGE")).length,
    runIssues: report.runIssues.length,
    note: "Historical expiry and fresh observations are not proof of current database state. Human review and guarded database updates are required.",
  };
  await fs.mkdir(".artifacts/hyrox-expiry-recovery", { recursive: true });
  await fs.writeFile(".artifacts/hyrox-expiry-recovery/recovery-report.json", JSON.stringify({ summary, report }, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
  console.log(summarizeMonitorRun(report));
  if (report.runIssues.length) process.exitCode = 1;
}
main().catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
