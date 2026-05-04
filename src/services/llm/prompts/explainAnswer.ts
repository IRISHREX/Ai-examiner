import { chat, ChatMessage } from "../index";

export async function explainAnswer(args: {
  question: string;
  correctAnswer: string;
  userAnswer?: string | null;
}) {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a friendly tutor. Explain in 2-4 sentences why the correct answer is right and, if applicable, why the user's answer is wrong.",
    },
    {
      role: "user",
      content: `Question: ${args.question}\nCorrect answer: ${args.correctAnswer}\nUser answer: ${args.userAnswer ?? "(none)"}`,
    },
  ];
  return chat(messages);
}
