import { readFileSync } from "node:fs";
import { join } from "node:path";

export type AgentRef = { id: string; version: number };

export type AgentRegistry = {
  environment_id: string;
  specialists: {
    ops: AgentRef;
    finance: AgentRef;
    marketing: AgentRef;
    cx: AgentRef;
    tech: AgentRef;
  };
  created_at: string;
  updated_at?: string;
  model: string;
};

let cached: AgentRegistry | null = null;

const SPECIALIST_KEYS = ["ops", "finance", "marketing", "cx", "tech"] as const;
type SpecialistKey = (typeof SPECIALIST_KEYS)[number];

function envRegistry(): AgentRegistry | null {
  const envId = process.env.ENVIRONMENT_ID;
  if (!envId) return null;
  const specialists = {} as AgentRegistry["specialists"];
  for (const key of SPECIALIST_KEYS) {
    const upper = key.toUpperCase();
    const id = process.env[`${upper}_AGENT_ID`];
    const version = process.env[`${upper}_AGENT_VERSION`];
    if (!id || !version) return null;
    specialists[key as SpecialistKey] = { id, version: Number(version) };
  }
  return {
    environment_id: envId,
    specialists,
    created_at: "env",
    model: "claude-opus-4-7",
  };
}

export function loadAgentRegistry(): AgentRegistry {
  if (cached) return cached;

  const fromEnv = envRegistry();
  if (fromEnv) {
    cached = fromEnv;
    return cached;
  }

  try {
    const p = join(process.cwd(), ".agents.json");
    const raw = readFileSync(p, "utf-8");
    cached = JSON.parse(raw) as AgentRegistry;
    return cached;
  } catch {
    throw new Error(
      "No agent registry found. Run `npm run setup:agents` to provision agents, or set ENVIRONMENT_ID + (OPS|FINANCE|MARKETING|CX|TECH)_AGENT_ID/VERSION env vars.",
    );
  }
}
