import { Schema, model, Types } from "mongoose";

export type QuestionType = "mcq" | "fill_blank" | "short_answer";

export interface IQuestion {
  _id: Types.ObjectId;
  legacyId?: string;
  examId: Types.ObjectId;
  position: number;
  questionType: QuestionType;
  questionText: string;
  options?: string[] | null;
  correctAnswer: string;
  explanation?: string;
  points: number;
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<IQuestion>(
  {
    legacyId: { type: String, index: true, sparse: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    position: { type: Number, default: 0 },
    questionType: { type: String, enum: ["mcq", "fill_blank", "short_answer"], required: true },
    questionText: { type: String, required: true },
    options: { type: Schema.Types.Mixed, default: null },
    correctAnswer: { type: String, required: true },
    explanation: String,
    points: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const Question = model<IQuestion>("Question", questionSchema);
