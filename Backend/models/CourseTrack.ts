import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICourseTrack extends Document {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  authorId?: string;
  authorName?: string;
}

const CourseTrackSchema: Schema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  createdAt: { type: String, default: () => new Date().toISOString() },
  authorId: { type: String },
  authorName: { type: String }
});

export const CourseTrack: Model<ICourseTrack> = 
  mongoose.models.CourseTrack || mongoose.model<ICourseTrack>("CourseTrack", CourseTrackSchema);
