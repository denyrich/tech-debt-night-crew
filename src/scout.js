import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SEVERITY_WEIGHT = { BLOCKER: 5, CRITICAL: 4, MAJOR: 3, MINOR: 2, INFO: 1 };

const LOCAL_PATTERNS = [
  { rule: "eqeqeq", severity: "MAJOR", effort: 5, regex: /[^=!<>]==[^=]/, message: "Use === instead of ==" },
  { rule: "no-var", severity: "MINOR", effort: 5, regex: /^\s*var\s+/, message: "Use let/const instead of var" },
  { rule: "no-console", severity: "MINOR", effort: 10, regex: /console\.log\(/, message: "Remove console.log" },
  { rule: "todo", severity: "INFO", effort: 30, regex: /TODO/, message: "Resolve TODO comment" },
];

export function rankIssues(issues) {
  const byKey = new Map();
  for (const issue of issues) {
    if (!byKey.has(issue.key)) {
      byKey.set(issue.key, issue);
    }
  }
  return [...byKey.values()].sort((a, b) => {
    const severityDiff = (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0);
    if (severityDiff !== 0) {
      return severityDiff;
    }
    return (a.effort ?? 999) - (b.effort ?? 999);
  });
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") {
      continue;
    }
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full, files);
    } else if (name.endsWith(".js")) {
      files.push(full);
    }
  }
  return files;
}

export function scanLocal(targetDir) {
  const issues = [];
  for (const file of walk(targetDir)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      for (const pattern of LOCAL_PATTERNS) {
        if (pattern.regex.test(line)) {
          const rel = relative(targetDir, file);
          issues.push({
            key: `local:${rel}:${index + 1}:${pattern.rule}`,
            rule: pattern.rule,
            severity: pattern.severity,
            effort: pattern.effort,
            component: rel,
            line: index + 1,
            message: pattern.message,
            source: "local",
          });
        }
      }
    });
  }
  return issues;
}

export async function fetchSonarIssues(projectKey, token, fetchImpl = fetch) {
  const url = `https://sonarcloud.io/api/issues/search?componentKeys=${encodeURIComponent(projectKey)}&resolved=false&ps=100`;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetchImpl(url, { headers });
  if (!response.ok) {
    throw new Error(`SonarQube issues API ${response.status}`);
  }
  const body = await response.json();
  return (body.issues ?? []).map((issue) => ({
    key: issue.key,
    rule: issue.rule,
    severity: issue.severity,
    effort: Number.parseInt(issue.effort ?? "30", 10),
    component: issue.component,
    line: issue.line ?? null,
    message: issue.message,
    source: "sonarqube",
  }));
}

export async function scoutIssues({ projectKey, token, targetDir }) {
  if (projectKey) {
    try {
      const issues = await fetchSonarIssues(projectKey, token);
      return { issues: rankIssues(issues), source: "sonarqube" };
    } catch (error) {
      return { issues: rankIssues(scanLocal(targetDir)), source: "local-fallback", error: error.message };
    }
  }
  return { issues: rankIssues(scanLocal(targetDir)), source: "local" };
}
