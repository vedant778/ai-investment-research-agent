# AI Usage Log

This log documents the role of artificial intelligence in the refactoring, auditing, and hardening of this project, in accordance with submission guidelines.

---

### AI Tools Utilized
- **Antigravity Coding Assistant (Gemini 3.5 Flash)**: Used as the primary pair-programming agent for code audit, vulnerability identification, schema restructuring, and documentation generation.

---

### Representative Prompts & Inquiries
- *“Inspect the complete repository recursively and identify package, framework, and LangGraph definitions.”*
- *“Rewrite generateReport and resolveCompany to secure them against arbitrary ticker fallbacks and unsafe dangerouslySetInnerHTML rendering.”*
- *“Construct an automated testing validation script to run edge-case queries through the graph state machine.”*

---

### Suggestions Accepted & Integrated
1. **Transition to Structured JSON Reports**: Converting `reportHtml` from an LLM-generated string to structured JSON keys (`thesis`, `bullCase`, `bearCase`, `limitations`), rendered natively on the React frontend.
2. **Explicit Evidence Gate**: Injecting a validation rule requiring $\ge 3$ metrics to formulate a decision.
3. **Strict Fallback Removal**: Removing default high-risk corporate debt metric profiles for unknown companies.

---

### Suggestions Rejected
1. **blind ESLint Suppressions**: Proposing to disable all lint warnings in `next.config.js`. Instead, type anomalies were resolved at the source code level to maintain pipeline typing health.
2. **Generic Template Rebuilds**: Proposals to rebuild the application using standard multi-agent boilerplate patterns. We opted to preserve the existing 5-node Next.js + TypeScript LangGraph workflow exactly as designed.

---

### Key Bugs Debugged with AI Assistance
- **Hardcoded reportSummary Banner**: Fixed a bug in `generateReport.ts` (static path) that falsely stated "due to demo data utilization" even when live Yahoo Finance scraping succeeded.
- **Unsafe Regex Slicing Ticker Fallback**: Fixed a vulnerability in `resolveCompany.ts` that stripped non-alphabetic inputs and forced a 5-letter ticker fallback rather than failing the node resolution gracefully.

---

### Full Transcripts Status
*Full external development transcripts are unavailable. Interaction history is limited to the system logs and this development audit trail.*
