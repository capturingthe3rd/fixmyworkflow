#!/usr/bin/env tsx
/**
 * One-time setup: provisions the Managed Agents environment + agents for fixmyworkflow.
 *
 * Run: npm run setup:agents
 *
 * Writes .agents.json (gitignored) with agent IDs and versions. If the file exists,
 * this script will update existing agents instead of creating new ones (which would
 * accumulate orphaned agents).
 *
 * Reference: https://docs.claude.com/en/docs/managed-agents/overview
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { ORCH_SYSTEM_PROMPT } from "../src/ai/orch-prompt.js";
import { OPS_SPECIALIST_SYSTEM_PROMPT } from "../src/ai/specialists/ops.js";

const MODEL = "claude-opus-4-7";
const REGISTRY_PATH = join(process.cwd(), ".agents.json");

type Registry = {
  environment_id: string;
  orch: { id: string; version: number };
  specialists: {
    ops: { id: string; version: number };
  };
  created_at: string;
  updated_at?: string;
  model: string;
};

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("❌ ANTHROPIC_API_KEY not set. Add it to .env.local and try again.");
    process.exit(1);
  }

  const client = new Anthropic();
  const existing: Registry | null = existsSync(REGISTRY_PATH)
    ? (JSON.parse(readFileSync(REGISTRY_PATH, "utf-8")) as Registry)
    : null;

  console.log(existing ? "🔄 Updating existing agents..." : "🚀 Creating agents for the first time...");

  // 1. Environment — cloud container where the agents' tools execute
  let environmentId: string;
  if (existing?.environment_id) {
    environmentId = existing.environment_id;
    console.log(`   environment:  ${environmentId} (reused)`);
  } else {
    const env = await client.beta.environments.create({
      name: "fixmyworkflow-prod",
      config: {
        type: "cloud",
        networking: { type: "unrestricted" },
      },
    });
    environmentId = env.id;
    console.log(`   environment:  ${environmentId} (created)`);
  }

  // 2. Orch — the user-facing orchestrator
  let orch: { id: string; version: number };
  if (existing?.orch?.id) {
    const updated = await client.beta.agents.update(existing.orch.id, {
      model: MODEL,
      system: ORCH_SYSTEM_PROMPT,
      tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
    });
    orch = { id: updated.id, version: updated.version };
    console.log(`   orch:         ${orch.id} v${orch.version} (updated)`);
  } else {
    const created = await client.beta.agents.create({
      name: "Orch — fixmyworkflow orchestrator",
      model: MODEL,
      system: ORCH_SYSTEM_PROMPT,
      tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
    });
    orch = { id: created.id, version: created.version };
    console.log(`   orch:         ${orch.id} v${orch.version} (created)`);
  }

  // 3. Ops Specialist — Day 1 proof of pattern
  let ops: { id: string; version: number };
  if (existing?.specialists?.ops?.id) {
    const updated = await client.beta.agents.update(existing.specialists.ops.id, {
      model: MODEL,
      system: OPS_SPECIALIST_SYSTEM_PROMPT,
      tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
    });
    ops = { id: updated.id, version: updated.version };
    console.log(`   ops:          ${ops.id} v${ops.version} (updated)`);
  } else {
    const created = await client.beta.agents.create({
      name: "Ops Specialist — fixmyworkflow",
      model: MODEL,
      system: OPS_SPECIALIST_SYSTEM_PROMPT,
      tools: [{ type: "agent_toolset_20260401", default_config: { enabled: true } }],
    });
    ops = { id: created.id, version: created.version };
    console.log(`   ops:          ${ops.id} v${ops.version} (created)`);
  }

  const now = new Date().toISOString();
  const registry: Registry = {
    environment_id: environmentId,
    orch,
    specialists: { ops },
    created_at: existing?.created_at ?? now,
    updated_at: now,
    model: MODEL,
  };
  writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2) + "\n");
  console.log(`\n✅ Registry written to ${REGISTRY_PATH}`);
  console.log(`   (also set these env vars in Vercel for production:)`);
  console.log(`   ENVIRONMENT_ID=${environmentId}`);
  console.log(`   ORCH_AGENT_ID=${orch.id}`);
  console.log(`   ORCH_AGENT_VERSION=${orch.version}`);
  console.log(`   OPS_AGENT_ID=${ops.id}`);
  console.log(`   OPS_AGENT_VERSION=${ops.version}`);
}

main().catch((err) => {
  console.error("❌ Setup failed:", err);
  process.exit(1);
});
