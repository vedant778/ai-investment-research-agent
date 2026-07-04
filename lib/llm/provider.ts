import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";

export interface LLMConfig {
  temperature?: number;
}

export function getPrimaryLLM(config: LLMConfig = {}): BaseChatModel {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY environment variable in local workspace setup.");
  }
  
  return new ChatGoogleGenerativeAI({
    apiKey,
    model: "gemini-1.5-flash",
    temperature: config.temperature ?? 0.1,
  });
}
