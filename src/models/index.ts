import { Schema, model, Types } from "mongoose";

const groupMember = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const groupSchema = new Schema(
  {
    legacyId: { type: String, index: true, sparse: true },
    name: { type: String, required: true },
    description: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [groupMember], default: [] },
  },
  { timestamps: true }
);
export const Group = model("Group", groupSchema);

const examAssignmentSchema = new Schema(
  {
    legacyId: { type: String, index: true, sparse: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", index: true },
  },
  { timestamps: true }
);
export const ExamAssignment = model("ExamAssignment", examAssignmentSchema);

const examInviteSchema = new Schema(
  {
    legacyId: { type: String, index: true, sparse: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    email: { type: String, required: true, lowercase: true, index: true },
    code: { type: String, required: true, unique: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    usedBy: { type: Schema.Types.ObjectId, ref: "User" },
    usedAt: Date,
  },
  { timestamps: true }
);
export const ExamInvite = model("ExamInvite", examInviteSchema);

const violationSchema = new Schema(
  {
    legacyId: { type: String, index: true, sparse: true },
    attemptId: { type: Schema.Types.ObjectId, ref: "Attempt", required: true, index: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    violationType: { type: String, required: true },
    details: Schema.Types.Mixed,
    snapshotPath: String, // GridFS file id (string) or external URL
  },
  { timestamps: true }
);
export const Violation = model("Violation", violationSchema);

const aiAccessGrantSchema = new Schema(
  {
    legacyId: { type: String, index: true, sparse: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    grantedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);
export const AiAccessGrant = model("AiAccessGrant", aiAccessGrantSchema);

const proctoringDefaultsSchema = new Schema(
  {
    proctoringEnabled: { type: Boolean, default: false },
    lockFullscreen: { type: Boolean, default: true },
    detectTabSwitch: { type: Boolean, default: true },
    blockCopyPaste: { type: Boolean, default: true },
    webcamSnapshots: { type: Boolean, default: false },
    snapshotIntervalSeconds: { type: Number, default: 30 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
export const ProctoringDefaults = model("ProctoringDefaults", proctoringDefaultsSchema);
