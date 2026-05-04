import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { generateQuestions } from "../services/llm/prompts/generateQuestions";
import { explainAnswer } from "../services/llm/prompts/explainAnswer";
import { llmConfig } from "../services/llm";
import { AiAccessGrant } from "../models";
import { Exam } from "../models/Exam";
import { ApiError } from "../utils/apiError";

async function ensureAiAccess(req: AuthedRequest, examId?: string) {
  if (!llmConfig.enabled) throw new ApiError(503, "AI features not configured");
  const isAdmin = req.user!.roles.some((r) => r === "admin" || r === "super_admin");
  if (!isAdmin) {
    const grant = await AiAccessGrant.exists({ userId: req.user!.id });
    if (!grant) throw new ApiError(403, "AI access not granted");
  }
  if (examId) {
    const exam = await Exam.findById(examId).select("aiEnabled").lean();
    if (!exam?.aiEnabled) throw new ApiError(403, "AI not enabled for this exam");
  }
}

export async function postGenerateQuestions(req: AuthedRequest, res: Response) {
  await ensureAiAccess(req, req.body.examId);
  const result = await generateQuestions(req.body);
  res.json(result);
}

export async function postExplainAnswer(req: AuthedRequest, res: Response) {
  await ensureAiAccess(req);
  const explanation = await explainAnswer(req.body);
  res.json({ explanation });
}
