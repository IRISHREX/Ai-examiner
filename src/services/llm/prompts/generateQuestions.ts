import { chat, ChatMessage } from "../index";

export interface GenerateQuestionsInput {
  subject?: string;
  topic: string;
  count: number;
  questionType: "mcq" | "fill_blank" | "short_answer";
  difficulty?: "easy" | "medium" | "hard";
  contextText?: string; // optional source material
}

export async function generateQuestions(input: GenerateQuestionsInput) {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You generate exam questions in strict JSON. Respond with an object: " +
        '{ "questions": [ { "questionText": string, "questionType": "mcq"|"fill_blank"|"short_answer", ' +
        '"options": string[]|null, "correctAnswer": string, "explanation": string, "points": number } ] }',
    },
    {
      role: "user",
      content: JSON.stringify(input),
    },
  ];
  const raw = await chat(messages, { json: true });
  return JSON.parse(raw) as {
    questions: Array<{
      questionText: string;
      questionType: GenerateQuestionsInput["questionType"];
      options: string[] | null;
      correctAnswer: string;
      explanation: string;
      points: number;
    }>;
  };
}
