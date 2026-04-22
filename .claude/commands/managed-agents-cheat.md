---
description: Claude Managed Agents SDK reference — flow, gotchas, event types
---

Quick reference for the Managed Agents SDK (`@anthropic-ai/sdk@^0.90.0`). When you need deep help, invoke the `managed-agents-expert` subagent.

## The mandatory flow

```
1. environments.create (once)  →  env_...
2. agents.create (once per role, store ID + version)  →  agent_..., version: 1
3. sessions.create (per conversation, references agent by ID+version)  →  sesn_...
4. sessions.events.stream (SSE) + sessions.events.send (user msg) — concurrent
```

## Agent FIRST, session every run

- `agents.create({model, system, tools, mcp_servers, skills})` — ONCE. Store `.id` and `.version`.
- `sessions.create({agent: {type: "agent", id, version}, environment_id})` — every run.
- NEVER put `model`, `system`, or `tools` on a session body.
- To update an agent's behavior: `agents.update(id, {...})` — bumps version, existing sessions keep their pinned version.

## Event types (discriminated union on `type` field)

**Agent → you (stream):**
- `agent.message` — text chunks in `content[]` blocks (`type: "text"`)
- `agent.thinking` — reasoning output (may or may not stream depending on model config)
- `agent.tool_use` — built-in toolset call
- `agent.custom_tool_use` — YOUR custom tool invocation; session goes idle until you resolve it
- `agent.mcp_tool_use` — MCP tool call
- `agent.tool_result` / `agent.mcp_tool_result` — result blocks
- `session.status_idle` — agent stopped, waiting on you
- `session.status_running` — agent actively working
- `session.status_terminated` — session dead (done, error, or timeout)
- `session.error` — billing/rate/model errors

**You → agent (send):**
- `user.message` — normal text input, `content: [{type: "text", text: "..."}]`
- `user.custom_tool_result` — response to `agent.custom_tool_use`, includes `custom_tool_use_id`
- `user.tool_confirmation` — approve/deny a built-in `agent.tool_use`
- `user.interrupt` — cancel ongoing generation

## Gotchas that bit us

1. **SDK version.** `^0.78.0` has NO Managed Agents. Use `^0.90.0`+. Verify: `Object.keys(client.beta)` should include `agents`, `environments`, `sessions`, `vaults`.
2. **Stream path.** `client.beta.sessions.events.stream(sessionId)` — NOT `client.beta.sessions.stream()`.
3. **Send path.** `client.beta.sessions.events.send(sessionId, {events: [...]})`.
4. **Tool toolset string.** `type: "agent_toolset_20260401"` — dated version tag, don't change casually.
5. **Stream-first pattern.** Open the stream BEFORE or CONCURRENTLY WITH sending the user message. Otherwise early events get buffered in one batch.
6. **Scripts excluded from Next.js tsconfig.** `setup-agents.ts` uses Node `fs`/`path`; keep `scripts/` in tsconfig `exclude`.
7. **MCP auth → vaults.** `mcp_servers` on agent declares `{type, name, url}` only. Credentials go in `client.beta.vaults.credentials.create()` and attach via `session.vault_ids`.

## Tool config shapes

```ts
// Built-in agent toolset (bash, file ops, code exec inside the session container)
{ type: "agent_toolset_20260401", default_config: { enabled: true } }

// Custom tool (you provide the implementation via user.custom_tool_result)
{ type: "custom", name: "analyze_ops", description: "...", input_schema: {...} }

// MCP toolset (servers declared separately on agent.mcp_servers)
{ type: "mcp_toolset", mcp_server_name: "my-server" }
```

## Canonical docs

- [Managed Agents overview](https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/shared/managed-agents-overview.md) — read this if anything is unclear
- [TypeScript quickstart](https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/typescript/managed-agents/README.md)
- `node_modules/@anthropic-ai/sdk/resources/beta/sessions/events.d.ts` — event type definitions (ground truth)

**If in doubt:** invoke `managed-agents-expert` subagent. It knows this cold.
