"use client";

import { useState } from "react";
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  XCircle,
  RefreshCw,
} from "lucide-react";

interface EvidenceSource {
  title: string;
  url: string;
  source: string;
  timestamp?: string;
  isDemoData: boolean;
}

interface FinancialMetrics {
  debtToEquity?: number;
  currentRatio?: number;
  revenueGrowth?: number;
  earningsGrowth?: number;
  netMargin?: number;
  peRatio?: number;
}

interface ResearchResult {
  ticker: string;
  companyName: string;
  resolved: boolean;
  metrics: FinancialMetrics;
  evidence: EvidenceSource[];
  warnings: string[];
  isLiveSourced: boolean;
  dataMode: "LIVE" | "SYNTHETIC_DEMO" | "INSUFFICIENT";
  strengths: string[];
  risks: string[];
  conflicts: string[];
  score: number;
  confidence: number;
  decision: "INVEST" | "PASS" | null;
  reportSummary: string;
  reportThesis: string;
  reportBullCase: string[];
  reportBearCase: string[];
  reportLimitations: string[];
  sector?: string;
  industry?: string;
}

export default function Dashboard() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResearchResult | null>(null);

  // Workflow steps tracking
  const [steps, setSteps] = useState([
    { id: "resolveCompany", label: "Resolve Company Ticker", description: "Node 1: Mapping input identity to market ticker", status: "pending" },
    { id: "gatherEvidence", label: "Gather Financial Evidence", description: "Node 2: Compiling balance sheets & news logs", status: "pending" },
    { id: "analyzeEvidence", label: "Perform Qualitative Analysis", description: "Node 3: LLM extraction of strengths and risks", status: "pending" },
    { id: "scoreAndValidate", label: "Calculate Deterministic Score", description: "Node 4: Weighted scoring algorithms evaluation", status: "pending" },
    { id: "generateReport", label: "Generate Research Report", description: "Node 5: Structured report text synthesis", status: "pending" },
  ]);

  const handleResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    // Initialize all steps to pending
    const resetSteps = steps.map((s) => ({ ...s, status: "pending" }));
    setSteps(resetSteps);

    // Step animation timings
    const stepIds = ["resolveCompany", "gatherEvidence", "analyzeEvidence", "scoreAndValidate", "generateReport"];
    let stepIndex = 0;

    // Fast-update local animation while fetching
    const interval = setInterval(() => {
      if (stepIndex < stepIds.length) {
        setSteps((prev) =>
          prev.map((s, idx) => {
            if (idx < stepIndex) return { ...s, status: "completed" };
            if (idx === stepIndex) return { ...s, status: "active" };
            return { ...s, status: "pending" };
          })
        );
        stepIndex++;
      }
    }, 700);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      });

      clearInterval(interval);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error: ${response.status}`);
      }

      const data: ResearchResult = await response.json();
      
      // Set all steps to completed
      setSteps((prev) => prev.map((s) => ({ ...s, status: "completed" })));
      setResult(data);
    } catch (err: any) {
      clearInterval(interval);
      setError(err.message || "Something went wrong during execution.");
      // Mark active/remaining steps as error
      setSteps((prev) =>
        prev.map((s) => (s.status === "active" || s.status === "pending" ? { ...s, status: "error" } : s))
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout-container">
      <header>
        <h1>AI Investment Research Agent</h1>
        <p>
          A deterministic multi-node analysis engine utilizing LangGraph.js and Gemini. 
          Enter stock tickers or company names to evaluate growth, health, valuation, and risk metrics.
        </p>
      </header>

      <div className="glass-card mb-8">
        <form onSubmit={handleResearch} className="search-form">
          <input
            type="text"
            className="search-input"
            placeholder="Enter stock ticker or company name (e.g. Apple, MSFT, TSLA, NVDA...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="search-button" disabled={loading || !query.trim()}>
            {loading ? (
              <>
                <Loader2 className="spinner-ring" />
                Analyzing...
              </>
            ) : (
              <>
                <Search size={18} />
                Run Research
              </>
            )}
          </button>
        </form>

        {/* Steps tracker visible during loading or after run */}
        {(loading || result || error) && (
          <div style={{ marginTop: "24px" }}>
            <h3 style={{ fontSize: "0.95rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "#71717a", marginBottom: "12px" }}>
              Estimated Pipeline Progress
            </h3>
            <div className="steps-wrapper">
              {steps.map((step) => (
                <div key={step.id} className={`step-item ${step.status}`}>
                  <div className="step-status-text">
                    <span className="step-icon">
                      {step.status === "pending" && <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#3f3f46" }} />}
                      {step.status === "active" && <Loader2 className="spinner-ring" style={{ width: "14px", height: "14px" }} />}
                      {step.status === "completed" && <CheckCircle2 size={16} />}
                      {step.status === "error" && <XCircle size={16} />}
                    </span>
                    <div>
                      <p style={{ margin: 0, fontWeight: "600" }}>{step.label}</p>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#71717a", marginTop: "2px" }}>{step.description}</p>
                    </div>
                  </div>
                  <span style={{ fontSize: "0.75rem", textTransform: "uppercase", fontWeight: "700", opacity: 0.8 }}>
                    {step.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Error Message Box */}
      {error && (
        <div className="glass-card" style={{ borderLeft: "4px solid var(--color-danger)", background: "rgba(244, 63, 94, 0.04)" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <AlertTriangle className="text-rose-500" style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ margin: 0, color: "white", fontWeight: "600" }}>Execution Fault Detected</h4>
              <p style={{ margin: "6px 0 0 0", fontSize: "0.9rem", color: "var(--color-text-muted)" }}>{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="glass-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "20px", marginBottom: "24px" }}>
            <div>
              <span style={{
                display: "inline-block",
                fontSize: "0.75rem",
                fontWeight: "700",
                padding: "4px 8px",
                borderRadius: "6px",
                marginBottom: "8px",
                textTransform: "uppercase",
                background: result.dataMode === "LIVE" ? "var(--color-success-bg)" : result.dataMode === "SYNTHETIC_DEMO" ? "var(--color-warning-bg)" : "rgba(255,255,255,0.04)",
                color: result.dataMode === "LIVE" ? "var(--color-success)" : result.dataMode === "SYNTHETIC_DEMO" ? "var(--color-warning)" : "var(--color-text-muted)",
                border: `1px solid ${result.dataMode === "LIVE" ? "var(--color-success-border)" : result.dataMode === "SYNTHETIC_DEMO" ? "var(--color-warning-border)" : "rgba(255,255,255,0.08)"}`
              }}>
                {result.dataMode === "LIVE" ? "✅ LIVE MARKET DATA (DELAYED)" : result.dataMode === "SYNTHETIC_DEMO" ? "⚠️ SYNTHETIC DEMO DATA" : "❌ INSUFFICIENT EVIDENCE"}
              </span>
              <h2 style={{ fontSize: "1.8rem", fontWeight: "800", margin: 0, color: "white", fontFamily: "var(--font-display)" }}>
                {result.companyName} <span style={{ color: "var(--color-primary)", fontWeight: "500" }}>({result.ticker})</span>
              </h2>
            </div>
            <button
              onClick={() => {
                setQuery("");
                setResult(null);
                setSteps(steps.map((s) => ({ ...s, status: "pending" })));
              }}
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "8px 12px", color: "#a1a1aa", cursor: "pointer", display: "flex", gap: "6px", alignItems: "center", fontSize: "0.85rem" }}
            >
              <RefreshCw size={14} /> Clear Result
            </button>
          </div>

          {/* Warnings banner for data source context */}
          {result.warnings && result.warnings.length > 0 && (
            <div style={{ background: "rgba(251,191,36,0.03)", border: "1px solid rgba(251,191,36,0.15)", borderRadius: "10px", padding: "12px 16px", marginBottom: "24px", color: "var(--color-warning)" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", fontSize: "0.85rem", fontWeight: "600", marginBottom: "6px" }}>
                <AlertTriangle size={16} /> Warnings & Limitations:
              </div>
              <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "0.8rem", color: "rgba(251,191,36,0.85)", listStyleType: "disc" }}>
                {result.warnings.map((warn, i) => (
                  <li key={i}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Native React Report Layout */}
          <div className="report-body-box" style={{ marginTop: "32px", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "32px" }}>
            <h3 style={{ fontSize: "1.5rem", fontWeight: "700", color: "white", marginBottom: "24px" }}>
              Investment Analysis Report
            </h3>

            {/* Metadata row */}
            <div style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", marginBottom: "24px" }}>
              Sector: <strong style={{ color: "white" }}>{result.sector || "Unknown"}</strong> &bull; {" "}
              Industry: <strong style={{ color: "white" }}>{result.industry || "Unknown"}</strong>
            </div>

            {/* Decision Cards (3 columns) */}
            <div className="grid-3" style={{ marginBottom: "32px" }}>
              <div className="decision-card" style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: "12px", padding: "16px" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textTransform: "uppercase", fontWeight: "600", letterSpacing: "0.05em", margin: "0 0 4px 0" }}>Investment Decision</p>
                <p style={{ fontSize: "1.6rem", fontWeight: "700", margin: 0, color: result.decision === "INVEST" ? "var(--color-success)" : result.decision === "PASS" ? "var(--color-danger)" : "var(--color-text-muted)" }}>
                  {result.decision === null ? "INSUFFICIENT" : result.decision}
                </p>
              </div>
              <div className="decision-card" style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: "12px", padding: "16px" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textTransform: "uppercase", fontWeight: "600", letterSpacing: "0.05em", margin: "0 0 4px 0" }}>Weighted Score</p>
                <p style={{ fontSize: "1.6rem", fontWeight: "700", margin: 0, color: "white" }}>
                  {result.score}<span style={{ fontSize: "0.85rem", fontWeight: "normal", color: "var(--color-text-muted)" }}> / 100</span>
                </p>
              </div>
              <div className="decision-card" style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: "12px", padding: "16px" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textTransform: "uppercase", fontWeight: "600", letterSpacing: "0.05em", margin: "0 0 4px 0" }}>Evidence Confidence</p>
                <p style={{ fontSize: "1.6rem", fontWeight: "700", margin: 0, color: "var(--color-primary)" }}>
                  {result.confidence}%
                </p>
              </div>
            </div>

            {/* Sections */}
            <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  1. Executive Summary
                </h4>
                <p style={{ fontSize: "0.95rem", lineHeight: "1.6", color: "#d1d1d6", margin: 0 }}>
                  {result.reportSummary}
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  2. Core Investment Thesis
                </h4>
                <p style={{ fontSize: "0.95rem", lineHeight: "1.6", color: "#d1d1d6", margin: 0 }}>
                  {result.reportThesis || "No qualitative thesis synthesized."}
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  3. Financial Metrics Ratings
                </h4>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem", color: "#d1d1d6" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", textAlign: "left", color: "#71717a", fontSize: "0.75rem", textTransform: "uppercase", fontWeight: "700" }}>
                        <th style={{ padding: "8px 12px" }}>Financial Ratio</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>Value</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontFamily: "monospace" }}>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "var(--font-family)", color: "#a1a1aa" }}>Price-to-Earnings (P/E)</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{result.metrics?.peRatio !== undefined ? result.metrics.peRatio : "N/A"}</td>
                      </tr>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "var(--font-family)", color: "#a1a1aa" }}>Debt-to-Equity (D/E)</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{result.metrics?.debtToEquity !== undefined ? (result.metrics.debtToEquity * 100).toFixed(1) + "%" : "N/A"}</td>
                      </tr>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "var(--font-family)", color: "#a1a1aa" }}>Current Ratio</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{result.metrics?.currentRatio !== undefined ? result.metrics.currentRatio : "N/A"}</td>
                      </tr>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "var(--font-family)", color: "#a1a1aa" }}>Revenue Growth (YoY)</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{result.metrics?.revenueGrowth !== undefined ? (result.metrics.revenueGrowth * 100).toFixed(1) + "%" : "N/A"}</td>
                      </tr>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "var(--font-family)", color: "#a1a1aa" }}>Net Margin</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{result.metrics?.netMargin !== undefined ? (result.metrics.netMargin * 100).toFixed(1) + "%" : "N/A"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                    4. Qualitative Moats (Bull Case)
                  </h4>
                  <ul style={{ paddingLeft: "20px", margin: 0, listStyleType: "disc", color: "#d1d1d6", fontSize: "0.9rem" }}>
                    {result.reportBullCase && result.reportBullCase.length > 0 ? (
                      result.reportBullCase.map((item, idx) => <li key={idx} style={{ marginBottom: "6px" }}>{item}</li>)
                    ) : (
                      <li style={{ color: "#71717a" }}>No qualitative moats verified.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                    5. Qualitative Risks (Bear Case)
                  </h4>
                  <ul style={{ paddingLeft: "20px", margin: 0, listStyleType: "disc", color: "#d1d1d6", fontSize: "0.9rem" }}>
                    {result.reportBearCase && result.reportBearCase.length > 0 ? (
                      result.reportBearCase.map((item, idx) => <li key={idx} style={{ marginBottom: "6px" }}>{item}</li>)
                    ) : (
                      <li style={{ color: "#71717a" }}>No qualitative risks verified.</li>
                    )}
                  </ul>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  6. Contradictions & Conflicts
                </h4>
                <ul style={{ paddingLeft: "20px", margin: 0, listStyleType: "disc", color: "#d1d1d6", fontSize: "0.9rem" }}>
                  {result.conflicts && result.conflicts.length > 0 ? (
                    result.conflicts.map((item, idx) => <li key={idx} style={{ marginBottom: "6px" }}>{item}</li>)
                  ) : (
                    <li style={{ color: "#71717a" }}>No major qualitative data discrepancies found.</li>
                  )}
                </ul>
              </div>

              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  7. Research Limitations
                </h4>
                <ul style={{ paddingLeft: "20px", margin: 0, listStyleType: "disc", color: "#d1d1d6", fontSize: "0.9rem" }}>
                  {result.reportLimitations && result.reportLimitations.length > 0 ? (
                    result.reportLimitations.map((item, idx) => <li key={idx} style={{ marginBottom: "6px" }}>{item}</li>)
                  ) : (
                    <li style={{ color: "#71717a" }}>No additional limitations listed.</li>
                  )}
                </ul>
              </div>

              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: "700", letterSpacing: "0.05em", color: "#a1a1aa", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "6px" }}>
                  8. Sourced Evidence Map
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {result.evidence && result.evidence.length > 0 ? (
                    result.evidence.map((ev, idx) => (
                      <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.02)", paddingBottom: "8px", fontSize: "0.85rem" }}>
                        <div>
                          <p style={{ margin: 0, color: "#e4e4e7", fontWeight: "500" }}>{ev.title}</p>
                          <p style={{ margin: "2px 0 0 0", color: "#71717a", fontSize: "0.75rem" }}>{ev.source} &bull; {ev.timestamp || "N/A"}</p>
                        </div>
                        <a href={ev.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-primary)", textDecoration: "none", fontSize: "0.8rem", padding: "4px 8px", background: "rgba(99,102,241,0.05)", borderRadius: "4px", border: "1px solid rgba(99,102,241,0.1)" }}>
                          View Source
                        </a>
                      </div>
                    ))
                  ) : (
                    <p style={{ margin: 0, color: "#71717a", fontSize: "0.85rem" }}>No sources cataloged.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
