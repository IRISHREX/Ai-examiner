import { Attempt } from "../models/Attempt";
import { Question } from "../models/Question";

/**
 * Auto-grades an attempt:
 *   - MCQ & fill_blank: case-insensitive exact match
 *   - short_answer: leaves isCorrect=null (manual grading)
 */
export async function gradeAttempt(attemptId: string) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) throw new Error("Attempt not found");

  const questions = await Question.find({ examId: attempt.examId }).lean();
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  let earned = 0;
  let total = 0;

  for (const q of questions) total += q.points;

  for (const ans of attempt.answers) {
    const q = qMap.get(String(ans.questionId));
    if (!q) continue;
    if (q.questionType === "short_answer") {
      ans.isCorrect = undefined; // requires manual review
      ans.awardedPoints = 0;
      continue;
    }
    const correct =
      (ans.givenAnswer ?? "").trim().toLowerCase() ===
      q.correctAnswer.trim().toLowerCase();
    ans.isCorrect = correct;
    ans.awardedPoints = correct ? q.points : 0;
    if (correct) earned += q.points;
  }

  attempt.score = total > 0 ? Math.round((earned / total) * 10000) / 100 : 0;
  attempt.totalPoints = total;
  attempt.status = "submitted";
  attempt.submittedAt = new Date();
  await attempt.save();
  return attempt;
}
