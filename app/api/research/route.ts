import { NextResponse } from "next/server";
import { z } from "zod";
import { graph } from "../../../lib/workflow/graph";

// Zod schema for input query validation
const SearchRequestSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, "Ticker symbol or company name is required.")
    .max(100, "Query cannot exceed 100 characters.")
    .regex(/^[a-zA-Z0-9\s.,&\-\(\)]+$/, "Query contains unsupported special characters. Please use standard alphanumeric characters, spaces, or basic punctuation."),
});

export async function POST(request: Request) {
  try {
    // Check if request is JSON
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json(
        { error: "Content-Type must be application/json" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid or empty JSON body." },
        { status: 400 }
      );
    }

    const result = SearchRequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { query } = result.data;

    // Execute the compiled LangGraph workflow
    const output = await graph.invoke(
      {
        query,
        resolved: false,
        warnings: [],
        evidence: [],
        strengths: [],
        risks: [],
        conflicts: [],
        ticker: "",
        companyName: "",
        sector: "",
        industry: "",
        score: 0,
        confidence: 0,
        decision: null,
        dataMode: "INSUFFICIENT",
        reportHtml: "",
        reportSummary: "",
        reportThesis: "",
        reportBullCase: [],
        reportBearCase: [],
        reportLimitations: [],
        error: "",
        isLiveSourced: false,
      },
      {
        configurable: {
          thread_id: `search-${Date.now()}`,
        },
      }
    );

    // If workflow returned a processing error flag
    if (output.error) {
      return NextResponse.json(
        { error: output.error },
        { status: 422 }
      );
    }

    return NextResponse.json(output);
  } catch (err: any) {
    console.error("API route error invoking LangGraph:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred executing the research workflow." },
      { status: 500 }
    );
  }
}
