import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProgress extends Document {
  userId: string;
  lessonId: string;
  status: "started" | "completed";
  completedAt?: string;
  lastAccessedAt: string;
}

const ProgressSchema: Schema = new Schema({
  userId: { type: String, required: true },
  lessonId: { type: String, required: true },
  status: { type: String, enum: ["started", "completed"], required: true },
  completedAt: { type: String },
  lastAccessedAt: { type: String, default: () => new Date().toISOString() }
});

// Compound index to quickly fetch/update a specific student's progress for a specific lesson
ProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const Progress: Model<IProgress> = mongoose.models.Progress || mongoose.model<IProgress>("Progress", ProgressSchema);

