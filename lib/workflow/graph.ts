import { StateGraph, START, END } from "@langchain/langgraph";
import { ResearchStateAnnotation } from "./state";
import { resolveCompany } from "./nodes/resolveCompany";
import { gatherEvidence } from "./nodes/gatherEvidence";
import { analyzeEvidence } from "./nodes/analyzeEvidence";
import { scoreAndValidate } from "./nodes/scoreAndValidate";
import { generateReport } from "./nodes/generateReport";

// Build StateGraph with annotated state channel
const builder = new StateGraph(ResearchStateAnnotation)
  .addNode("resolveCompany", resolveCompany)
  .addNode("gatherEvidence", gatherEvidence)
  .addNode("analyzeEvidence", analyzeEvidence)
  .addNode("scoreAndValidate", scoreAndValidate)
  .addNode("generateReport", generateReport);

// Wire nodes and dependencies
builder.addEdge(START, "resolveCompany");

// Routing logic based on resolution status
builder.addConditionalEdges(
  "resolveCompany",
  (state) => {
    if (state.resolved && !state.error) {
      return "continue";
    }
    return "abort";
  },
  {
    continue: "gatherEvidence",
    abort: END,
  }
);

builder.addEdge("gatherEvidence", "analyzeEvidence");
builder.addEdge("analyzeEvidence", "scoreAndValidate");
builder.addEdge("scoreAndValidate", "generateReport");
builder.addEdge("generateReport", END);

// Compile to a runnable graph execution model
export const graph = builder.compile();
export type ResearchGraphType = typeof graph;
