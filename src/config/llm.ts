import { env } from "./env";

/**
 * LLM provider configuration. Read by services/llm/index.ts.
 *
 * To activate AI features:
 *   1. Buy an API key from your chosen provider
 *   2. Set LLM_PROVIDER, LLM_MODEL, LLM_API_KEY in .env
 *   3. Restart the server — no code changes needed
 *
 * Recommended models (as of 2026):
 *   openai:    gpt-4o-mini (cheap), gpt-4o, gpt-5
 *   gemini:    gemini-2.5-flash (cheap), gemini-2.5-pro
 *   anthropic: claude-3-5-haiku (cheap), claude-3-5-sonnet
 */
export const llmConfig = {
  provider: env.LLM_PROVIDER,
  model: env.LLM_MODEL,
  apiKey: env.LLM_API_KEY,
  enabled: Boolean(env.LLM_API_KEY),
};
