import { Schema, model, Types } from "mongoose";

export type AttemptStatus = "in_progress" | "submitted";
export type ProctorAction = "none" | "dismissed" | "force_submitted" | "voided";

export interface IAnswer {
  questionId: Types.ObjectId;
  givenAnswer?: string;
  isCorrect?: boolean;
  awardedPoints?: number;
  createdAt: Date;
}

export interface IAttempt {
  _id: Types.ObjectId;
  legacyId?: string;
  examId: Types.ObjectId;
  userId: Types.ObjectId;
  status: AttemptStatus;
  startedAt: Date;
  submittedAt?: Date;
  score?: number;
  totalPoints?: number;
  questionOrder?: string[];
  answers: IAnswer[];
  resultEmailSentAt?: Date;
  proctorAction: ProctorAction;
  proctorActionBy?: Types.ObjectId;
  proctorActionAt?: Date;
}

const answerSchema = new Schema<IAnswer>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    givenAnswer: String,
    isCorrect: Boolean,
    awardedPoints: Number,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const attemptSchema = new Schema<IAttempt>(
  {
    legacyId: { type: String, index: true, sparse: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["in_progress", "submitted"], default: "in_progress" },
    startedAt: { type: Date, default: Date.now },
    submittedAt: Date,
    score: Number,
    totalPoints: Number,
    questionOrder: [String],
    answers: { type: [answerSchema], default: [] },
    resultEmailSentAt: Date,
    proctorAction: {
      type: String,
      enum: ["none", "dismissed", "force_submitted", "voided"],
      default: "none",
    },
    proctorActionBy: { type: Schema.Types.ObjectId, ref: "User" },
    proctorActionAt: Date,
  },
  { timestamps: true }
);

export const Attempt = model<IAttempt>("Attempt", attemptSchema);
