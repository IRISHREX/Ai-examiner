import { Schema, model, Types } from "mongoose";

export interface IExam {
  _id: Types.ObjectId;
  legacyId?: string;
  ownerId: Types.ObjectId;
  title: string;
  description?: string;
  subject?: string;
  topic?: string;
  timeLimitMinutes?: number;
  shuffleQuestions: boolean;
  showAnswersToTakers: boolean;
  published: boolean;
  accessCode?: string;
  showScore: boolean;
  showCorrectAnswers: boolean;
  showExplanations: boolean;
  autoEmailResults: boolean;
  aiEnabled: boolean;
  passThreshold: number;
  proctoring: {
    enabled: boolean;
    lockFullscreen: boolean;
    detectTabSwitch: boolean;
    blockCopyPaste: boolean;
    webcamSnapshots: boolean;
    snapshotIntervalSeconds: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const examSchema = new Schema<IExam>(
  {
    legacyId: { type: String, index: true, sparse: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    description: String,
    subject: String,
    topic: String,
    timeLimitMinutes: Number,
    shuffleQuestions: { type: Boolean, default: true },
    showAnswersToTakers: { type: Boolean, default: false },
    published: { type: Boolean, default: false, index: true },
    accessCode: { type: String, index: true, sparse: true },
    showScore: { type: Boolean, default: true },
    showCorrectAnswers: { type: Boolean, default: false },
    showExplanations: { type: Boolean, default: false },
    autoEmailResults: { type: Boolean, default: false },
    aiEnabled: { type: Boolean, default: false },
    passThreshold: { type: Number, default: 60 },
    proctoring: {
      enabled: { type: Boolean, default: false },
      lockFullscreen: { type: Boolean, default: true },
      detectTabSwitch: { type: Boolean, default: true },
      blockCopyPaste: { type: Boolean, default: true },
      webcamSnapshots: { type: Boolean, default: false },
      snapshotIntervalSeconds: { type: Number, default: 30 },
    },
  },
  { timestamps: true }
);

export const Exam = model<IExam>("Exam", examSchema);
