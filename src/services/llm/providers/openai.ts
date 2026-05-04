import { llmConfig } from "../../../config/llm";
import { ChatMessage } from "../index";
import { ApiError } from "../../../utils/apiError";

export async function callOpenAI(messages: ChatMessage[], opts?: { json?: boolean }) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${llmConfig.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: llmConfig.model,
      messages,
      ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(502, `OpenAI ${res.status}: ${text}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
