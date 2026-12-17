import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export async function fetchQualityGate(projectKey, token, fetchImpl = fetch) {
  if (!projectKey) {
    return { status: "not-configured" };
  }
  const url = `https://sonarcloud.io/api/qualitygates/project_status?projectKey=${encodeURIComponent(projectKey)}`;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  try {
    const response = await fetchImpl(url, { headers });
    if (!response.ok) {
      return { status: "unknown", error: `SonarQube gate API ${response.status}` };
    }
    const body = await response.json();
    return { status: body.projectStatus?.status ?? "unknown" };
  } catch (error) {
    return { status: "unknown", error: error.message };
  }
}

export function morningReport(state, gate, pendingCount) {
  const fixed = state.fixes.filter((fix) => fix.status === "fixed-awaiting-review").length;
  const dryRun = state.fixes.filter((fix) => fix.status === "dry-run").length;
  const failed = state.fixes.filter((fix) => fix.status === "failed").length;
  const lines = [
    "# Morning report — Tech Debt Night Crew",
    "",
    `Shift started: ${state.startedAt}`,
    `Cycles completed: ${state.cycles}`,
    `SonarQube quality gate: **${gate.status}**${gate.error ? ` (${gate.error})` : ""}`,
    "",
    "## What happened",
    `- Fixes handed to Tirion and awaiting human review: ${fixed}`,
    `- Dry-run fixes recorded (no code touched): ${dryRun}`,
    `- Failed fix attempts: ${failed}`,
    `- Issues still pending: ${pendingCount}`,
    "",
    "## Fixes",
    ...(state.fixes.length
      ? state.fixes.map((fix) => `- \`${fix.issueKey}\` — ${fix.status} at ${fix.at}`)
      : ["- None yet. Honest zero."]),
    "",
    "## Needs your attention",
    ...(failed > 0 ? [`- ${failed} fix attempt(s) failed; check runs/night-shift.log.`] : []),
    ...(gate.status !== "OK" ? [`- Quality gate is ${gate.status}, not OK.`] : []),
    ...(pendingCount > 0 ? [`- ${pendingCount} issue(s) remain for the next shift.`] : []),
    "- Nothing was committed, merged, or pushed. Every change waits for human approval.",
    "",
  ];
  return lines.join("\n");
}

export function writeMorningReport(reportPath, state, gate, pendingCount) {
  mkdirSync(dirname(reportPath), { recursive: true });
  const report = morningReport(state, gate, pendingCount);
  writeFileSync(reportPath, report);
  return report;
}
