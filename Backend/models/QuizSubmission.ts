import mongoose, { Schema, Document, Model } from "mongoose";

export interface IQuizSubmission extends Document {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  quizId: string;
  quizTitle: string;
  courseName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passingScore: number;
  passed: boolean;
  timeSpent?: string;
  answers?: { [questionId: string]: number };
  completedAt: string;
}

const QuizSubmissionSchema: Schema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  userName: { type: String, required: true },
  userEmail: { type: String, required: true },
  quizId: { type: String, required: true, index: true },
  quizTitle: { type: String, required: true },
  courseName: { type: String, required: true, index: true },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  percentage: { type: Number, required: true },
  passingScore: { type: Number, required: true, default: 70 },
  passed: { type: Boolean, required: true },
  timeSpent: { type: String, default: "10 mins" },
  answers: { type: Schema.Types.Mixed, default: {} },
  completedAt: { type: String, default: () => new Date().toISOString() }
});

export const QuizSubmission: Model<IQuizSubmission> =
  mongoose.models.QuizSubmission ||
  mongoose.model<IQuizSubmission>("QuizSubmission", QuizSubmissionSchema);
