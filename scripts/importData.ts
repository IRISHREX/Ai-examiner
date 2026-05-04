/**
 * One-off importer: reads ./data-export/*.json (exported from old Lovable Cloud DB)
 * and seeds MongoDB.
 *
 * Run: npm run import
 *
 * Notes:
 *   - Existing collections are wiped before import. Comment out the deleteMany() calls
 *     at the top if you want to merge instead.
 *   - Users get a placeholder password; they must use "Forgot password" or admin reset.
 *     The original Supabase auth.users password hashes cannot be migrated.
 *   - legacyId fields preserve the original UUIDs so we can rebuild references.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { connectDb } from "../src/config/db";
import { User } from "../src/models/User";
import { Exam } from "../src/models/Exam";
import { Question } from "../src/models/Question";
import { Attempt } from "../src/models/Attempt";
import {
  Group,
  ExamAssignment,
  ExamInvite,
  Violation,
  AiAccessGrant,
  ProctoringDefaults,
} from "../src/models";
import mongoose from "mongoose";

const DATA = path.join(__dirname, "..", "data-export");
const read = <T>(name: string): T[] => {
  const file = path.join(DATA, `${name}.json`);
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, "utf8").trim();
  if (!text || text === "[]") return [];
  return JSON.parse(text);
};

async function main() {
  await connectDb();
  console.log("🧹 Wiping existing collections…");
  await Promise.all([
    User.deleteMany({}),
    Exam.deleteMany({}),
    Question.deleteMany({}),
    Attempt.deleteMany({}),
    Group.deleteMany({}),
    ExamAssignment.deleteMany({}),
    ExamInvite.deleteMany({}),
    Violation.deleteMany({}),
    AiAccessGrant.deleteMany({}),
    ProctoringDefaults.deleteMany({}),
  ]);

  // ---- USERS ----
  const profiles = read<any>("profiles");
  const userRoles = read<any>("user_roles");
  const rolesByUser = new Map<string, string[]>();
  for (const r of userRoles) {
    const arr = rolesByUser.get(r.user_id) ?? [];
    arr.push(r.role);
    rolesByUser.set(r.user_id, arr);
  }
  const placeholderHash = await bcrypt.hash("CHANGE_ME_" + Date.now(), 10);
  const userIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const p of profiles) {
    const u = await User.create({
      legacyId: p.id,
      email: p.email,
      displayName: p.display_name,
      passwordHash: placeholderHash,
      roles: rolesByUser.get(p.id) ?? ["taker"],
    });
    userIdMap.set(p.id, u._id);
  }
  console.log(`👤 Users: ${profiles.length}`);

  // ---- EXAMS ----
  const exams = read<any>("exams");
  const examIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const e of exams) {
    const ownerObj = userIdMap.get(e.owner_id);
    if (!ownerObj) continue;
    const created = await Exam.create({
      legacyId: e.id,
      ownerId: ownerObj,
      title: e.title,
      description: e.description,
      subject: e.subject,
      topic: e.topic,
      timeLimitMinutes: e.time_limit_minutes,
      shuffleQuestions: e.shuffle_questions,
      showAnswersToTakers: e.show_answers_to_takers,
      published: e.published,
      accessCode: e.access_code,
      showScore: e.show_score,
      showCorrectAnswers: e.show_correct_answers,
      showExplanations: e.show_explanations,
      autoEmailResults: e.auto_email_results,
      aiEnabled: e.ai_enabled,
      passThreshold: e.pass_threshold,
      proctoring: {
        enabled: e.proctoring_enabled,
        lockFullscreen: e.proctor_lock_fullscreen,
        detectTabSwitch: e.proctor_detect_tab_switch,
        blockCopyPaste: e.proctor_block_copy_paste,
        webcamSnapshots: e.proctor_webcam_snapshots,
        snapshotIntervalSeconds: e.proctor_snapshot_interval_seconds,
      },
    });
    examIdMap.set(e.id, created._id);
  }
  console.log(`📝 Exams: ${exams.length}`);

  // ---- QUESTIONS ----
  const questions = read<any>("questions");
  const questionIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const q of questions) {
    const examObj = examIdMap.get(q.exam_id);
    if (!examObj) continue;
    const created = await Question.create({
      legacyId: q.id,
      examId: examObj,
      position: q.position,
      questionType: q.question_type,
      questionText: q.question_text,
      options: q.options,
      correctAnswer: q.correct_answer,
      explanation: q.explanation,
      points: q.points,
    });
    questionIdMap.set(q.id, created._id);
  }
  console.log(`❓ Questions: ${questions.length}`);

  // ---- ATTEMPTS + ANSWERS ----
  const attempts = read<any>("attempts");
  const answers = read<any>("answers");
  const answersByAttempt = new Map<string, any[]>();
  for (const a of answers) {
    const arr = answersByAttempt.get(a.attempt_id) ?? [];
    arr.push(a);
    answersByAttempt.set(a.attempt_id, arr);
  }
  const attemptIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const a of attempts) {
    const examObj = examIdMap.get(a.exam_id);
    const userObj = userIdMap.get(a.user_id);
    if (!examObj || !userObj) continue;
    const ans = (answersByAttempt.get(a.id) ?? [])
      .map((x) => ({
        questionId: questionIdMap.get(x.question_id),
        givenAnswer: x.given_answer,
        isCorrect: x.is_correct,
        awardedPoints: x.awarded_points,
        createdAt: new Date(x.created_at),
      }))
      .filter((x) => x.questionId);
    const created = await Attempt.create({
      legacyId: a.id,
      examId: examObj,
      userId: userObj,
      status: a.status,
      startedAt: new Date(a.started_at),
      submittedAt: a.submitted_at ? new Date(a.submitted_at) : undefined,
      score: a.score,
      totalPoints: a.total_points,
      questionOrder: a.question_order,
      answers: ans,
      resultEmailSentAt: a.result_email_sent_at ? new Date(a.result_email_sent_at) : undefined,
      proctorAction: a.proctor_action,
      proctorActionBy: a.proctor_action_by ? userIdMap.get(a.proctor_action_by) : undefined,
      proctorActionAt: a.proctor_action_at ? new Date(a.proctor_action_at) : undefined,
    });
    attemptIdMap.set(a.id, created._id);
  }
  console.log(`📊 Attempts: ${attempts.length}, Answers: ${answers.length}`);

  // ---- GROUPS ----
  const groups = read<any>("groups");
  const groupMembers = read<any>("group_members");
  const membersByGroup = new Map<string, any[]>();
  for (const m of groupMembers) {
    const arr = membersByGroup.get(m.group_id) ?? [];
    arr.push(m);
    membersByGroup.set(m.group_id, arr);
  }
  const groupIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const g of groups) {
    const creator = userIdMap.get(g.created_by);
    if (!creator) continue;
    const members = (membersByGroup.get(g.id) ?? [])
      .map((m) => ({ userId: userIdMap.get(m.user_id), addedAt: new Date(m.added_at) }))
      .filter((m) => m.userId);
    const created = await Group.create({
      legacyId: g.id,
      name: g.name,
      description: g.description,
      createdBy: creator,
      members,
    });
    groupIdMap.set(g.id, created._id);
  }
  console.log(`👥 Groups: ${groups.length}`);

  // ---- EXAM ASSIGNMENTS ----
  for (const a of read<any>("exam_assignments")) {
    const exam = examIdMap.get(a.exam_id);
    if (!exam) continue;
    await ExamAssignment.create({
      legacyId: a.id,
      examId: exam,
      userId: a.user_id ? userIdMap.get(a.user_id) : undefined,
      groupId: a.group_id ? groupIdMap.get(a.group_id) : undefined,
    });
  }

  // ---- EXAM INVITES ----
  for (const i of read<any>("exam_invites")) {
    const exam = examIdMap.get(i.exam_id);
    const creator = userIdMap.get(i.created_by);
    if (!exam || !creator) continue;
    await ExamInvite.create({
      legacyId: i.id,
      examId: exam,
      email: i.email,
      code: i.code,
      createdBy: creator,
      usedBy: i.used_by ? userIdMap.get(i.used_by) : undefined,
      usedAt: i.used_at ? new Date(i.used_at) : undefined,
    });
  }

  // ---- VIOLATIONS ----
  for (const v of read<any>("exam_violations")) {
    const exam = examIdMap.get(v.exam_id);
    const user = userIdMap.get(v.user_id);
    const att  = attemptIdMap.get(v.attempt_id);
    if (!exam || !user || !att) continue;
    await Violation.create({
      legacyId: v.id,
      attemptId: att,
      examId: exam,
      userId: user,
      violationType: v.violation_type,
      details: v.details,
      snapshotPath: v.snapshot_path,
    });
  }

  // ---- AI GRANTS ----
  for (const g of read<any>("ai_access_grants")) {
    const user = userIdMap.get(g.user_id);
    const granter = userIdMap.get(g.granted_by);
    if (!user || !granter) continue;
    await AiAccessGrant.create({
      legacyId: g.id,
      userId: user,
      grantedBy: granter,
    });
  }

  // ---- PROCTORING DEFAULTS (singleton) ----
  const defaults = read<any>("proctoring_defaults")[0];
  if (defaults) {
    await ProctoringDefaults.create({
      proctoringEnabled: defaults.proctoring_enabled,
      lockFullscreen: defaults.lock_fullscreen,
      detectTabSwitch: defaults.detect_tab_switch,
      blockCopyPaste: defaults.block_copy_paste,
      webcamSnapshots: defaults.webcam_snapshots,
      snapshotIntervalSeconds: defaults.snapshot_interval_seconds,
      updatedBy: defaults.updated_by ? userIdMap.get(defaults.updated_by) : undefined,
    });
  }

  console.log("✅ Import complete");
  console.log("⚠️  All migrated users have a placeholder password — they must reset it.");
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
