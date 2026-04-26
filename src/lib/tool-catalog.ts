import type { Category, ToolEntry } from "./types";

export const TOOL_CATALOG: ToolEntry[] = [
  // OPS
  {
    name: "Make.com",
    category: "OPS",
    description: "Visual automation builder. Connects 1,500+ apps without code.",
    costMonthly: { php: "₱500-1,500", usd: "$9-29" },
    idealUseCase: "Automating recurring workflows across multiple apps (e.g., Shopify order to Sheets to Slack to email).",
  },
  {
    name: "n8n",
    category: "OPS",
    description: "Self-hostable automation. More control than Make, slightly steeper learning curve.",
    costMonthly: { php: "Free (self-host) or ₱1,200+", usd: "Free or $24+" },
    idealUseCase: "Privacy-sensitive automations or when you want to own the infra.",
  },
  {
    name: "Zapier",
    category: "OPS",
    description: "The grandparent of automation. Largest app library, simplest to start.",
    costMonthly: { php: "₱1,000-2,500", usd: "$20-50" },
    idealUseCase: "Quick wins where you need a single trigger to a single action with minimal logic.",
  },
  {
    name: "Sheets + Apps Script",
    category: "OPS",
    description: "Google Sheets is a database when you stop pretending it isn't. Apps Script makes it programmable.",
    costMonthly: { php: "Free", usd: "Free" },
    idealUseCase: "Internal dashboards, simple CRMs, or scheduled jobs without paying for SaaS.",
  },

  // FINANCE
  {
    name: "Wave",
    category: "FINANCE",
    description: "Free accounting that handles invoicing, expenses, and basic books for free.",
    costMonthly: { php: "Free", usd: "Free" },
    idealUseCase: "Solo operators or sub-10-person teams who don't need full enterprise accounting.",
  },
  {
    name: "Xero",
    category: "FINANCE",
    description: "Cloud accounting that scales. Better than QuickBooks for small SEA teams.",
    costMonthly: { php: "₱1,500-3,500", usd: "$30-65" },
    idealUseCase: "When Wave runs out of room and you need real reporting and reconciliation.",
  },
  {
    name: "Stripe",
    category: "FINANCE",
    description: "Take payments online, see your money in real time. The dashboard is the analytics.",
    costMonthly: { php: "Per-transaction (3.9% + ₱15)", usd: "Per-transaction (2.9% + $0.30)" },
    idealUseCase: "Online sales, subscriptions, or quote-to-pay flows where speed-to-payment matters.",
  },

  // MARKETING
  {
    name: "Custom GPT",
    category: "MARKETING",
    description: "A ChatGPT bot trained on your brand voice. Drafts captions, emails, ad copy in your tone.",
    costMonthly: { php: "₱1,200", usd: "$20" },
    idealUseCase: "Solo founders who write all their own copy and need to 5x output without losing voice.",
  },
  {
    name: "Notion + AI",
    category: "MARKETING",
    description: "Content calendar, brand book, draft pipeline. AI inside the doc edits as you go.",
    costMonthly: { php: "₱500-1,200", usd: "$10-20" },
    idealUseCase: "Two-to-five person content teams that need a single source of truth and AI-assisted drafting.",
  },
  {
    name: "Buffer",
    category: "MARKETING",
    description: "Schedule social posts across platforms. Boring, reliable.",
    costMonthly: { php: "Free or ₱400+", usd: "Free or $6+" },
    idealUseCase: "Anyone posting to 2+ social platforms manually who just wants to schedule and forget.",
  },

  // CX
  {
    name: "Cal.com",
    category: "CX",
    description: "Open-source scheduling. Like Calendly but you own it.",
    costMonthly: { php: "Free or ₱700+", usd: "Free or $12+" },
    idealUseCase: "Service businesses (consultants, salons, clinics) where booking is the bottleneck.",
  },
  {
    name: "Crisp",
    category: "CX",
    description: "Live chat plus a shared inbox plus a knowledge base. SEA-friendly pricing.",
    costMonthly: { php: "Free or ₱1,200+", usd: "Free or $25+" },
    idealUseCase: "When customer messages come from 4 different platforms and you can't keep up.",
  },
  {
    name: "Custom RAG chatbot",
    category: "CX",
    description: "A chatbot trained on your FAQs, policies, and past tickets. Answers 80% so you handle the 20%.",
    costMonthly: { php: "₱2,000-5,000", usd: "$40-100" },
    idealUseCase: "When the same 10 customer questions are eating your day and a real human only needs to step in for edge cases.",
  },

  // TECH
  {
    name: "Supabase",
    category: "TECH",
    description: "Postgres database, auth, storage, and realtime. The backend you'd build if you had to build one.",
    costMonthly: { php: "Free or ₱1,200+", usd: "Free or $25+" },
    idealUseCase: "Founders building a real product who need a backend that scales without becoming a job.",
  },
  {
    name: "Vercel",
    category: "TECH",
    description: "Deploy in one click. The frontend platform that just works.",
    costMonthly: { php: "Free or ₱1,000+", usd: "Free or $20+" },
    idealUseCase: "Anyone shipping a web app or marketing site who doesn't want to think about hosting.",
  },
  {
    name: "Railway",
    category: "TECH",
    description: "Deploy any backend in minutes. Pay for what you use.",
    costMonthly: { php: "₱250-1,500", usd: "$5-30" },
    idealUseCase: "Backends, workers, or databases that don't fit on Vercel's serverless model.",
  },
  {
    name: "Cursor / Claude Code",
    category: "TECH",
    description: "AI pair-programming inside your editor. Ship faster without hiring.",
    costMonthly: { php: "₱1,200", usd: "$20" },
    idealUseCase: "Founders who can read code but don't want to write every line themselves.",
  },
];

export function toolsByCategory(category: Category): ToolEntry[] {
  return TOOL_CATALOG.filter((t) => t.category === category);
}

export function findTool(name: string): ToolEntry | undefined {
  return TOOL_CATALOG.find((t) => t.name === name);
}
