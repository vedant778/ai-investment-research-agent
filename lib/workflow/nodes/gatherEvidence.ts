import { EvidenceSource, FinancialMetrics } from "../state";

async function fetchYahooCredentials(): Promise<{ cookie: string; crumb: string } | null> {
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "*/*",
  };

  try {
    // 1. Visit fc.yahoo.com to set session cookies
    const resFc = await fetch("https://fc.yahoo.com", { headers });
    const cookies = resFc.headers.get("set-cookie");
    if (!cookies) return null;

    // Extract the primary cookie identifiers (e.g. A3 cookie)
    const cookieHeader = cookies
      .split(",")
      .map((c) => c.split(";")[0])
      .join("; ");

    // 2. Fetch the corresponding crumb security token
    const resCrumb = await fetch("https://query2.finance.yahoo.com/v1/test/getcrumb", {
      headers: {
        ...headers,
        Cookie: cookieHeader,
      },
    });

    if (!resCrumb.ok) return null;
    const crumb = await resCrumb.text();
    if (!crumb) return null;

    return { cookie: cookieHeader, crumb };
  } catch (err) {
    console.warn("Failed to retrieve Yahoo Finance session credentials:", err);
    return null;
  }
}

export async function gatherEvidence(state: { ticker: string; companyName: string; warnings: string[] }) {
  const ticker = state.ticker.toUpperCase().trim();
  const warnings = [...(state.warnings || [])];
  
  let metrics: FinancialMetrics = {};
  let evidence: EvidenceSource[] = [];
  let isLiveSourced = false;
  let sector = "Unknown";
  let industry = "Unknown";

  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "*/*",
  };

  try {
    // Retrieve cookies and crumb
    const creds = await fetchYahooCredentials();
    if (!creds) {
      throw new Error("Could not establish a verified session with Yahoo Finance.");
    }
    const { cookie, crumb } = creds;

    // 1. Fetch live stock summary using authenticated credentials including summaryProfile
    const summaryUrl = `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=financialData,defaultKeyStatistics,summaryDetail,summaryProfile&crumb=${crumb}`;
    const resSummary = await fetch(summaryUrl, {
      headers: {
        ...headers,
        Cookie: cookie,
      },
      next: { revalidate: 60 },
    });

    if (!resSummary.ok) {
      throw new Error(`Failed to fetch Yahoo Finance summary metrics (HTTP status: ${resSummary.status})`);
    }

    const summaryData = await resSummary.json();
    const result = summaryData?.quoteSummary?.result?.[0];

    if (!result) {
      throw new Error("Empty metrics payload returned from Yahoo Finance API.");
    }

    const fin = result.financialData || {};
    const stats = result.defaultKeyStatistics || {};
    const detail = result.summaryDetail || {};
    const profile = result.summaryProfile || {};

    // Map metrics safely (handling missing metrics without throwing errors)
    metrics.debtToEquity = fin.debtToEquity?.raw ? fin.debtToEquity.raw / 100 : undefined;
    metrics.currentRatio = fin.currentRatio?.raw ? fin.currentRatio.raw : undefined;
    metrics.revenueGrowth = fin.revenueGrowth?.raw ? fin.revenueGrowth.raw : undefined;
    metrics.earningsGrowth = fin.earningsGrowth?.raw ? fin.earningsGrowth.raw : undefined;
    metrics.netMargin = fin.profitMargins?.raw ? fin.profitMargins.raw : undefined;
    metrics.peRatio = detail.trailingPE?.raw || detail.forwardPE?.raw || undefined;

    // Map profile sector info
    sector = profile.sector || "Unknown";
    industry = profile.industry || "Unknown";

    isLiveSourced = true;

    // 2. Fetch live news articles from Yahoo Finance RSS feed
    try {
      const rssUrl = `https://finance.yahoo.com/rss/headline?s=${ticker}`;
      const resNews = await fetch(rssUrl, { headers, next: { revalidate: 60 } });

      if (resNews.ok) {
        const rssText = await resNews.text();
        const itemRegex = /<item>([\s\S]*?)<\/item>/g;
        let match;

        while ((match = itemRegex.exec(rssText)) !== null && evidence.length < 5) {
          const itemContent = match[1];
          
          const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
          const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
          const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
          const sourceMatch = itemContent.match(/<source[^>]*>([\s\S]*?)<\/source>/) || itemContent.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/);
          
          const title = titleMatch 
            ? titleMatch[1].replace(/<!\[CDATA\[(.*?)\]\]>/g, "$1").replace(/&amp;/g, "&").trim() 
            : "Stock News Update";
          const link = linkMatch 
            ? linkMatch[1].replace(/<!\[CDATA\[(.*?)\]\]>/g, "$1").trim() 
            : `https://finance.yahoo.com/quote/${ticker}`;
          const pubDate = pubDateMatch ? pubDateMatch[1].trim() : "";
          const source = sourceMatch 
            ? sourceMatch[1].replace(/<!\[CDATA\[(.*?)\]\]>/g, "$1").trim() 
            : "Yahoo Finance News";

          evidence.push({
            title,
            url: link,
            source,
            timestamp: pubDate ? new Date(pubDate).toISOString().split('T')[0] : undefined,
            isDemoData: false,
          });
        }
      } else {
        warnings.push("Failed to fetch live RSS news stream. Qualitative news inputs will be limited.");
      }
    } catch (newsErr: any) {
      console.warn("News RSS fetch failed:", newsErr);
      warnings.push(`Qualitative evidence gathering failed: ${newsErr.message || newsErr}`);
    }

  } catch (err: any) {
    console.warn("Live sourcing failed, triggers demo fallback:", err);
    
    // Fallback to static mock database:
    isLiveSourced = false;
    
    const uTicker = ticker.toUpperCase();
    if (uTicker === "AAPL" || uTicker === "APPLE") {
      warnings.push(`Sourcing warning: ${err.message || err}. Loaded local synthetic demo data for Apple.`);
      sector = "Technology";
      industry = "Consumer Electronics";
      metrics = {
        debtToEquity: 1.45,
        currentRatio: 1.15,
        revenueGrowth: 0.09,
        earningsGrowth: 0.14,
        netMargin: 0.26,
        peRatio: 28.5,
      };
      evidence = [
        {
          title: "Synthetic Demo Profile: Consumer electronics segment signals steady replacement cycle demand.",
          url: "https://finance.yahoo.com/quote/AAPL",
          source: "Synthetic Financial Scenario A",
          timestamp: "2026-06-15",
          isDemoData: true,
        },
        {
          title: "Synthetic Demo Profile: Growth initiatives in services division offset cyclical hardware volume changes.",
          url: "https://finance.yahoo.com/quote/AAPL",
          source: "Local Test Fixture A",
          timestamp: "2026-06-20",
          isDemoData: true,
        }
      ];
    } else if (uTicker === "MSFT" || uTicker === "MICROSOFT") {
      warnings.push(`Sourcing warning: ${err.message || err}. Loaded local synthetic demo data for Microsoft.`);
      sector = "Technology";
      industry = "Software—Infrastructure";
      metrics = {
        debtToEquity: 0.42,
        currentRatio: 1.25,
        revenueGrowth: 0.15,
        earningsGrowth: 0.20,
        netMargin: 0.35,
        peRatio: 35.0,
      };
      evidence = [
        {
          title: "Synthetic Demo Profile: Commercial cloud platform scaling continues in line with quarterly projections.",
          url: "https://finance.yahoo.com/quote/MSFT",
          source: "Synthetic Financial Scenario B",
          timestamp: "2026-06-10",
          isDemoData: true,
        }
      ];
    } else if (uTicker === "TSLA" || uTicker === "TESLA") {
      warnings.push(`Sourcing warning: ${err.message || err}. Loaded local synthetic demo data for Tesla.`);
      sector = "Consumer Cyclical";
      industry = "Auto Manufacturers";
      metrics = {
        debtToEquity: 0.08,
        currentRatio: 1.70,
        revenueGrowth: 0.05,
        earningsGrowth: -0.10,
        netMargin: 0.09,
        peRatio: 65.0,
      };
      evidence = [
        {
          title: "Synthetic Demo Profile: Assembly capacity adjustments introduced to manage margin variation.",
          url: "https://finance.yahoo.com/quote/TSLA",
          source: "Local Test Fixture B",
          timestamp: "2026-06-08",
          isDemoData: true,
        }
      ];
    } else if (uTicker === "NVDA" || uTicker === "NVIDIA") {
      warnings.push(`Sourcing warning: ${err.message || err}. Loaded local synthetic demo data for NVIDIA.`);
      sector = "Technology";
      industry = "Semiconductors";
      metrics = {
        debtToEquity: 0.10,
        currentRatio: 3.50,
        revenueGrowth: 2.60,
        earningsGrowth: 4.80,
        netMargin: 0.48,
        peRatio: 75.0,
      };
      evidence = [
        {
          title: "Synthetic Demo Profile: Data center infrastructure demands remain robust with production backlogs reported.",
          url: "https://finance.yahoo.com/quote/NVDA",
          source: "Synthetic Financial Scenario C",
          timestamp: "2026-06-18",
          isDemoData: true,
        },
        {
          title: "Synthetic Demo Profile: Product updates in graphic processors and cloud hardware solutions deployed.",
          url: "https://finance.yahoo.com/quote/NVDA",
          source: "Local Test Fixture C",
          timestamp: "2026-06-22",
          isDemoData: true,
        }
      ];
    } else {
      warnings.push(`Sourcing warning: ${err.message || err}. Live Yahoo Finance lookup failed, and no synthetic demo profile was found for "${uTicker}".`);
      metrics = {};
      evidence = [];
    }
  }

  const dataMode = isLiveSourced 
    ? "LIVE" 
    : (metrics.peRatio !== undefined ? "SYNTHETIC_DEMO" : "INSUFFICIENT");

  return {
    metrics,
    evidence,
    warnings,
    isLiveSourced,
    dataMode,
    sector,
    industry,
  };
}
