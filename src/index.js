import { join, resolve } from "node:path";
import { createCrew } from "./agents.js";
import { runFixer } from "./fixer.js";
import { fetchQualityGate, writeMorningReport } from "./gatekeeper.js";
import { createLogger } from "./logger.js";
import { scoutIssues } from "./scout.js";
import { loadState, markDone, pendingIssues, saveState } from "./state.js";

const root = resolve(import.meta.dirname, "..");
const runsDir = join(root, "runs");
const statePath = join(runsDir, "state.json");
const reportPath = join(runsDir, "morning-report.md");
const logger = createLogger(join(runsDir, "night-shift.log"));

const args = new Set(process.argv.slice(2));
const once = args.has("--once");
const dryRun = args.has("--dry-run") || process.env.DRY_RUN === "1";
const targetDir = resolve(root, process.env.TARGET_DIR ?? "sample-service");
const projectKey = process.env.SONAR_PROJECT_KEY ?? "";
const token = process.env.SONAR_TOKEN ?? "";
const intervalMs = Number(process.env.INTERVAL_MINUTES ?? 15) * 60_000;
const durationMs = Number(process.env.DURATION_HOURS ?? 6) * 3_600_000;

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

async function cycle(crew, state) {
  state.cycles += 1;
  const scoutPlan = await crew.plan("scout", `Cycle ${state.cycles}: rank open tech-debt issues.`);
  logger.log("scout", "plan", { cycle: state.cycles, runId: scoutPlan.runId });
  const { issues, source, error } = await scoutIssues({ projectKey, token, targetDir });
  const pending = pendingIssues(issues, state);
  logger.log("scout", "issues", {
    cycle: state.cycles,
    source,
    found: issues.length,
    pending: pending.length,
    ...(error ? { error } : {}),
  });
  saveState(statePath, state);

  if (pending.length > 0) {
    const issue = pending[0];
    const fixerPlan = await crew.plan("fixer", `Hand issue ${issue.key} to Tirion.`);
    logger.log("fixer", "plan", { cycle: state.cycles, runId: fixerPlan.runId, issueKey: issue.key });
    const fix = runFixer(issue, { targetDir, dryRun });
    markDone(state, issue.key, fix);
    logger.log("fixer", "fix", { cycle: state.cycles, issueKey: issue.key, status: fix.status });
    saveState(statePath, state);
  } else {
    logger.log("fixer", "idle", { cycle: state.cycles, reason: "no pending issues" });
  }

  const gate = await fetchQualityGate(projectKey, token);
  const gatePlan = await crew.plan("gatekeeper", `Quality gate is ${gate.status}. Write the morning report.`);
  writeMorningReport(reportPath, state, gate, Math.max(pending.length - 1, 0));
  logger.log("gatekeeper", "report", {
    cycle: state.cycles,
    runId: gatePlan.runId,
    gate: gate.status,
    done: state.doneIssueKeys.length,
  });
  saveState(statePath, state);
  return gate;
}

async function main() {
  const crew = createCrew();
  const state = loadState(statePath);
  const resumed = state.cycles > 0 || state.doneIssueKeys.length > 0;
  logger.log("crew", resumed ? "resumed-from-checkpoint" : "shift-started", {
    cycles: state.cycles,
    done: state.doneIssueKeys.length,
    dryRun,
    targetDir,
  });
  // Deadline is anchored to the original shift start, not process start,
  // so a pull-the-plug resume does not extend the shift by a full duration.
  const startedMs = Date.parse(state.startedAt);
  const deadline = (Number.isFinite(startedMs) ? startedMs : Date.now()) + durationMs;
  do {
    await cycle(crew, state);
    if (once || Date.now() + intervalMs > deadline) {
      break;
    }
    logger.log("crew", "sleeping", { intervalMinutes: intervalMs / 60_000 });
    await sleep(intervalMs);
  } while (Date.now() < deadline);
  logger.log("crew", "shift-finished", { cycles: state.cycles, done: state.doneIssueKeys.length });
}

main().catch((error) => {
  logger.log("crew", "fatal", { error: error.message });
  process.exitCode = 1;
});
