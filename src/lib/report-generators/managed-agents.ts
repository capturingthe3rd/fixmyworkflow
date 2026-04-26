import type { Message, Report, ReportGenerator } from "../types";

export const managedAgentsReportGenerator: ReportGenerator = {
  async generateReport(_messages: Message[]): Promise<Report> {
    throw new Error("Managed Agents report generator not yet implemented");
  },
};
