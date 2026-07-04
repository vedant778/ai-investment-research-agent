import { FinancialMetrics } from "../state";

export async function scoreAndValidate(state: {
  metrics: FinancialMetrics;
  strengths: string[];
  risks: string[];
  conflicts: string[];
  warnings: string[];
  sector?: string;
  industry?: string;
  dataMode?: "LIVE" | "SYNTHETIC_DEMO" | "INSUFFICIENT";
}) {
  const { metrics, risks, conflicts, sector, dataMode } = state;
  const warnings = [...(state.warnings || [])];

  // Tracker for completeness
  let totalMetricsPossible = 6; // debtToEquity, currentRatio, revenueGrowth, earningsGrowth, netMargin, peRatio
  let metricsAvailableCount = 0;

  // 1. Establish sector-adjusted normalization boundaries
  let deBounds = { min: 0.5, max: 3.0 };
  let crBounds = { min: 0.8, max: 2.0 };
  let peBounds = { min: 12, max: 60 };

  const normSector = (sector || "").toLowerCase().trim();

  if (
    normSector === "technology" ||
    normSector === "technology services" ||
    normSector === "electronic technology" ||
    normSector === "technology-services"
  ) {
    // Technology: Growth companies have slightly higher PE multiples, but should remain less leveraged
    peBounds = { min: 20, max: 65 };
    deBounds = { min: 0.8, max: 2.0 };
    warnings.push("Applied Technology sector adjustments: D/E range [0.8, 2.0], P/E range [20, 65].");
  } else if (
    normSector === "financial services" ||
    normSector === "financials" ||
    normSector === "finance" ||
    normSector === "financial"
  ) {
    // Financials: Banks operate on extreme leverage by nature.
    deBounds = { min: 4.0, max: 8.0 };
    peBounds = { min: 10, max: 25 };
    warnings.push("Applied Financial Services sector adjustments: D/E range [4.0, 8.0] (high bank leverage allowed), P/E range [10, 25].");
  } else if (
    normSector === "utilities" ||
    normSector === "energy" ||
    normSector === "utilities-distribution"
  ) {
    // Utilities: Capital intensive, operate with lower current ratios, lower PE valuations
    peBounds = { min: 12, max: 30 };
    deBounds = { min: 1.5, max: 4.0 };
    crBounds = { min: 0.5, max: 1.5 };
    warnings.push("Applied Utilities/Energy sector adjustments: D/E range [1.5, 4.0], CR range [0.5, 1.5], P/E range [12, 30].");
  } else {
    warnings.push(`Applied Default sector baseline normalization (D/E range [0.5, 3.0], P/E range [12, 60]).`);
  }

  // Let's normalize metrics into 0-100 scores
  // 1. Financial Health (25% Weight)
  let healthScore = 0;
  let healthCount = 0;
  
  if (metrics.debtToEquity !== undefined) {
    metricsAvailableCount++;
    healthCount++;
    const de = metrics.debtToEquity;
    let score = 100;
    if (de > deBounds.max) score = 0;
    else if (de > deBounds.min) score = Math.round(100 * (deBounds.max - de) / (deBounds.max - deBounds.min));
    healthScore += score;
  } else {
    warnings.push("Missing Debt-to-Equity metric; excluding from Financial Health calculation.");
  }

  if (metrics.currentRatio !== undefined) {
    metricsAvailableCount++;
    healthCount++;
    const cr = metrics.currentRatio;
    let score = 0;
    if (cr >= crBounds.max) score = 100;
    else if (cr > crBounds.min) score = Math.round(100 * (cr - crBounds.min) / (crBounds.max - crBounds.min));
    healthScore += score;
  } else {
    warnings.push("Missing Current Ratio metric; excluding from Financial Health calculation.");
  }

  const finalHealthScore = healthCount > 0 ? (healthScore / healthCount) : null;

  // 2. Growth (25% Weight)
  let growthScore = 0;
  let growthCount = 0;

  if (metrics.revenueGrowth !== undefined) {
    metricsAvailableCount++;
    growthCount++;
    // Normalization: Growth >= 20% (0.20) -> 100, Growth <= -10% (-0.10) -> 0.
    const rg = metrics.revenueGrowth;
    let score = 0;
    if (rg >= 0.20) score = 100;
    else if (rg > -0.10) score = Math.round(100 * (rg - (-0.10)) / (0.20 - (-0.10)));
    growthScore += score;
  } else {
    warnings.push("Missing Revenue Growth metric; excluding from Growth calculation.");
  }

  if (metrics.earningsGrowth !== undefined) {
    metricsAvailableCount++;
    growthCount++;
    // Normalization: Growth >= 25% (0.25) -> 100, Growth <= -15% (-0.15) -> 0.
    const eg = metrics.earningsGrowth;
    let score = 0;
    if (eg >= 0.25) score = 100;
    else if (eg > -0.15) score = Math.round(100 * (eg - (-0.15)) / (0.25 - (-0.15)));
    growthScore += score;
  } else {
    warnings.push("Missing Earnings Growth metric; excluding from Growth calculation.");
  }

  const finalGrowthScore = growthCount > 0 ? (growthScore / growthCount) : null;

  // 3. Valuation (20% Weight)
  let finalValuationScore: number | null = null;
  if (metrics.peRatio !== undefined) {
    metricsAvailableCount++;
    const pe = metrics.peRatio;
    let score = 0;
    if (pe <= peBounds.min) score = 100;
    else if (pe < peBounds.max) score = Math.round(100 * (peBounds.max - pe) / (peBounds.max - peBounds.min));
    finalValuationScore = score;
  } else {
    warnings.push("Missing P/E Ratio metric; excluding from Valuation calculation.");
  }

  // 4. Profitability (15% Weight)
  let finalProfitabilityScore: number | null = null;
  if (metrics.netMargin !== undefined) {
    metricsAvailableCount++;
    // Normalization: Net Margin >= 25% (0.25) -> 100, Margin <= 0 -> 0. Linear in between.
    const nm = metrics.netMargin;
    let score = 0;
    if (nm >= 0.25) score = 100;
    else if (nm > 0) score = Math.round(100 * (nm / 0.25));
    finalProfitabilityScore = score;
  } else {
    warnings.push("Missing Net Margin metric; excluding from Profitability calculation.");
  }

  // 5. Risk (15% Weight) - Deterministic evaluation from evidence signals
  // Start with a perfect score (100). Penalize for qualitative risks and conflicting facts found.
  let riskScore = 100;
  if (risks && risks.length > 0) {
    riskScore -= risks.length * 10; // -10 per risk item
  }
  if (conflicts && conflicts.length > 0) {
    riskScore -= conflicts.length * 15; // -15 per contradiction
  }
  // Penalize extreme debt leverage under Risk too using sector-adjusted limits
  if (metrics.debtToEquity && metrics.debtToEquity > deBounds.max * 0.8) {
    riskScore -= 15;
  }
  const finalRiskScore = Math.max(0, riskScore);

  // Now calculate weighted average using only AVAILABLE categories
  const weightConfig = {
    health: 0.25,
    growth: 0.25,
    valuation: 0.20,
    profitability: 0.15,
    risk: 0.15,
  };

  let sumWeightedScores = 0;
  let sumWeightsUsed = 0;

  if (finalHealthScore !== null) {
    sumWeightedScores += finalHealthScore * weightConfig.health;
    sumWeightsUsed += weightConfig.health;
  }
  if (finalGrowthScore !== null) {
    sumWeightedScores += finalGrowthScore * weightConfig.growth;
    sumWeightsUsed += weightConfig.growth;
  }
  if (finalValuationScore !== null) {
    sumWeightedScores += finalValuationScore * weightConfig.valuation;
    sumWeightsUsed += weightConfig.valuation;
  }
  if (finalProfitabilityScore !== null) {
    sumWeightedScores += finalProfitabilityScore * weightConfig.profitability;
    sumWeightsUsed += weightConfig.profitability;
  }
  // Risk category is always available
  sumWeightedScores += finalRiskScore * weightConfig.risk;
  sumWeightsUsed += weightConfig.risk;

  const finalScore = sumWeightsUsed > 0 ? Math.round(sumWeightedScores / sumWeightsUsed) : 0;

  // Confidence calculations:
  // Completeness ratio
  const completeness = metricsAvailableCount / totalMetricsPossible;
  let confidence = Math.round(100 * completeness);

  // Penalty on confidence if conflicting evidence is present
  if (conflicts && conflicts.length > 0) {
    confidence = Math.max(20, confidence - conflicts.length * 15);
  }

  // Evidence Gate: Minimum 3 populated metric categories and valid dataMode required
  let decision: "INVEST" | "PASS" | null = null;
  if (dataMode === "INSUFFICIENT" || metricsAvailableCount < 3) {
    decision = null;
    warnings.push("Evidence Gate Failed: Fewer than 3 populated metrics were retrieved. Decision set to Insufficient Evidence (null).");
  } else {
    // Decision Threshold: INVEST if >= 70, else PASS
    decision = finalScore >= 70 ? "INVEST" : "PASS";
  }

  warnings.push("Sector benchmarks represent generalized metrics and do not capture specific niche corporate business dynamics.");

  return {
    score: finalScore,
    confidence,
    decision,
    warnings,
  };
}
