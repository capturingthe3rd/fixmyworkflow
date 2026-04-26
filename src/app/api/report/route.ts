import { NextRequest, NextResponse } from "next/server";
import { directReportGenerator } from "@/lib/report-generators/direct";
import { managedAgentsReportGenerator } from "@/lib/report-generators/managed-agents";
import type { Message } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RequestBody {
  messages: Message[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RequestBody;
    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const useManaged = process.env.USE_MANAGED_AGENTS === "true";
    const generator = useManaged ? managedAgentsReportGenerator : directReportGenerator;

    try {
      const report = await generator.generateReport(body.messages);
      return NextResponse.json(report);
    } catch (err) {
      if (useManaged) {
        console.error("managed-agents path failed, falling back to direct:", err);
        const report = await directReportGenerator.generateReport(body.messages);
        return NextResponse.json(report);
      }
      throw err;
    }
  } catch (err) {
    console.error("report route error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "unknown error" },
      { status: 500 },
    );
  }
}
