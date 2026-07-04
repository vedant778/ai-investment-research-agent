import { ResolveCompanySchema } from "../../llm/schemas";
import { getPrimaryLLM } from "../../llm/provider";

export async function resolveCompany(state: { query: string }) {
  const query = (state.query || "").trim();
  if (!query) {
    return {
      resolved: false,
      error: "Input query cannot be empty.",
    };
  }

  if (query.length > 100) {
    return {
      resolved: false,
      error: "Query exceeds the maximum allowed length of 100 characters.",
    };
  }

  // Basic deterministic resolver for standard test companies to enable API key-less runs
  const mockResolutionDb: Record<string, { ticker: string; companyName: string }> = {
    aapl: { ticker: "AAPL", companyName: "Apple Inc." },
    apple: { ticker: "AAPL", companyName: "Apple Inc." },
    msft: { ticker: "MSFT", companyName: "Microsoft Corporation" },
    microsoft: { ticker: "MSFT", companyName: "Microsoft Corporation" },
    tsla: { ticker: "TSLA", companyName: "Tesla, Inc." },
    tesla: { ticker: "TSLA", companyName: "Tesla, Inc." },
    nvda: { ticker: "NVDA", companyName: "NVIDIA Corporation" },
    nvidia: { ticker: "NVDA", companyName: "NVIDIA Corporation" },
  };

  const lookupKey = query.toLowerCase();
  if (mockResolutionDb[lookupKey]) {
    return {
      ticker: mockResolutionDb[lookupKey].ticker,
      companyName: mockResolutionDb[lookupKey].companyName,
      resolved: true,
      error: "",
    };
  }

  // LLM Resolution Attempt if API Key is configured
  if (process.env.GEMINI_API_KEY) {
    try {
      const llm = getPrimaryLLM();
      const structuredLlm = llm.withStructuredOutput(ResolveCompanySchema);
      const prompt = `You are a financial company resolution agent.
Resolve the following query into a stock ticker symbol and official company name: "${query}".
If the query is a company name, find its primary stock ticker on a major public exchange.
If the query is a stock ticker, find the corresponding company name.
If it is a private company, or an invalid/unsupported entity, resolve 'resolved' as false with a clear explanation in 'message'.
Ensure output adheres strictly to the validation schema.`;
      
      const result = await structuredLlm.invoke(prompt);
      
      if (result.resolved && result.ticker) {
        return {
          ticker: result.ticker,
          companyName: result.companyName || result.ticker,
          resolved: true,
          error: "",
        };
      } else {
        return {
          resolved: false,
          error: result.message || `Could not resolve company details for "${query}".`,
        };
      }
    } catch (e: any) {
      console.warn("LLM resolveCompany failed:", e);
      return {
        resolved: false,
        error: `Company resolution failed due to an internal AI provider error: ${e.message || e}`,
      };
    }
  }

  return {
    resolved: false,
    error: `Could not resolve company: "${query}". Please enter a supported demo company (Apple, Microsoft, Tesla, NVIDIA) or configure the GEMINI_API_KEY for live resolution.`,
  };
}
