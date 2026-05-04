import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { Exam } from "../models/Exam";
import { Question } from "../models/Question";
import { ApiError } from "../utils/apiError";

export async function listExams(req: AuthedRequest, res: Response) {
  const isAdmin = req.user!.roles.some((r) => r === "admin" || r === "super_admin");
  const filter = isAdmin ? {} : { published: true };
  const exams = await Exam.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ exams });
}

export async function getExam(req: AuthedRequest, res: Response) {
  const exam = await Exam.findById(req.params.id).lean();
  if (!exam) throw new ApiError(404, "Exam not found");
  res.json({ exam });
}

export async function createExam(req: AuthedRequest, res: Response) {
  const exam = await Exam.create({ ...req.body, ownerId: req.user!.id });
  res.status(201).json({ exam });
}

export async function updateExam(req: AuthedRequest, res: Response) {
  const exam = await Exam.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!exam) throw new ApiError(404, "Exam not found");
  res.json({ exam });
}

export async function deleteExam(req: AuthedRequest, res: Response) {
  const exam = await Exam.findByIdAndDelete(req.params.id);
  if (!exam) throw new ApiError(404, "Exam not found");
  await Question.deleteMany({ examId: exam._id });
  res.status(204).end();
}

export async function listQuestions(req: AuthedRequest, res: Response) {
  const questions = await Question.find({ examId: req.params.examId }).sort({ position: 1 }).lean();
  res.json({ questions });
}

export async function createQuestion(req: AuthedRequest, res: Response) {
  const q = await Question.create({ ...req.body, examId: req.params.examId });
  res.status(201).json({ question: q });
}

export async function updateQuestion(req: AuthedRequest, res: Response) {
  const q = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!q) throw new ApiError(404, "Question not found");
  res.json({ question: q });
}

export async function deleteQuestion(req: AuthedRequest, res: Response) {
  const q = await Question.findByIdAndDelete(req.params.id);
  if (!q) throw new ApiError(404, "Question not found");
  res.status(204).end();
}
