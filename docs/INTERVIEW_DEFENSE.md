# Interview Defense Document

This document provides concise, clear, and technical answers to key questions about the design, implementation, and trade-offs of the AI Investment Research Agent.

---

### 1. Why Next.js?
Next.js provides a monolithic, production-grade framework that combines a React frontend with server-side Node.js API routes. This eliminates the overhead of managing a separate frontend and backend repository, provides server-side rendering for visual efficiency, and ensures API keys and secrets (like the Gemini API Key) remain securely on the server-side without leaking to the browser.

### 2. Why TypeScript?
TypeScript provides compile-time type safety and code auto-documentation, reducing runtime errors. It makes graph state transitions, Zod schemas, API responses, and React component props deterministic, which is crucial for financial analysis pipelines where structural changes can break the downstream scoring or report compilation.

### 3. Why LangGraph instead of a single LLM call?
A single LLM call trying to resolve, fetch, analyze, score, and write a report is highly prone to hallucination, formatting errors, and logic overrides. By breaking the pipeline into a 5-node state machine (LangGraph.js), we isolate each task:
- Node 1: Resolves company ticker.
- Node 2: Compiles metrics and RSS headlines.
- Node 3: Performs qualitative extraction.
- Node 4: Evaluates metrics with deterministic formulas.
- Node 5: Synthesizes the final report.
This modularity makes each step inspectable, testable, and robust.

### 4. What is graph state?
Graph state is the shared, annotated, type-safe data model that flows through the LangGraph workflow. Each node accepts the current state, performs its processing, and returns updates to specific state channels. This ensures a single source of truth across the whole pipeline.

### 5. What does each of the 5 nodes do?
1. **resolveCompany**: Maps the user's input query to a valid stock ticker symbol and company name using a local lookup database or LLM-based resolution.
2. **gatherEvidence**: Retrieves live financial summaries (financialData, defaultKeyStatistics, summaryDetail, summaryProfile) and RSS news feed headlines from Yahoo Finance.
3. **analyzeEvidence**: Invokes the LLM to extract qualitative business strengths, risks, and contradictions found in the gathered news headlines.
4. **scoreAndValidate**: Applies deterministic scoring weights to normalized ratios and applies a strict data-completeness gate.
5. **generateReport**: Compiles and edits the final structured research report properties (`thesis`, `bullCase`, `bearCase`, `limitations`).

### 6. Why deterministic scoring?
Financial evaluations must be consistent and audit-friendly. Deterministic formulas ensure that the same financial metrics always result in the same numerical score and risk adjustments, preventing models from hallucinating ratings or shifting scores arbitrarily due to prompt sensitivity.

### 7. Why should the LLM not choose the final decision freely?
If the LLM has free control over the `INVEST` or `PASS` decision, it can bypass hard financial criteria (such as negative cash flows or excessive leverage) due to optimistic marketing language or "recency bias" in model memory. The LLM must serve as a qualitative synthesizer, while the threshold recommendation is governed by deterministic, policy-coded parameters.

### 8. How are hallucinations reduced?
Hallucinations are minimized by:
- Enforcing an **Evidence Gate**: Restricting scoring decisions if data completeness is below 50% or if live sourcing fails.
- strict **Structured Outputs**: Using Zod schemas via `.withStructuredOutput()` to constrain LLM responses.
- Explicit prompt limitations: Restricting Node 3's qualitative analysis to only the news headlines provided in the state, explicitly prohibiting extrapolation.

### 9. What happens when live data fails?
If live Yahoo Finance fetching fails:
- For designated test tickers (`AAPL`, `MSFT`, `TSLA`, `NVDA`), the workflow falls back to local synthetic test profiles, clearly labeling them as `SYNTHETIC_DEMO` data and using neutral source designations.
- For unknown tickers, the node falls back to an `INSUFFICIENT` data mode with empty metrics, causing the Node 4 evidence gate to reject recommendation generation and return a controlled `decision: null` state.

### 10. Why is missing data not scored as zero?
Scoring missing metrics as zero would artificially penalize a company's financial rating merely because a data point wasn't public or failed to scrape. Instead, our scoring logic dynamically renormalizes the weights across the categories that *are* available, ensuring the score remains accurate relative to the disclosed evidence.

### 11. What is Zod doing?
Zod acts as a structural validation layer at the boundaries:
- It validates the input queries in the API handler.
- It parses and validates structured outputs returned from Gemini (company resolution, qualitative analysis, report synthesis), raising exceptions immediately if the structure is violated.

### 12. What happens when Gemini returns invalid JSON?
If Gemini returns malformed JSON or violates the Zod schema, the node catches the error and retries the structured LLM call once. If the retry fails, it falls back gracefully:
- In Node 3, it returns empty qualitative lists with warning notes.
- In Node 5, it builds a static template report using the deterministic metrics and qualitative findings gathered, preventing execution crashes.

### 13. Why no vector database?
For this v1 prototype, the gathered qualitative data consists of the latest 5 RSS news headlines, which fit comfortably within the LLM's context window. Introducing a vector database (like Chroma or Pinecone) would add unnecessary infrastructure complexity and latency without providing any performance gains for headline-only retrieval.

### 14. Why no database in v1?
This agent is designed as an on-demand, stateless analytics engine. Adding a database (like PostgreSQL or MongoDB) for caching v1 requests would introduce storage management overhead, state synchronization challenges, and database security concerns without improving the core multi-node reasoning flow.

### 15. What are the weaknesses of the financial data source?
We scrape Yahoo Finance API endpoints, which:
- Rely on unofficial modular selectors (`quoteSummary`) that can change without notice.
- Frequently contain delayed or incomplete fields for newer or smaller listings.
- Lack standardized international accounting GAAP-to-IFRS alignment.

### 16. What are the weaknesses of the news evidence?
We rely on the Yahoo Finance RSS headlines feed, which only retrieves headlines and publisher names without full-text article bodies. This limits the qualitative depth to semantic analysis of titles and can miss contextual nuances or full analytical narratives.

### 17. What would you improve with more time?
- **Licensed APIs**: Integrate professional data terminals (e.g., Bloomberg Enterprise, Alpha Vantage, or SEC EDGAR).
- **Sector-Specific Ratios**: Align scoring limits dynamically with sub-sectors (e.g., software SaaS metrics vs. traditional industrial manufacturing).
- **Full-Text RAG**: Implement web scrapers to parse full news articles and run semantic similarity ranking.
- **Calibrated Confidence**: Formulate mathematically calibrated evidence confidence scores based on historic source error rates.

### 18. What security issue exists with client-side API keys?
If API keys (like Gemini or OpenAI keys) are configured in client-side code, they are sent to the user's browser, allowing anyone to extract the keys from network requests or bundle files. This leads to key theft, unauthorized usage, and billing spikes. Keys must always remain server-side.

### 19. What is the difference between deterministic and LLM-based nodes?
- **Deterministic Nodes** (gatherEvidence, scoreAndValidate) execute standard Javascript/TypeScript code with absolute predictability (APIs, mathematical averages).
- **LLM-Based Nodes** (resolveCompany - when dynamic, analyzeEvidence, generateReport) execute probabilistic model completions, which excel at unstructured synthesis but are non-deterministic.

### 20. What is the biggest limitation of this prototype?
The biggest limitation is the reliance on RSS feed headlines and delayed Yahoo Finance data. Without real-time, comprehensive SEC filing full-text retrieval and institutional-grade endpoints, the agent operates as a premium research assistant rather than an autonomous corporate investment analyst.
