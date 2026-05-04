import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { Attempt } from "../models/Attempt";
import { Exam } from "../models/Exam";
import { Question } from "../models/Question";
import { ExamInvite, Violation } from "../models";
import { ApiError } from "../utils/apiError";
import { gradeAttempt } from "../services/grading.service";

export async function startAttempt(req: AuthedRequest, res: Response) {
  const { examId, accessCode } = req.body as { examId: string; accessCode?: string };
  const exam = await Exam.findById(examId);
  if (!exam || !exam.published) throw new ApiError(404, "Exam not available");
  if (exam.accessCode && exam.accessCode !== accessCode) {
    // Allow per-user invite code as a fallback
    const invite = await ExamInvite.findOne({ examId, code: accessCode, usedAt: null });
    if (!invite) throw new ApiError(403, "Invalid access code");
    invite.usedBy = req.user!.id as any;
    invite.usedAt = new Date();
    await invite.save();
  }
  const attempt = await Attempt.create({ examId, userId: req.user!.id });
  res.status(201).json({ attempt });
}

export async function getAttempt(req: AuthedRequest, res: Response) {
  const attempt = await Attempt.findById(req.params.id).lean();
  if (!attempt) throw new ApiError(404, "Attempt not found");
  const isOwner = String(attempt.userId) === req.user!.id;
  const isAdmin = req.user!.roles.some((r) => r === "admin" || r === "super_admin");
  if (!isOwner && !isAdmin) throw new ApiError(403, "Forbidden");
  res.json({ attempt });
}

export async function saveAnswer(req: AuthedRequest, res: Response) {
  const { questionId, givenAnswer } = req.body as { questionId: string; givenAnswer: string };
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) throw new ApiError(404, "Attempt not found");
  if (String(attempt.userId) !== req.user!.id) throw new ApiError(403, "Forbidden");
  if (attempt.status !== "in_progress") throw new ApiError(409, "Attempt already submitted");

  const idx = attempt.answers.findIndex((a) => String(a.questionId) === questionId);
  if (idx >= 0) {
    attempt.answers[idx].givenAnswer = givenAnswer;
  } else {
    attempt.answers.push({ questionId: questionId as any, givenAnswer, createdAt: new Date() });
  }
  await attempt.save();
  res.json({ ok: true });
}

export async function submitAttempt(req: AuthedRequest, res: Response) {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) throw new ApiError(404, "Attempt not found");
  if (String(attempt.userId) !== req.user!.id) throw new ApiError(403, "Forbidden");
  const graded = await gradeAttempt(req.params.id);
  // TODO Phase 2: if exam.autoEmailResults → enqueue email
  res.json({ attempt: graded });
}

export async function reviewAttempt(req: AuthedRequest, res: Response) {
  const attempt = await Attempt.findById(req.params.id).lean();
  if (!attempt) throw new ApiError(404, "Attempt not found");
  const exam = await Exam.findById(attempt.examId).lean();
  if (!exam) throw new ApiError(404, "Exam not found");

  const isAdmin = req.user!.roles.some((r) => r === "admin" || r === "super_admin");
  const questions = await Question.find({ examId: attempt.examId }).lean();

  // Apply taker visibility flags
  const sanitized = questions.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    questionType: q.questionType,
    options: q.options,
    points: q.points,
    correctAnswer: isAdmin || exam.showCorrectAnswers ? q.correctAnswer : undefined,
    explanation: isAdmin || exam.showExplanations ? q.explanation : undefined,
  }));

  res.json({
    attempt: {
      ...attempt,
      score: isAdmin || exam.showScore ? attempt.score : undefined,
    },
    questions: sanitized,
    flags: {
      showScore: exam.showScore,
      showCorrectAnswers: exam.showCorrectAnswers,
      showExplanations: exam.showExplanations,
    },
  });
}

export async function reportViolation(req: AuthedRequest, res: Response) {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) throw new ApiError(404, "Attempt not found");
  if (String(attempt.userId) !== req.user!.id) throw new ApiError(403, "Forbidden");
  const v = await Violation.create({
    attemptId: attempt._id,
    examId: attempt.examId,
    userId: req.user!.id,
    violationType: req.body.violationType,
    details: req.body.details,
    snapshotPath: req.body.snapshotPath,
  });
  res.status(201).json({ violation: v });
}
