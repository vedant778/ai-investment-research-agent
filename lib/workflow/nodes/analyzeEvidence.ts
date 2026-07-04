import { AnalyzeEvidenceSchema } from "../../llm/schemas";
import { getPrimaryLLM } from "../../llm/provider";
import { EvidenceSource } from "../state";

export async function analyzeEvidence(state: {
  ticker: string;
  companyName: string;
  evidence: EvidenceSource[];
  warnings?: string[];
}) {
  const ticker = state.ticker.toUpperCase().trim();
  const warnings = [...(state.warnings || [])];

  // Structured mocks for local runs when API keys are absent or failed
  const mockAnalysisDb: Record<string, { strengths: string[]; risks: string[]; conflicts: string[] }> = {
    AAPL: {
      strengths: [
        "Strong brand equity and ecosystem lock-in keeps device retention extremely high.",
        "High-margin Services division (App Store, iCloud, Music) offsets cyclical hardware sales."
      ],
      risks: [
        "Global regulatory crackdowns on App Store fees pose risk to Services margins.",
        "Saturation in the smartphone market decelerating top-line revenue growth."
      ],
      conflicts: [
        "Press releases claim strong recovery in key Asian markets, while third-party supply chain checkers report scale-backs in production orders."
      ],
    },
    MSFT: {
      strengths: [
        "Dominant enterprise market share via Windows, Office, and Azure infrastructure.",
        "First-mover advantage in commercial AI applications through OpenAI partnership."
      ],
      risks: [
        "Escalating infrastructure capex for GPU compute could compress short-term operating cash flows.",
        "Regulatory anti-trust scrutiny over cloud bundles and browser packaging."
      ],
      conflicts: [
        "Management guides for continued high demand for AI products, whereas tech surveys show slow employee adoption rates."
      ],
    },
    TSLA: {
      strengths: [
        "Vertical integration in batteries and motors keeps costs below legacy competitors.",
        "Large-scale Supercharger network creates a distinct infrastructure moat."
      ],
      risks: [
        "Declining average selling price (ASP) of vehicles squeezing automotive margins.",
        "Extended delays in high-volume production of next-generation affordable models."
      ],
      conflicts: [
        "Marketing materials promise immediate commercial robotaxi capabilities, while regulatory filings detail ongoing crash investigations."
      ],
    },
    NVDA: {
      strengths: [
        "Dominant market leadership in enterprise semiconductor hardware and graphic processors.",
        "High operating margins and scaling data center division support ongoing product innovation."
      ],
      risks: [
        "Supply chain dependency on a limited set of microchip fabrication foundries.",
        "Rivalry from proprietary custom silicon programs developed by major hyperscaler clients."
      ],
      conflicts: [
        "Enterprise guidance indicates persistent chip supply backlogs, while third-party trade studies suggest risk of inventory corrections."
      ],
    }
  };

  let errorMsg = "";
  let result = null;

  if (process.env.GEMINI_API_KEY) {
    try {
      const llm = getPrimaryLLM();
      const structuredLlm = llm.withStructuredOutput(AnalyzeEvidenceSchema);
      
      const evidenceText = state.evidence
        .map((ev, i) => `[Evidence Source ${i + 1}]\nTitle: ${ev.title}\nSource: ${ev.source}\nDate: ${ev.timestamp || "N/A"}`)
        .join("\n\n");
      
      const prompt = `You are a financial analysis assistant.
Analyze the qualitative evidence for ${state.companyName} (${ticker}).
Extract:
1. Core business and financial strengths.
2. Direct risks and challenges.
3. Conflicting data points or contradictions within sources.

IMPORTANT EVIDENCE LIMITATION:
You are only supplied with news headlines and source metadata:
${evidenceText || "No qualitative text gathered."}

Do not extrapolate beyond the provided information. Do not make claims requiring full article text or use unsupported model memory as fact. Distinguish facts from interpretation.
Return output matching the schema validation rules.`;

      // LLM Retry logic: Try twice (retry once)
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          result = await structuredLlm.invoke(prompt);
          if (result) break;
        } catch (err: any) {
          console.warn(`LLM analyzeEvidence attempt ${attempt} failed:`, err);
          errorMsg = err.message || String(err);
        }
      }
    } catch (outerErr: any) {
      console.warn("LLM analyzeEvidence outer error:", outerErr);
      errorMsg = outerErr.message || String(outerErr);
    }
  }

  if (result) {
    return {
      strengths: result.strengths || [],
      risks: result.risks || [],
      conflicts: result.conflicts || [],
    };
  }

  // Pre-configured mocks if no key is set or call fails
  if (mockAnalysisDb[ticker]) {
    if (errorMsg) {
      warnings.push(`AI qualitative analysis failed: ${errorMsg}. Fallback to local demo profile applied.`);
    }
    return {
      ...mockAnalysisDb[ticker],
      warnings,
    };
  }

  // Safe transparent behavior for unknown companies: do not fabricate
  warnings.push(
    errorMsg 
      ? `AI qualitative analysis failed: ${errorMsg}. Proceeding with empty qualitative properties.`
      : "No live LLM key configured and no synthetic profile exists. Proceeding with empty qualitative properties."
  );

  return {
    strengths: [],
    risks: [],
    conflicts: [],
    warnings,
  };
}
