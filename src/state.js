import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function freshState(now = new Date()) {
  return {
    startedAt: now.toISOString(),
    cycles: 0,
    doneIssueKeys: [],
    fixes: [],
    events: [],
  };
}

export function loadState(statePath) {
  if (!existsSync(statePath)) {
    return freshState();
  }
  try {
    const parsed = JSON.parse(readFileSync(statePath, "utf8"));
    return { ...freshState(), ...parsed };
  } catch {
    return freshState();
  }
}

export function saveState(statePath, state) {
  mkdirSync(dirname(statePath), { recursive: true });
  const tmpPath = `${statePath}.tmp`;
  writeFileSync(tmpPath, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(tmpPath, statePath);
}

export function markDone(state, issueKey, fix) {
  if (!state.doneIssueKeys.includes(issueKey)) {
    state.doneIssueKeys.push(issueKey);
  }
  state.fixes.push(fix);
  return state;
}

export function pendingIssues(issues, state) {
  const done = new Set(state.doneIssueKeys);
  return issues.filter((issue) => !done.has(issue.key));
}
