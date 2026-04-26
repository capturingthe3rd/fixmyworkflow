export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface OrchResponse {
  reply: string;
  topicsCovered: number;
  ready: boolean;
}

export type Category = "OPS" | "FINANCE" | "MARKETING" | "CX" | "TECH";

export interface Move {
  category: Category;
  title: string;
  detail: string;
  costEstimate: string;
  tool: {
    name: string;
    why: string;
  };
}

export interface Report {
  moves: Move[];
}

export interface ReportGenerator {
  generateReport(messages: Message[]): Promise<Report>;
}

export interface ToolEntry {
  name: string;
  category: Category;
  description: string;
  costMonthly: { php: string; usd: string };
  idealUseCase: string;
}

export const MODEL = "claude-opus-4-7";
