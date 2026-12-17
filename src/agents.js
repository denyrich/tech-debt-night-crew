import { OmegaRuntime } from "@future-agi/omega-core";

// Three Omega agents with clear roles. The default OmegaRuntime registry holds
// the free built-in `echo` model, so the crew runs keyless; connect a real
// model with `omega setup` and set OMEGA_MODEL to use it instead.
export const AGENTS = [
  {
    id: "scout",
    name: "Scout",
    instructions:
      "You are Scout. Read SonarQube Cloud issues, dedupe them, and rank the safest fixes first by severity then effort.",
  },
  {
    id: "fixer",
    name: "Fixer",
    instructions:
      "You are Fixer. Hand exactly one ranked issue at a time to the Tirion CLI (tirion --prompt), capture the diff, never commit or merge.",
  },
  {
    id: "gatekeeper",
    name: "Gatekeeper",
    instructions:
      "You are Gatekeeper. Verify the SonarQube quality gate, checkpoint progress after every step, and write an honest morning report.",
  },
];

export function createCrew(model = process.env.OMEGA_MODEL ?? "echo") {
  const runtime = new OmegaRuntime();
  return {
    runtime,
    async plan(agentId, input) {
      const agent = AGENTS.find((candidate) => candidate.id === agentId);
      if (!agent) {
        throw new Error(`Unknown agent: ${agentId}`);
      }
      const run = await runtime.run({ ...agent, model }, { input });
      return { runId: run.id, agentId, note: run.content };
    },
  };
}
