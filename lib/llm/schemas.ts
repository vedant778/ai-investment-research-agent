import { z } from "zod";

// Schema for Node 1: resolveCompany LLM resolution helper (if LLM is used)
export const ResolveCompanySchema = z.object({
  ticker: z.string().toUpperCase().trim().optional(),
  companyName: z.string().trim().optional(),
  resolved: z.boolean(),
  ambiguityDetected: z.boolean(),
  message: z.string().optional(),
});

export type ResolveCompanyOutput = z.infer<typeof ResolveCompanySchema>;

// Schema for Node 3: analyzeEvidence LLM analysis output
export const AnalyzeEvidenceSchema = z.object({
  strengths: z.array(z.string().trim()).describe("List of qualitative business/financial strengths"),
  risks: z.array(z.string().trim()).describe("List of qualitative risks or negative business developments"),
  conflicts: z.array(z.string().trim()).describe("List of contradictory or conflicting statements in the evidence"),
});

export type AnalyzeEvidenceOutput = z.infer<typeof AnalyzeEvidenceSchema>;

// Schema for Node 5: generateReport synthesis output
export const GenerateReportSchema = z.object({
  reportSummary: z.string().trim().describe("Short 2-3 sentence executive summary of the decision"),
  thesis: z.string().trim().describe("The core investment thesis explaining why the INVEST, PASS, or null/insufficient-evidence decision was made"),
  bullCase: z.array(z.string().trim()).describe("Key positive drivers or business moats supporting the investment case"),
  bearCase: z.array(z.string().trim()).describe("Key risks, challenges, or negative pressures threatening the investment case"),
  limitations: z.array(z.string().trim()).describe("Key limitations of the analysis, data quality notes, or missing data gaps to declare"),
});

export type GenerateReportOutput = z.infer<typeof GenerateReportSchema>;
