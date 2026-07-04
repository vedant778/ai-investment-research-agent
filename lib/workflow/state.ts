import { Annotation } from "@langchain/langgraph";

export interface EvidenceSource {
  title: string;
  url: string;
  source: string;
  timestamp?: string;
  isDemoData: boolean;
}

export interface FinancialMetrics {
  debtToEquity?: number;
  currentRatio?: number;
  revenueGrowth?: number;
  earningsGrowth?: number;
  netMargin?: number;
  peRatio?: number;
}

export const ResearchStateAnnotation = Annotation.Root({
  // Inputs & Identifiers
  query: Annotation<string>(),
  ticker: Annotation<string>(),
  companyName: Annotation<string>(),
  resolved: Annotation<boolean>(),
  sector: Annotation<string>(),
  industry: Annotation<string>(),

  // Evidence
  metrics: Annotation<FinancialMetrics>(),
  evidence: Annotation<EvidenceSource[]>(),
  warnings: Annotation<string[]>(),
  isLiveSourced: Annotation<boolean>(),

  // LLM Qualitative Analysis
  strengths: Annotation<string[]>(),
  risks: Annotation<string[]>(),
  conflicts: Annotation<string[]>(),

  // Deterministic Decision details
  score: Annotation<number>(),
  confidence: Annotation<number>(),
  decision: Annotation<"INVEST" | "PASS" | null>(),
  dataMode: Annotation<"LIVE" | "SYNTHETIC_DEMO" | "INSUFFICIENT">(),

  // Final Outputs
  reportHtml: Annotation<string>(),
  reportSummary: Annotation<string>(),
  reportThesis: Annotation<string>(),
  reportBullCase: Annotation<string[]>(),
  reportBearCase: Annotation<string[]>(),
  reportLimitations: Annotation<string[]>(),
  error: Annotation<string>(),
});
