# AI Investment Research Agent

An AI-powered investment research prototype that accepts a company name,
gathers available evidence, analyzes the evidence through a LangGraph.js
workflow, calculates a transparent deterministic score, and returns an
**INVEST** or **PASS** decision when sufficient evidence is available.

If the system cannot resolve the company or does not have enough
trustworthy evidence, it returns an **INSUFFICIENT_EVIDENCE** result
instead of inventing financial facts.

> **Disclaimer:** This project is an educational research prototype
> created for a technical assignment. It does not provide financial
> advice and should not be used as the sole basis for investment
> decisions.

------------------------------------------------------------------------

## 1. Overview

The application provides a simple research workflow:

1.  The user enters a company name or supported ticker.
2.  The backend validates and resolves the company.
3.  Available company, market, and research evidence is gathered.
4.  The evidence is analyzed using an LLM with structured output
    validation.
5.  A deterministic scoring layer evaluates the available metrics.
6.  The system checks evidence completeness and confidence.
7.  A final report is generated for the frontend.

The result may include:

-   Company identity and ticker
-   INVEST or PASS decision
-   Overall score
-   Evidence confidence
-   Category-level scores
-   Investment thesis
-   Bull case
-   Bear case
-   Key risks
-   Evidence limitations
-   Source metadata where available

The LLM is used for qualitative analysis and explanation. It does
**not** freely override the deterministic investment decision.

------------------------------------------------------------------------

## 2. Tech Stack

### Frontend

-   Next.js
-   React
-   TypeScript

### Backend

-   Next.js server-side API route
-   Node.js runtime

### AI Orchestration

-   LangGraph.js
-   LangChain.js integrations
-   Google Gemini

### Validation and Reliability

-   Zod
-   Structured LLM outputs
-   Controlled retry/fallback handling
-   Explicit insufficient-evidence state

### Data and Research

-   External market/company data sources used by the implementation
-   Evidence metadata and source tracking
-   Synthetic demo data only when explicitly labeled as synthetic

------------------------------------------------------------------------

## 3. How to Run

### Prerequisites

Install:

-   Node.js 18+ or a version compatible with the project's installed
    Next.js release
-   npm
-   A valid Google Gemini API key

### Clone or Extract the Project

``` bash
cd Assignment
```

### Install Dependencies

``` bash
npm install
```

### Configure Environment Variables

Create a local file named:

``` text
.env.local
```

Use `.env.example` as the template.

Example:

``` env
GOOGLE_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=your_supported_gemini_model
```

Important:

-   Never commit `.env.local`
-   Never include real API keys in the submission ZIP
-   Never expose server-side keys through `NEXT_PUBLIC_*` variables

### Start Development Server

``` bash
npm run dev
```

Open the local URL printed by Next.js, normally:

``` text
http://localhost:3000
```

### Production Build

``` bash
npm run build
```

### Start Production Server

``` bash
npm start
```

If additional scripts exist in `package.json`, run them as applicable:

``` bash
npm run lint
```

``` bash
npm test
```

------------------------------------------------------------------------

## 4. How It Works

### High-Level Architecture

``` text
┌──────────────────────────────┐
│      Next.js / React UI      │
│   Company research request   │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│      Next.js API Route       │
│ Validation + safe responses  │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│       LangGraph.js Flow      │
│                              │
│  1. resolveCompany           │
│  2. gatherEvidence           │
│  3. analyzeEvidence          │
│  4. scoreAndValidate         │
│  5. generateReport           │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│   Structured API Response    │
│ Decision / scores / risks /  │
│ evidence / limitations       │
└──────────────────────────────┘
```

------------------------------------------------------------------------

## 5. LangGraph Workflow

The project uses a five-node workflow to keep responsibilities clear and
avoid unnecessary multi-agent complexity.

``` text
START
  │
  ▼
resolveCompany
  │
  ▼
gatherEvidence
  │
  ▼
analyzeEvidence
  │
  ▼
scoreAndValidate
  │
  ▼
generateReport
  │
  ▼
END
```

### Node 1 --- `resolveCompany`

**Purpose** - Validates the user input - Resolves the company identity -
Determines a supported ticker where possible - Stops the workflow safely
when the company cannot be resolved

**Type** - Primarily deterministic and lookup-driven

**Failure behavior** - Returns a controlled unresolved or
insufficient-evidence result - Does not invent a ticker

### Node 2 --- `gatherEvidence`

**Purpose** - Retrieves available company and financial evidence -
Collects relevant research metadata - Tracks missing fields and source
failures - Distinguishes live and synthetic data modes

**Type** - Tool/API-driven

**Failure behavior** - Preserves partial trustworthy evidence - Does not
silently replace unknown companies with invented financial metrics

### Node 3 --- `analyzeEvidence`

**Purpose** - Uses the LLM to analyze supplied evidence - Identifies
strengths, risks, and contradictions - Produces structured output

**Type** - LLM-based

**Reliability controls** - Structured schema - Zod validation - Retry
behavior for malformed output - Prompt constraints against inventing
missing facts

### Node 4 --- `scoreAndValidate`

**Purpose** - Calculates category scores - Applies deterministic
weights - Measures evidence completeness - Calculates evidence
confidence - Enforces the minimum-evidence gate - Produces INVEST or
PASS only when evidence is sufficient

**Type** - Deterministic

**Important rule** - The LLM cannot silently change the deterministic
score or final threshold decision.

### Node 5 --- `generateReport`

**Purpose** - Converts validated evidence, analysis, and scores into a
user-facing report - Explains the result - Preserves limitations and
uncertainty

**Type** - LLM-assisted with structured validation and controlled
fallback behavior

------------------------------------------------------------------------

## 6. Deterministic Scoring

The project separates numerical scoring from LLM-generated reasoning.

Current weighting:

  Category             Weight
  ------------------ --------
  Financial Health        25%
  Growth                  25%
  Valuation               20%
  Profitability           15%
  Risk                    15%

### Decision Threshold

``` text
Overall Score >= 70  → INVEST
Overall Score < 70   → PASS
```

The decision is only issued when the minimum evidence requirement is
satisfied.

When evidence is not sufficient:

``` text
status   = INSUFFICIENT_EVIDENCE
decision = null
```

### Missing Data

Missing metrics are not automatically treated as zero.

Where appropriate, the scoring logic uses available categories and
tracks completeness separately. This avoids unfairly penalizing a
company simply because a data source did not return a metric.

### Important Limitation

The current scoring model is a simplified prototype. Universal
thresholds are not equally appropriate for every industry. A bank,
software company, automobile company, and early-stage growth company may
require different sector-aware benchmarks.

------------------------------------------------------------------------

## 7. Data Modes

The application distinguishes research modes explicitly.

### `LIVE`

The result is based on available external/live data retrieved by the
application.

### `SYNTHETIC_DEMO`

The result uses clearly labeled synthetic fixtures for demonstration or
testing.

Synthetic data must never be presented as live market evidence.

### `MIXED`

If supported by the current implementation, some evidence is live and
some is synthetic. The limitation must be disclosed and confidence
should be reduced appropriately.

### `INSUFFICIENT`

The system does not have enough trustworthy evidence to produce a
defensible recommendation.

The application prefers an insufficient-evidence result over fabricated
financial facts.

------------------------------------------------------------------------

## 8. Hallucination Mitigation

The project reduces hallucination risk through multiple controls:

-   External evidence gathering before LLM synthesis
-   Prompt constraints to analyze supplied evidence
-   Separation of deterministic calculations from LLM reasoning
-   Structured output schemas
-   Zod validation
-   Controlled retries for malformed LLM output
-   Missing-data handling
-   Explicit evidence limitations
-   Insufficient-evidence state
-   Source metadata where available
-   No arbitrary LLM override of the final deterministic decision

These techniques reduce hallucination risk but do not guarantee that
every LLM-generated interpretation is correct.

------------------------------------------------------------------------

## 9. Key Decisions and Trade-offs

### Decision 1 --- Monolithic Next.js Architecture

**Why chosen** - One repository - Shared TypeScript types - Simpler
local setup - No separate frontend/backend deployment - Easier
deployment and demonstration

**Trade-off** - A larger production system may benefit from
independently scalable services.

### Decision 2 --- LangGraph.js Instead of One Large LLM Call

**Why chosen** - Clear workflow stages - Shared state - Better failure
handling - Easier debugging - Easier interview explanation - Explicit
separation between evidence gathering, analysis, scoring, and reporting

**Trade-off** - More orchestration code than a single prompt.

### Decision 3 --- Five Nodes Instead of Many Fake Agents

**Why chosen** - Each node has a meaningful responsibility - Lower
complexity - Easier debugging - Avoids multi-agent architecture used
only for buzzwords

**Trade-off** - Some nodes contain multiple related operations.

### Decision 4 --- Deterministic Final Scoring

**Why chosen** - More reproducible - Easier to test - Easier to
explain - Prevents the LLM from changing a decision unpredictably

**Trade-off** - Fixed weights simplify real-world investing and are not
fully sector-aware.

### Decision 5 --- No Database in Version 1

**Why chosen** - The core assignment is a research workflow - Persistent
user accounts and saved portfolios are not required - Reduces
unnecessary infrastructure

**Trade-off** - No persistent research history or long-term caching.

### Decision 6 --- No Vector Database in Version 1

**Why chosen** - The current workflow does not require large-scale
semantic retrieval over a private document corpus - Adding a vector
store only to appear more "AI-heavy" would create unnecessary complexity

**Trade-off** - The current version is not optimized for research over
large collections of filings or private documents.

### Decision 7 --- Structured Output Validation

**Why chosen** - LLM output can be malformed or inconsistent - The
frontend needs predictable fields - Zod provides runtime validation

**Trade-off** - Schemas add implementation complexity and must evolve
with the product.

------------------------------------------------------------------------

## 10. Example Runs

> The examples in the final submission should be captured from the
> actual running application. Do not replace failed runs with fabricated
> outputs.

### Example A --- Valid Public Company

**Input**

``` text
Apple
```

**Expected behavior** - Resolve the company identity - Gather available
evidence - Analyze evidence - Calculate deterministic scores - Return
INVEST or PASS only if the minimum evidence gate is satisfied - Display
evidence limitations and source metadata

### Example B --- Another Public Company

**Input**

``` text
Microsoft
```

**Expected behavior** - Run the same research workflow independently -
Produce company-specific evidence and analysis - Avoid reusing claims
from another company

### Example C --- Invalid Input

**Input**

``` text
asdjkhqweqwe
```

**Expected behavior** - Fail company resolution safely - Do not invent a
ticker - Do not assign generic financial metrics - Do not return a
fabricated INVEST/PASS recommendation

### Example D --- Insufficient Evidence

**Input**

``` text
An unsupported or unresolved company
```

**Expected behavior**

``` text
status: INSUFFICIENT_EVIDENCE
decision: null
```

The UI should explain that the available evidence is not sufficient for
a defensible recommendation.

### Before Submission

Replace or supplement the sections above with actual captured outputs
from successful final test runs, including real scores and decisions
produced by the final code. Do not invent those values manually.

------------------------------------------------------------------------

## 11. Error Handling

The application is designed to handle cases such as:

-   Empty input
-   Invalid company name
-   Unsupported company
-   Ambiguous company identity
-   Missing ticker
-   Missing financial metrics
-   Partial source failure
-   External API failure
-   LLM timeout
-   Invalid LLM JSON
-   Schema validation failure
-   Insufficient evidence

The system should fail transparently rather than silently creating
unsupported research.

------------------------------------------------------------------------

## 12. Security

Security measures include:

-   API keys stored server-side
-   `.env.local` excluded from submission and version control
-   `.env.example` contains placeholders only
-   Input validation
-   Structured output validation
-   Safe API error responses
-   No real credentials committed to the repository
-   No arbitrary LLM-generated HTML required for normal React rendering

Before public submission, verify that these are absent:

``` text
.env.local
.env
node_modules/
.next/
```

------------------------------------------------------------------------

## 13. Project Structure

A simplified structure is:

``` text
Assignment/
├── app/                  # Next.js UI and API routes
├── lib/                  # LangGraph, AI, research and scoring logic
├── docs/                 # AI usage and interview-defense notes
├── public/               # Static assets, if used
├── .env.example          # Safe environment variable placeholders
├── .gitignore            # Ignored secrets and generated files
├── README.md             # Project documentation
├── package.json          # Scripts and dependencies
├── package-lock.json     # Reproducible dependency lockfile
├── tsconfig.json         # TypeScript configuration
└── next-env.d.ts         # Next.js TypeScript declarations
```

The exact source structure may contain additional
implementation-specific files.

------------------------------------------------------------------------

## 14. What I Would Improve With More Time

### 1. Stronger Financial Data Sources

Integrate a more reliable licensed financial-data provider with better
historical fundamentals and documented rate limits.

### 2. Sector-Aware Scoring

Use different benchmarks for: - Technology - Banking - Automotive -
Consumer - Healthcare - Other sectors

### 3. Better Evidence Retrieval

Use richer article summaries or legally retrievable source content
rather than relying on limited metadata.

### 4. Source Quality Ranking

Assign explicit trust levels to: - Regulatory filings - Company
filings - Established financial sources - Secondary sources

### 5. Calibrated Confidence

Evaluate confidence against a benchmark dataset instead of treating it
as a heuristic only.

### 6. Evaluation Framework

Create a larger test dataset and score: - factual grounding - source
support - reasoning consistency - risk coverage - schema compliance

### 7. Caching

Cache repeated company research to: - reduce latency - reduce API cost -
reduce rate-limit pressure

### 8. Real Workflow Progress

Stream actual LangGraph stage events to the frontend instead of using
estimated progress.

### 9. Observability

Add: - structured logs - request tracing - node latency - provider
failure metrics - token/cost monitoring

### 10. Historical Research Comparison

Allow users to compare how the agent's analysis changes over time as new
evidence appears.

------------------------------------------------------------------------

## 15. AI Usage

AI tools were used as development aids for learning, planning,
reviewing, debugging, and improving the project.

Where available, genuine development notes are stored in:

``` text
docs/AI_USAGE_LOG.md
```

The log should contain only truthful usage history. No AI transcripts or
prompts should be fabricated.

------------------------------------------------------------------------

## 16. Known Limitations

-   Financial-data availability depends on external sources.
-   LLM analysis can still be imperfect.
-   The scoring model is simplified and not fully sector-normalized.
-   Evidence quality varies by source.
-   Some companies may not have enough accessible data.
-   Private companies may not be resolvable.
-   Confidence is an evidence heuristic unless separately calibrated.
-   The application is not a substitute for professional financial
    research.

------------------------------------------------------------------------

## 17. Final Disclaimer

This application is an educational AI engineering prototype.

It is **not financial advice**, does not guarantee investment
performance, and should not be used as the sole basis for buying,
selling, or holding securities.
