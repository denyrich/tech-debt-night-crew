Continue building this project NOW. Dependencies are ALREADY installed in ./node_modules (@future-agi/omega-core, omega-sdk, omega-memory). Do NOT explore /usr/lib or any global install. Do NOT run npm install again. Write files immediately; keep exploration under 3 tool calls.

Omega usage (verified): `import { EchoModelProvider, OmegaRuntime } from "@future-agi/omega-core"`. EchoModelProvider is a free offline model provider. Use OmegaRuntime with the echo provider if its constructor accepts it easily (check node_modules/@future-agi/omega-core/dist/runtime.d.ts OmegaRuntimeOptions only); otherwise instantiate EchoModelProvider and call generate() for each agent role's planning note, and clearly structure Scout/Fixer/Gatekeeper as Omega agent roles around it. Deterministic logic must work offline with no API key.

Build exactly this (plain JS ESM, Node >=22):
- src/logger.js: append timestamped JSON lines to runs/night-shift.log + stdout via process.stdout.write. No console.log anywhere in src.
- src/state.js: load/save checkpoint runs/state.json atomically (tmp+rename); state {startedAt, cycles, doneIssueKeys[], events[], fixes[]}; resume skips done keys.
- src/scout.js: fetch SonarQube Cloud issues when SONAR_PROJECT_KEY set (https://sonarcloud.io/api/issues/search?componentKeys=KEY&resolved=false, optional SONAR_TOKEN), else local scan of TARGET_DIR (default sample-service) for ==, var, console.log, TODO patterns with file:line keys. rankIssues(): severity weight then effort, dedupe by key. Export pure functions for tests.
- src/fixer.js: pick top issue not in doneIssueKeys; dry-run records exact `tirion --prompt "..."` command; real mode spawns tirion --prompt with timeout, captures output tail + `git diff --stat`, never commits/merges/pushes.
- src/gatekeeper.js: quality gate via https://sonarcloud.io/api/qualitygates/project_status?projectKey=KEY when configured else "not configured"; write runs/morning-report.md (honest: cycles, found/fixed/skipped/failed, gate, needs-attention).
- src/index.js: loop cycles every INTERVAL_MINUTES (default 15) for DURATION_HOURS (default 6); flags --once, --dry-run; checkpoint after every step; final morning report; exit 0.
- sample-service/: tiny code with deliberate ==, var, console.log, TODO issues + passing node:test tests + package.json test script.
- test/*.test.js: node:test for ranking/dedupe, checkpoint resume skipping done, scanner patterns, report generation. `npm test` passes offline. package.json already exists; update scripts/deps if needed (deps already installed, keep versions from package-lock).
- README.md full: architecture, setup, env, 6h run, pull-the-plug, demo. .env.example, sonar-project.properties, .gitignore (node_modules,.env,runs/state.json,runs/*.log; keep runs/.gitkeep).
- Clean Sonar-friendly code: no ==, no var, no console.log in src, no unused vars, handle errors.

Then run `npm test` and `node src/index.js --once --dry-run`, fix until both pass. Do not commit. Reply with file list + test result.
