import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "./models/User";
import { Lesson } from "./models/Lesson";
import { Progress } from "./models/Progress";
import { CourseTrack } from "./models/CourseTrack";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

let isConnected = false;

export function isMongoActive(): boolean {
  return isConnected;
}

export async function connectDB() {
  if (!MONGODB_URI) {
    console.warn("\n==================================================");
    console.warn("[WARNING] MONGODB_URI environment variable is missing.");
    console.warn("The server will fall back to using 'db.json' for local data storage.");
    console.warn("To use MongoDB, please configure MONGODB_URI in your environment / secrets.");
    console.warn("==================================================\n");
    return false;
  }

  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(MONGODB_URI);
    isConnected = true;
    console.log("Successfully connected to MongoDB!");

    // Seed data if database is empty
    await seedDatabase();
    return true;
  } catch (error) {
    console.error("Failed to connect to MongoDB, falling back to local file storage:", error);
    isConnected = false;
    return false;
  }
}

async function seedDatabase() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log("Database is empty. Seeding default users...");
      const defaultUsers = [
        {
          id: "user-1",
          email: "instructor@apex.edu",
          passwordHash: bcrypt.hashSync("password123", 10),
          name: "Dr. Sarah Jenkins",
          role: "instructor" as const,
          createdAt: new Date().toISOString()
        },
        {
          id: "user-2",
          email: "student@apex.edu",
          passwordHash: bcrypt.hashSync("password123", 10),
          name: "Alex Rivera",
          role: "student" as const,
          createdAt: new Date().toISOString()
        },
        {
          id: "user-3",
          email: "student2@apex.edu",
          passwordHash: bcrypt.hashSync("password123", 10),
          name: "Mia Thompson",
          role: "student" as const,
          createdAt: new Date().toISOString()
        }
      ];
      await User.insertMany(defaultUsers);
      console.log("Seeded default users successfully.");
    }

    const lessonCount = await Lesson.countDocuments();
    if (lessonCount === 0) {
      console.log("Seeding default lessons...");
      const defaultLessons = [
        {
          id: "lesson-1",
          title: "Introduction to Modern Web Architectures",
          description: "Learn about Single Page Applications, SSR, Static Site Generation, and how APIs glue the web together.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "15 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          courseName: "Fullstack Web Architectures & Workflows"
        },
        {
          id: "lesson-2",
          title: "Mastering Tailwind CSS v4 Layouts",
          description: "Deep dive into CSS Grid, Flexbox, layout boundaries, and transition animations using Tailwind CSS utility classes.",
          type: "article" as const,
          content: `# Mastering Tailwind CSS v4 Layouts\n\nTailwind CSS has completely transformed how we design UI. Instead of writing separate CSS files, we compose utilities on HTML elements directly.\n\n## Flexbox vs. CSS Grid\n\n### 1. Flexbox\nFlexbox is ideal for single-dimension layouts (either a single row or single column).\n- Use \`flex\` to initiate a flex container.\n- Use \`items-center\` and \`justify-between\` to control alignment along the axes.\n\n### 2. Grid\nCSS Grid is built for two-dimensional layouts, holding both rows and columns.\n- Use \`grid\` to initiate a grid container.\n- Design responsive layouts using \`grid-cols-1 md:grid-cols-2 lg:grid-cols-3\` utilities.\n\n## Best Practices for Dark Mode\nWhen creating accessible dark mode designs with Tailwind CSS:\n- Use dark muted backgrounds such as \`bg-zinc-950\` or \`bg-slate-900\`.\n- Keep text readable using \`text-zinc-100\` for primary labels and \`text-zinc-400\` for secondary descriptions.\n- Ensure buttons have strong contrast when hovered or focused.`,
          duration: "10 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          courseName: "Fullstack Web Architectures & Workflows"
        },
        {
          id: "lesson-3",
          title: "Designing Minimalist User Interfaces",
          description: "An editorial exploration into negative space, content hierarchy, tracking, and font selections for professional UIs.",
          type: "article" as const,
          content: `# Designing Minimalist User Interfaces\n\nMinimalism is not about removing features; it is about reducing distraction and emphasizing typography, pacing, and visual rhythm.\n\n## Key Design Principles\n\n### 1. Negative Space (Whitespace)\nNegative space is a structural choice, not empty area. It directs focus to the core elements of the application.\n- Use generous margins and paddings: \`p-6 md:p-8 lg:p-12\`.\n- Keep cards and text modules separated with breathing room.\n\n### 2. Typography Pairings\nA cohesive mood is driven by your typography:\n- **Display Headings**: Use font weights like \`font-semibold\` with tracking like \`tracking-tight\`.\n- **UI & Controls**: Standard neutral fonts (like Inter) configured with letter spacing.\n- **Data & Metadata**: Monospace styling like \`font-mono text-xs\`.\n\n### 3. Purposeful Accents\nLimit color accents (e.g. emerald, amber, or violet) to actionable controls, status indications, and active navigation nodes. This keeps the layout balanced and accessible.`,
          duration: "12 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
          courseName: "UI/UX Design & Advanced JS"
        },
        {
          id: "lesson-4",
          title: "Asynchronous JavaScript and Event Loops",
          description: "Demystify call stacks, microtask queues, Web APIs, and asynchronous programming in Node.js and the browser.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/8aGhZQkoFbQ",
          duration: "25 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "UI/UX Design & Advanced JS"
        },
        {
          id: "lesson-comm-1",
          title: "Introduction to Communication Ethics",
          description: "Establish core terminology, moral frameworks, and professional responsibilities in communication systems.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "15 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-2",
          title: "Truthfulness and Honesty in Media",
          description: "Analyze journalistic code, verification standards, and the moral duty of reporting fact versus fiction.",
          type: "article" as const,
          content: `# Truthfulness and Honesty in Media\n\nThe foundational ethical duty of all communicators is truthfulness. Media organizations, public relations practitioners, and researchers hold a social contract with their audiences.\n\n## Core Truthfulness Directives\n1. **Fact-checking and Verification**: Information must be verified with primary sources before publishing.\n2. **Contextual Completeness**: Avoid stripping quotes, statistics, or reports out of context to fit specific narratives.\n3. **Clarity**: Keep facts clearly distinguished from editorial commentaries or speculative hypotheses.`,
          duration: "10 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-3",
          title: "The Ethics of Digital Persuasion",
          description: "Examine behavioral targeting, digital influence, nudging, and ethical boundaries in public relations and marketing.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "12 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-4",
          title: "Confidentiality and Privacy in the Modern Age",
          description: "Delve into privacy rights, source protection, and the ethical management of sensitive data pools.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "18 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-5",
          title: "Cultural Diversity and Respect in Global Discourse",
          description: "Learn to communicate across diverse demographics with structural respect, active listening, and inclusivity.",
          type: "article" as const,
          content: `# Cultural Diversity and Respect in Global Discourse\n\nCommunicating globally requires understanding cultural nuances, respecting localized standards of privacy, and practicing active, empathetic listening.\n\n## Principles of Global Engagement\n1. **Empathetic Alignment**: Listen to comprehend, not just to draft responses.\n2. **Linguistic Precision**: Avoid idioms, technical jargons, or expressions that may alienate or lead to severe mistranslations.\n3. **Inclusivity by Default**: Ensure all representative systems, illustrations, and examples respect global demographic backgrounds.`,
          duration: "15 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-6",
          title: "Navigating Workplace Conflicts with Integrity",
          description: "Practical strategies for resolution, professional mediation, feedback ethics, and maintaining team cohesion.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "14 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        },
        {
          id: "lesson-comm-7",
          title: "Responsible AI and Automated Communication",
          description: "Analyze the implications of generative models, synthetic messaging, deepfakes, and algorithmic bias in modern media.",
          type: "video" as const,
          content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          duration: "20 mins",
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins",
          thumbnailUrl: "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=500&auto=format&fit=crop&q=60",
          createdAt: new Date().toISOString(),
          courseName: "Communication Ethics"
        }
      ];
      await Lesson.insertMany(defaultLessons);
      console.log("Seeded default lessons successfully.");
    }

    const progressCount = await Progress.countDocuments();
    if (progressCount === 0) {
      console.log("Seeding default student progress...");
      const defaultProgress = [
        {
          userId: "user-2",
          lessonId: "lesson-1",
          status: "completed" as const,
          completedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
          lastAccessedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
        },
        {
          userId: "user-2",
          lessonId: "lesson-2",
          status: "started" as const,
          lastAccessedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
        },
        {
          userId: "user-3",
          lessonId: "lesson-1",
          status: "completed" as const,
          completedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          lastAccessedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
        }
      ];
      await Progress.insertMany(defaultProgress);
      console.log("Seeded default progress logs successfully.");
    }

    const courseTrackCount = await CourseTrack.countDocuments();
    if (courseTrackCount === 0) {
      console.log("Seeding default course tracks...");
      const defaultTracks = [
        {
          id: "track-1",
          name: "Fullstack Web Architectures & Workflows",
          description: "Master modern fullstack architectures, reactive layout boundaries, Tailwind CSS v4 workflows, and production delivery.",
          createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins"
        },
        {
          id: "track-2",
          name: "UI/UX Design & Advanced JS",
          description: "Deepen your expertise in geometric typography layouts, white-space density rules, and demystify standard event loop systems.",
          createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins"
        },
        {
          id: "track-3",
          name: "Communication Ethics",
          description: "Explore moral frameworks, professional responsibilities, media integrity, digital persuasion, privacy ethics, and responsible AI communication.",
          createdAt: new Date().toISOString(),
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins"
        },
        {
          id: "track-4",
          name: "General Studies",
          description: "Core foundational lectures, cross-disciplinary masterclasses, and introductory syllabus materials.",
          createdAt: new Date().toISOString(),
          authorId: "user-1",
          authorName: "Dr. Sarah Jenkins"
        }
      ];
      await CourseTrack.insertMany(defaultTracks);
      console.log("Seeded default course tracks successfully.");
    }
  } catch (err) {
    console.error("Error seeding MongoDB:", err);
  }
}
