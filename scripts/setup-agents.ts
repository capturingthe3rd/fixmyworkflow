#!/usr/bin/env tsx
/**
 * One-time setup: provisions 1 Managed Agents environment + 5 specialist agents
 * (Ops, Finance, Marketing, CX, Tech). The Orch interview and synthesizer stay
 * as direct Anthropic API calls; only the parallel specialist consultations run
 * as Managed Agents to qualify for the prize lane.
 *
 * Run: npm run setup:agents
 *
 * Writes .agents.json (gitignored) with agent IDs and versions. If the file
 * exists, this script updates existing agents instead of creating new ones.
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import {
  OPS_SPECIALIST_PROMPT,
  FINANCE_SPECIALIST_PROMPT,
  MARKETING_SPECIALIST_PROMPT,
  CX_SPECIALIST_PROMPT,
  TECH_SPECIALIST_PROMPT,
} from "../src/lib/specialists.js";

const MODEL = "claude-opus-4-7";
const REGISTRY_PATH = join(process.cwd(), ".agents.json");

type AgentRef = { id: string; version: number };

type Registry = {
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

const SPECIALIST_DEFS = [
  { key: "ops" as const, name: "Ops Specialist — fixmyworkflow", prompt: OPS_SPECIALIST_PROMPT },
  { key: "finance" as const, name: "Finance Specialist — fixmyworkflow", prompt: FINANCE_SPECIALIST_PROMPT },
  { key: "marketing" as const, name: "Marketing Specialist — fixmyworkflow", prompt: MARKETING_SPECIALIST_PROMPT },
  { key: "cx" as const, name: "CX Specialist — fixmyworkflow", prompt: CX_SPECIALIST_PROMPT },
  { key: "tech" as const, name: "Tech Specialist — fixmyworkflow", prompt: TECH_SPECIALIST_PROMPT },
];

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    const envPath = join(process.cwd(), ".env.local");
    if (existsSync(envPath)) {
      const env = readFileSync(envPath, "utf-8");
      const match = env.match(/^ANTHROPIC_API_KEY=(.+)$/m);
      if (match) {
        process.env.ANTHROPIC_API_KEY = match[1].trim();
      }
    }
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("❌ ANTHROPIC_API_KEY not set. Add it to .env.local and try again.");
    process.exit(1);
  }

  const client = new Anthropic();
  const existing: Registry | null = existsSync(REGISTRY_PATH)
    ? (JSON.parse(readFileSync(REGISTRY_PATH, "utf-8")) as Registry)
    : null;

  console.log(existing ? "🔄 Updating existing agents..." : "🚀 Creating agents for the first time...");

  // 1. Environment
  let environmentId: string;
  if (existing?.environment_id) {
    environmentId = existing.environment_id;
    console.log(`   environment: ${environmentId} (reused)`);
  } else {
    const env = await client.beta.environments.create({
      name: "fixmyworkflow-prod",
      config: {
        type: "cloud",
        networking: { type: "unrestricted" },
      },
    });
    environmentId = env.id;
    console.log(`   environment: ${environmentId} (created)`);
  }

  // 2. Specialist agents — 5 in parallel
  const agentRefs = await Promise.all(
    SPECIALIST_DEFS.map(async (def) => {
      const existingRef = existing?.specialists?.[def.key];
      if (existingRef?.id) {
        const updated = await client.beta.agents.update(existingRef.id, {
          model: MODEL,
          system: def.prompt,
          tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
        });
        console.log(`   ${def.key.padEnd(10)} ${updated.id} v${updated.version} (updated)`);
        return { key: def.key, ref: { id: updated.id, version: updated.version } };
      } else {
        const created = await client.beta.agents.create({
          name: def.name,
          model: MODEL,
          system: def.prompt,
          tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
        });
        console.log(`   ${def.key.padEnd(10)} ${created.id} v${created.version} (created)`);
        return { key: def.key, ref: { id: created.id, version: created.version } };
      }
    }),
  );

  const specialists = agentRefs.reduce(
    (acc, { key, ref }) => {
      acc[key] = ref;
      return acc;
    },
    {} as Registry["specialists"],
  );

  const now = new Date().toISOString();
  const registry: Registry = {
    environment_id: environmentId,
    specialists,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    model: MODEL,
  };
  writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2) + "\n");
  console.log(`\n✅ Registry written to ${REGISTRY_PATH}`);
  console.log(`\n   For Vercel production env vars:`);
  console.log(`   ENVIRONMENT_ID=${environmentId}`);
  for (const def of SPECIALIST_DEFS) {
    const ref = specialists[def.key];
    console.log(`   ${def.key.toUpperCase()}_AGENT_ID=${ref.id}`);
    console.log(`   ${def.key.toUpperCase()}_AGENT_VERSION=${ref.version}`);
  }
}

main().catch((err) => {
  console.error("❌ Setup failed:", err);
  process.exit(1);
});
