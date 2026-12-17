# Tech Debt Night Crew 🌙

A small team of [Omega](https://github.com/future-agi/omega) agents that cleans
tech debt overnight — and hands every code change to [Tirion](https://tirioncode.com),
Sonar's coding agent, with [SonarQube Cloud](https://sonarcloud.io) as the gate.
Built for the WeMakeDevs **Night Shift** hackathon (17–23 Dec 2026).

Nothing merges automatically. Every fix waits for a human in the morning,
next to an honest morning report.

## The crew

| Agent | Job |
|---|---|
| **Scout** | Reads SonarQube Cloud issues (or scans the target locally), dedupes, ranks safest fixes first: severity, then effort. |
| **Fixer** | Hands exactly one ranked issue per cycle to `tirion --prompt`, captures output + `git diff --stat`. Never commits, merges, or pushes. |
| **Gatekeeper** | Checks the SonarQube quality gate, checkpoints progress after every step, writes `runs/morning-report.md`. |

Agents run on Omega (`@future-agi/omega-core`, `OmegaRuntime`). The default
model is Omega's free built-in `echo`, so the crew runs keyless; connect a real
model with `omega setup` and set `OMEGA_MODEL`.

## Quickstart

```bash
npm install
npm test                      # offline unit tests
node src/index.js --once --dry-run   # one cycle, no code touched
```

Dry-run records the exact `tirion --prompt …` command Fixer would run.
Drop `--dry-run` to let Tirion actually fix the top issue in `TARGET_DIR`
(default `sample-service/`, a tiny codebase with deliberate tech debt).

## The night shift (6 hours, unattended)

```bash
cp .env.example .env   # set SONAR_PROJECT_KEY etc.
INTERVAL_MINUTES=15 DURATION_HOURS=6 npm start
```

Every step appends a timestamped JSON line to `runs/night-shift.log` and
checkpoints to `runs/state.json` (atomic write). The morning report lands in
`runs/morning-report.md` after every cycle.

## Pull-the-plug test

```bash
npm start          # let it run a cycle or two
# kill it mid-job (Ctrl+C, kill -9, close the terminal…)
npm start          # resumes from runs/state.json — finished fixes are not repeated
```

Verified: killed mid-shift after cycle 1, restart logged
`resumed-from-checkpoint` and moved to the next issue.

## SonarQube Cloud

1. Create the public GitHub repo, sign up at sonarcloud.io with GitHub (free
   for public projects), import the repo.
2. `sonar-project.properties` is already in the repo root; automatic analysis
   checks `main` on every push.
3. Set `SONAR_PROJECT_KEY` so Scout reads real SonarQube issues and
   Gatekeeper reports the real quality-gate status.

## Configuration

See `.env.example`: `SONAR_PROJECT_KEY`, `SONAR_TOKEN`, `TARGET_DIR`,
`INTERVAL_MINUTES`, `DURATION_HOURS`, `OMEGA_MODEL`.

## Safety rules

- One issue per cycle, smallest safe change, behavior identical.
- No commits, no merges, no pushes — human approval in the morning.
- Checkpoint after every step; a crash never repeats a finished fix.
- The morning report admits failures and a non-OK gate, not just wins.
