import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { readHistoricalHyroxBaselines } from "../hyrox-expiry-recovery";
import { combineHyroxInventory } from "../hyrox-monitor-inventory";
const inventory = readHistoricalHyroxBaselines(JSON.parse(fs.readFileSync("data/hyrox/official-monitor-inventory.json","utf8")),82);
test("all expired identities remain monitored even when public baseline is empty", () => {
 const r=combineHyroxInventory(inventory,[]);
 assert.equal(r.baselines.length,82); assert.equal(r.missing.length,82);
});
test("current public timestamps win, missing identities stay in review", () => {
 const b={...inventory[0], discipline:{lastConfirmedAt:"2026-12-07T04:32:20Z",staleAt:"2027-03-07T04:32:20Z"}};
 const r=combineHyroxInventory(inventory,[b]);
 assert.equal(r.baselines.length,82); assert.equal(r.missing.length,81);
 assert.deepEqual(r.baselines.find(x=>x.hgyId===b.hgyId),b);
});
test("identity conflicts fail closed", () => {
 assert.throws(()=>combineHyroxInventory(inventory,[{...inventory[0],locationId:inventory[1].locationId}]));
});
test("new publication is observed but flagged for inventory enrollment", () => {
 const b={...inventory[0],hgyId:"HGY_NEW",locationId:"00000000-0000-0000-0000-000000000001"};
 const r=combineHyroxInventory(inventory,[b]);
 assert.equal(r.baselines.length,83); assert.deepEqual(r.unenrolled,["HGY_NEW"]);
});
