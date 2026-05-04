/**
 * Provider-agnostic LLM interface.
 * Add new providers under ./providers and register them here.
 */
import { llmConfig } from "../../config/llm";
import { ApiError } from "../../utils/apiError";
import { callOpenAI } from "./providers/openai";
import { callGemini } from "./providers/gemini";
import { callAnthropic } from "./providers/anthropic";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function chat(messages: ChatMessage[], opts?: { json?: boolean }): Promise<string> {
  if (!llmConfig.enabled) {
    throw new ApiError(
      503,
      "AI features are not configured. Set LLM_API_KEY in .env to enable."
    );
  }
  switch (llmConfig.provider) {
    case "openai":    return callOpenAI(messages, opts);
    case "gemini":    return callGemini(messages, opts);
    case "anthropic": return callAnthropic(messages, opts);
    default:
      throw new ApiError(500, `Unsupported LLM provider: ${llmConfig.provider}`);
  }
}

export { llmConfig };
