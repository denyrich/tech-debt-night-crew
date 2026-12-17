import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function createLogger(logPath) {
  mkdirSync(dirname(logPath), { recursive: true });
  return {
    log(agent, event, detail = {}) {
      const entry = { ts: new Date().toISOString(), agent, event, ...detail };
      const line = JSON.stringify(entry);
      appendFileSync(logPath, `${line}\n`);
      try {
        process.stdout.write(`${line}\n`);
      } catch {
        // stdout closed (piped to head); file log already written
      }
      return entry;
    },
  };
}
