import mongoose, { Schema, Document, Model } from "mongoose";

export interface IQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface IQuiz extends Document {
  id: string;
  title: string;
  description: string;
  courseName: string;
  duration?: string;
  passingScore?: number;
  questions: IQuizQuestion[];
  createdAt: string;
  authorId?: string;
  authorName?: string;
}

const QuizQuestionSchema = new Schema(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true, default: 0 },
    explanation: { type: String, default: "" }
  },
  { _id: false }
);

const QuizSchema: Schema = new Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  courseName: { type: String, required: true },
  duration: { type: String, default: "15 mins" },
  passingScore: { type: Number, default: 70 },
  questions: { type: [QuizQuestionSchema], default: [] },
  createdAt: { type: String, default: () => new Date().toISOString() },
  authorId: { type: String },
  authorName: { type: String }
});

export const Quiz: Model<IQuiz> = 
  mongoose.models.Quiz || mongoose.model<IQuiz>("Quiz", QuizSchema);
