import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/requireRole";
import * as auth from "../controllers/auth.controller";
import * as exams from "../controllers/exam.controller";
import * as attempts from "../controllers/attempt.controller";
import * as ai from "../controllers/ai.controller";

export const router = Router();

// --- Auth ---
router.post("/auth/signup", asyncHandler(auth.postSignup));
router.post("/auth/login",  asyncHandler(auth.postLogin));
router.get ("/auth/me", requireAuth, asyncHandler(auth.getMe));

// --- Exams ---
router.get   ("/exams",                  requireAuth, asyncHandler(exams.listExams));
router.post  ("/exams",                  requireAuth, requireAdmin, asyncHandler(exams.createExam));
router.get   ("/exams/:id",              requireAuth, asyncHandler(exams.getExam));
router.patch ("/exams/:id",              requireAuth, requireAdmin, asyncHandler(exams.updateExam));
router.delete("/exams/:id",              requireAuth, requireAdmin, asyncHandler(exams.deleteExam));

// --- Questions ---
router.get   ("/exams/:examId/questions", requireAuth,                asyncHandler(exams.listQuestions));
router.post  ("/exams/:examId/questions", requireAuth, requireAdmin,  asyncHandler(exams.createQuestion));
router.patch ("/questions/:id",           requireAuth, requireAdmin,  asyncHandler(exams.updateQuestion));
router.delete("/questions/:id",           requireAuth, requireAdmin,  asyncHandler(exams.deleteQuestion));

// --- Attempts ---
router.post("/attempts",              requireAuth, asyncHandler(attempts.startAttempt));
router.get ("/attempts/:id",          requireAuth, asyncHandler(attempts.getAttempt));
router.post("/attempts/:id/answers",  requireAuth, asyncHandler(attempts.saveAnswer));
router.post("/attempts/:id/submit",   requireAuth, asyncHandler(attempts.submitAttempt));
router.get ("/attempts/:id/review",   requireAuth, asyncHandler(attempts.reviewAttempt));
router.post("/attempts/:id/violations", requireAuth, asyncHandler(attempts.reportViolation));

// --- AI ---
router.post("/ai/generate-questions", requireAuth, asyncHandler(ai.postGenerateQuestions));
router.post("/ai/explain-answer",     requireAuth, asyncHandler(ai.postExplainAnswer));
