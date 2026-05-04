import { llmConfig } from "../../../config/llm";
import { ChatMessage } from "../index";
import { ApiError } from "../../../utils/apiError";

export async function callAnthropic(messages: ChatMessage[], _opts?: { json?: boolean }) {
  const system = messages.find((m) => m.role === "system")?.content;
  const userMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": llmConfig.apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: llmConfig.model,
      max_tokens: 2048,
      ...(system ? { system } : {}),
      messages: userMessages,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(502, `Anthropic ${res.status}: ${text}`);
  }
  const data = await res.json();
  return data.content?.[0]?.text ?? "";
}
