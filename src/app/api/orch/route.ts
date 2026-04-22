/**
 * POST /api/orch
 *
 * Creates or resumes an Orch session and streams Managed Agents events back
 * to the client as Server-Sent Events.
 *
 * Request body: { sessionId?: string, message: string }
 *   - First call: omit sessionId. Response includes session.id in the first event.
 *   - Subsequent calls: pass the sessionId you got back.
 *
 * Response: SSE stream. Each event is either { type: "agent.text", text } or
 * { type: "session.idle" } or { type: "session.id", id }.
 *
 * This is Day 1 scaffolding — the specialist-delegation logic (Orch calling Ops,
 * Finance, etc.) lands Day 2.
 */
import { anthropic } from "@/lib/anthropic";
import { loadAgentRegistry } from "@/lib/agents";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const registry = loadAgentRegistry();
  const body = (await req.json()) as { sessionId?: string; message: string };

  if (!body.message || typeof body.message !== "string") {
    return new Response(JSON.stringify({ error: "message is required" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  // 1. Create or reuse session
  let sessionId = body.sessionId;
  if (!sessionId) {
    const session = await anthropic.beta.sessions.create({
      agent: { type: "agent", id: registry.orch.id, version: registry.orch.version },
      environment_id: registry.environment_id,
      title: "Orch consultation",
    });
    sessionId = session.id;
  }

  // 2. Stream-first: open stream, THEN send the message, so we don't miss early events
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const write = (event: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      // Tell the client the session ID (so it can pass it back on next turn)
      write({ type: "session.id", id: sessionId });

      try {
        const [, ] = await Promise.all([
          (async () => {
            // Correct path: client.beta.sessions.events.stream(sessionId)
            const s = await anthropic.beta.sessions.events.stream(sessionId!);
            for await (const ev of s) {
              if (ev.type === "agent.message") {
                for (const block of ev.content) {
                  if (block.type === "text") {
                    write({ type: "agent.text", text: block.text });
                  }
                }
              } else if (ev.type === "session.status_idle") {
                write({ type: "session.idle" });
                break;
              } else if (ev.type === "session.status_terminated") {
                write({ type: "session.terminated" });
                break;
              }
            }
          })(),
          anthropic.beta.sessions.events.send(sessionId!, {
            events: [
              {
                type: "user.message",
                content: [{ type: "text", text: body.message }],
              },
            ],
          }),
        ]);
      } catch (err) {
        write({ type: "error", message: err instanceof Error ? err.message : "unknown error" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
