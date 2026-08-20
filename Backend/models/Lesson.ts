import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILesson extends Document {
  id: string;
  title: string;
  description: string;
  type: "video" | "article";
  content: string;
  duration: string;
  authorId: string;
  authorName: string;
  thumbnailUrl: string;
  createdAt: string;
  courseName: string;
}

const LessonSchema: Schema = new Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, enum: ["video", "article"], required: true },
  content: { type: String, required: true },
  duration: { type: String, required: true },
  authorId: { type: String, required: true },
  authorName: { type: String, required: true },
  thumbnailUrl: { 
    type: String, 
    default: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60" 
  },
  createdAt: { type: String, default: () => new Date().toISOString() },
  courseName: { type: String, default: "General Studies" }
});

export const Lesson: Model<ILesson> = mongoose.models.Lesson || mongoose.model<ILesson>("Lesson", LessonSchema);

