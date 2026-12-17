import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { tirionCommand } from "../src/fixer.js";
import { morningReport } from "../src/gatekeeper.js";
import { rankIssues, scanLocal } from "../src/scout.js";
import { loadState, markDone, pendingIssues, saveState } from "../src/state.js";

test("rankIssues dedupes and sorts by severity then effort", () => {
  const ranked = rankIssues([
    { key: "a", severity: "MINOR", effort: 5 },
    { key: "b", severity: "MAJOR", effort: 30 },
    { key: "a", severity: "MINOR", effort: 5 },
    { key: "c", severity: "MAJOR", effort: 5 },
  ]);
  assert.deepEqual(
    ranked.map((issue) => issue.key),
    ["c", "b", "a"],
  );
});

test("checkpoint resume skips finished fixes (pull-the-plug)", () => {
  const dir = mkdtempSync(join(tmpdir(), "night-crew-"));
  const statePath = join(dir, "state.json");
  const state = loadState(statePath);
  markDone(state, "issue-1", { issueKey: "issue-1", status: "dry-run", at: "2026-12-17T00:00:00Z" });
  state.cycles = 3;
  saveState(statePath, state);

  const resumed = loadState(statePath);
  assert.equal(resumed.cycles, 3);
  const pending = pendingIssues([{ key: "issue-1" }, { key: "issue-2" }], resumed);
  assert.deepEqual(
    pending.map((issue) => issue.key),
    ["issue-2"],
  );
  assert.ok(readFileSync(statePath, "utf8").includes("issue-1"));
});

test("local scanner finds deliberate tech debt in sample-service", () => {
  const issues = scanLocal(join(import.meta.dirname, "..", "sample-service"));
  const rules = new Set(issues.map((issue) => issue.rule));
  assert.ok(rules.has("eqeqeq"));
  assert.ok(rules.has("no-var"));
  assert.ok(rules.has("no-console"));
  assert.ok(rules.has("todo"));
});

test("fixer dry-run command hands the issue to Tirion", () => {
  const command = tirionCommand(
    { key: "k1", rule: "eqeqeq", message: "Use ===", component: "src/pricing.js", line: 6 },
    "sample-service",
  );
  assert.ok(command.startsWith("tirion --prompt "));
  assert.ok(command.includes("src/pricing.js:6"));
});

test("morning report is honest about gate and failures", () => {
  const state = {
    startedAt: "2026-12-17T21:00:00Z",
    cycles: 2,
    doneIssueKeys: ["k1"],
    fixes: [{ issueKey: "k1", status: "failed", at: "2026-12-17T22:00:00Z" }],
    events: [],
  };
  const report = morningReport(state, { status: "ERROR" }, 4);
  assert.ok(report.includes("quality gate: **ERROR**"));
  assert.ok(report.includes("Failed fix attempts: 1"));
  assert.ok(report.includes("Nothing was committed"));
});
