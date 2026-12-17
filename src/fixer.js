import { spawnSync } from "node:child_process";

export function fixPrompt(issue, targetDir) {
  return [
    `Fix exactly one tech-debt issue in ${targetDir}:`,
    `${issue.message} (${issue.rule}) at ${issue.component}:${issue.line ?? "?"}.`,
    "Make the smallest safe change, keep behavior identical, run the target tests if present.",
    "Do not commit, do not push, do not merge. Reply with a one-line summary.",
  ].join(" ");
}

export function tirionCommand(issue, targetDir) {
  return `tirion --prompt ${JSON.stringify(fixPrompt(issue, targetDir))}`;
}

export function runFixer(issue, { targetDir, dryRun, timeoutMs = 600_000, spawnImpl = spawnSync }) {
  const command = tirionCommand(issue, targetDir);
  if (dryRun) {
    return { issueKey: issue.key, status: "dry-run", command, at: new Date().toISOString() };
  }
  const result = spawnImpl("tirion", ["--prompt", fixPrompt(issue, targetDir)], {
    cwd: targetDir,
    timeout: timeoutMs,
    encoding: "utf8",
    env: process.env,
  });
  const diff = spawnImpl("git", ["diff", "--stat"], { cwd: targetDir, encoding: "utf8" });
  return {
    issueKey: issue.key,
    status: result.status === 0 ? "fixed-awaiting-review" : "failed",
    command,
    exitCode: result.status,
    outputTail: String(result.stdout ?? "").slice(-500),
    diffStat: String(diff.stdout ?? "").trim(),
    at: new Date().toISOString(),
  };
}
