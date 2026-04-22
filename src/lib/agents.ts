import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Shape of .agents.json — written by scripts/setup-agents.ts after first-time setup.
 * One persistent environment + one persistent agent per role. Sessions are ephemeral
 * and created per user conversation.
 */
export type AgentRegistry = {
  environment_id: string;
  orch: { id: string; version: number };
  specialists: {
    ops: { id: string; version: number };
    // finance, marketing, cx, tech, research — added in Day 2
  };
  created_at: string;
  model: string;
};

let cached: AgentRegistry | null = null;

/**
 * Load agent IDs. Prefers environment variables (useful for Vercel) and falls back
 * to .agents.json for local dev. Throws a helpful error if nothing is found.
 */
export function loadAgentRegistry(): AgentRegistry {
  if (cached) return cached;

  // Env-var path (Vercel / prod)
  const envId = process.env.ENVIRONMENT_ID;
  const orchId = process.env.ORCH_AGENT_ID;
  const orchVersion = process.env.ORCH_AGENT_VERSION;
  const opsId = process.env.OPS_AGENT_ID;
  const opsVersion = process.env.OPS_AGENT_VERSION;

  if (envId && orchId && orchVersion && opsId && opsVersion) {
    cached = {
      environment_id: envId,
      orch: { id: orchId, version: Number(orchVersion) },
      specialists: {
        ops: { id: opsId, version: Number(opsVersion) },
      },
      created_at: "env",
      model: "claude-opus-4-7",
    };
    return cached;
  }

  // File path (local dev)
  try {
    const p = join(process.cwd(), ".agents.json");
    const raw = readFileSync(p, "utf-8");
    cached = JSON.parse(raw) as AgentRegistry;
    return cached;
  } catch {
    throw new Error(
      "No agent registry found. Run `npm run setup:agents` to provision agents, " +
        "or set ENVIRONMENT_ID / ORCH_AGENT_ID / ORCH_AGENT_VERSION / OPS_AGENT_ID / OPS_AGENT_VERSION env vars."
    );
  }
}
