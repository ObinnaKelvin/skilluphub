import express from "express";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

import { connectDB, isMongoActive } from "./db";
import { User } from "./models/User";
import { Lesson } from "./models/Lesson";
import { Progress } from "./models/Progress";
import { CourseTrack } from "./models/CourseTrack";
import { Quiz } from "./models/Quiz";
import { QuizSubmission } from "./models/QuizSubmission";

dotenv.config();

// Secret for signing JWTs
const JWT_SECRET = process.env.JWT_SECRET || "apex-secret-key-learning-2026";

// Set up directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(process.cwd(), "db.json");

// Local DB Schema for fallback
interface SchemaDB {
  users: Array<{
    id: string;
    email: string;
    passwordHash: string;
    name: string;
    role: "instructor" | "student";
    createdAt: string;
  }>;
  courseTracks?: Array<{
    id: string;
    name: string;
    description: string;
    createdAt: string;
    authorId?: string;
    authorName?: string;
  }>;
  quizzes?: Array<{
    id: string;
    title: string;
    description: string;
    courseName: string;
    duration?: string;
    passingScore?: number;
    questions: Array<{
      id: string;
      question: string;
      options: string[];
      correctIndex: number;
      explanation?: string;
    }>;
    createdAt: string;
    authorId?: string;
    authorName?: string;
  }>;
  lessons: Array<{
    id: string;
    title: string;
    description: string;
    type: "video" | "article";
    content: string;
    duration: string;
    authorId: string;
    authorName: string;
    thumbnailUrl?: string;
    createdAt: string;
    courseName?: string;
  }>;
  progress: Array<{
    userId: string;
    lessonId: string;
    status: "started" | "completed";
    completedAt?: string;
    lastAccessedAt: string;
  }>;
  quizSubmissions?: Array<{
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
  }>;
}

// Initial Local Seed Data
const DEFAULT_USERS: SchemaDB["users"] = [
  {
    id: "user-1",
    email: "instructor@apex.edu",
    passwordHash: bcrypt.hashSync("password123", 10),
    name: "Dr. Sarah Jenkins",
    role: "instructor",
    createdAt: new Date().toISOString()
  },
  {
    id: "user-2",
    email: "student@apex.edu",
    passwordHash: bcrypt.hashSync("password123", 10),
    name: "Alex Rivera",
    role: "student",
    createdAt: new Date().toISOString()
  },
  {
    id: "user-3",
    email: "student2@apex.edu",
    passwordHash: bcrypt.hashSync("password123", 10),
    name: "Mia Thompson",
    role: "student",
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_LESSONS: SchemaDB["lessons"] = [
  {
    id: "lesson-1",
    title: "Introduction to Modern Web Architectures",
    description: "Learn about Single Page Applications, SSR, Static Site Generation, and how APIs glue the web together.",
    type: "video",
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
    type: "article",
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
    type: "article",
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
    type: "video",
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
    type: "video",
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
    type: "article",
    content: "# Truthfulness and Honesty in Media\n\nThe foundational ethical duty of all communicators is truthfulness. Media organizations, public relations practitioners, and researchers hold a social contract with their audiences.\n\n## Core Truthfulness Directives\n1. **Fact-checking and Verification**: Information must be verified with primary sources before publishing.\n2. **Contextual Completeness**: Avoid stripping quotes, statistics, or reports out of context to fit specific narratives.\n3. **Clarity**: Keep facts clearly distinguished from editorial commentaries or speculative hypotheses.",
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
    type: "video",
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
    type: "video",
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
    type: "article",
    content: "# Cultural Diversity and Respect in Global Discourse\n\nCommunicating globally requires understanding cultural nuances, respecting localized standards of privacy, and practicing active, empathetic listening.\n\n## Principles of Global Engagement\n1. **Empathetic Alignment**: Listen to comprehend, not just to draft responses.\n2. **Linguistic Precision**: Avoid idioms, technical jargons, or expressions that may alienate or lead to severe mistranslations.\n3. **Inclusivity by Default**: Ensure all representative systems, illustrations, and examples respect global demographic backgrounds.",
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
    type: "video",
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
    type: "video",
    content: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    duration: "20 mins",
    authorId: "user-1",
    authorName: "Dr. Sarah Jenkins",
    thumbnailUrl: "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=500&auto=format&fit=crop&q=60",
    createdAt: new Date().toISOString(),
    courseName: "Communication Ethics"
  }
];

const DEFAULT_COURSE_TRACKS: NonNullable<SchemaDB["courseTracks"]> = [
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

const DEFAULT_PROGRESS: SchemaDB["progress"] = [
  {
    userId: "user-2",
    lessonId: "lesson-1",
    status: "completed",
    completedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    lastAccessedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
  },
  {
    userId: "user-2",
    lessonId: "lesson-2",
    status: "started",
    lastAccessedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
  },
  {
    userId: "user-3",
    lessonId: "lesson-1",
    status: "completed",
    completedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    lastAccessedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  }
];

const DEFAULT_QUIZZES: NonNullable<SchemaDB["quizzes"]> = [
  {
    id: "quiz-comm-ethics",
    title: "Communication Ethics Benchmark Assessment",
    description: "Comprehensive evaluation testing journalistic duties, digital persuasion, source confidentiality, and AI communication ethics.",
    courseName: "Communication Ethics",
    duration: "15 mins",
    passingScore: 70,
    authorId: "user-1",
    authorName: "Dr. Sarah Jenkins",
    createdAt: new Date().toISOString(),
    questions: [
      {
        id: "comm-q1",
        question: "What is the fundamental duty of truthfulness in communication ethics?",
        options: [
          "To increase click-through rates and public engagement",
          "To respect the autonomy of the audience by providing accurate information",
          "To shield organizations and authors from legal liability",
          "To minimize social disagreements and maintain uniform opinions"
        ],
        correctIndex: 1,
        explanation: "Truthfulness respects audience autonomy so individuals can make informed judgments."
      },
      {
        id: "comm-q2",
        question: "In ethical journalism, 'source confidentiality' is mainly protected to:",
        options: [
          "Protect criminal sources from legal accountability",
          "Prevent competitive outlets from finding the same source",
          "Foster trust and encourage whistleblowers to reveal matters of public interest",
          "Keep information secret from the public forever"
        ],
        correctIndex: 2,
        explanation: "Source confidentiality protects whistleblowers and vital public-interest reporting."
      },
      {
        id: "comm-q3",
        question: "Which of the following is considered an ethical violation in digital persuasion and marketing?",
        options: [
          "Highlighting product benefits and social proof",
          "Using emotional storytelling in marketing campaigns",
          "Using deceptive 'dark patterns' to trick users into unintentional actions",
          "Offering promotional discounts and subscription programs"
        ],
        correctIndex: 2,
        explanation: "Dark patterns manipulate and exploit user cognitive biases deceptively."
      },
      {
        id: "comm-q4",
        question: "When communication is 'paternalistic', it means:",
        options: [
          "It is respectful, reciprocal, and equal",
          "It restricts a person's freedom or autonomy for their supposed own good",
          "It is designed and authorized by multiple senior editors",
          "It is strictly commercial and financial in nature"
        ],
        correctIndex: 1,
        explanation: "Paternalistic communication limits individual choice under the guise of benevolence."
      },
      {
        id: "comm-q5",
        question: "Which of the following describes 'ethical relativism' in global discourse?",
        options: [
          "The belief that universal ethical guidelines apply to everyone equally",
          "The belief that ethical standards are defined purely by one's culture and are not universal",
          "The belief that no human communication can be morally evaluated",
          "The belief that modern science alone should dictate communication rules"
        ],
        correctIndex: 1,
        explanation: "Ethical relativism posits that moral rightness depends strictly on cultural contexts."
      }
    ]
  },
  {
    id: "quiz-fullstack-web",
    title: "Fullstack Architecture & Performance Assessment",
    description: "Assessment on SPA vs SSR mechanics, reverse proxy routing, token security, and database indexing strategies.",
    courseName: "Fullstack Web Architectures & Workflows",
    duration: "15 mins",
    passingScore: 70,
    authorId: "user-1",
    authorName: "Dr. Sarah Jenkins",
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    questions: [
      {
        id: "fs-q1",
        question: "What is the main difference between Single Page Applications (SPAs) and Server-Side Rendering (SSR)?",
        options: [
          "SPAs can only run on mobile devices, while SSR runs on desktop browsers",
          "SPAs render the application entirely on the client-side browser, while SSR compiles the HTML dynamically on the server for each request",
          "SPAs do not use APIs, while SSR is entirely API-driven",
          "SSR compiles static files only at build time"
        ],
        correctIndex: 1,
        explanation: "SPAs mount on client runtime, whereas SSR delivers pre-rendered HTML per request."
      },
      {
        id: "fs-q2",
        question: "In full-stack Node.js environments, what does a reverse proxy like Nginx do?",
        options: [
          "It compiles TypeScript files on the fly",
          "It sits in front of web servers, routing external traffic to specific internal ports, handling SSL termination, and caching",
          "It acts as an in-memory SQL database",
          "It serves as the primary browser runtime"
        ],
        correctIndex: 1,
        explanation: "Reverse proxies buffer requests, terminate SSL, and route external ports securely."
      },
      {
        id: "fs-q4",
        question: "To protect secret API keys from being leaked to the public, they must:",
        options: [
          "Be prefixed with VITE_ in client applications",
          "Be kept strictly server-side, accessed via proxy server routes /api/*",
          "Be stored in client browser cookies with a short expiry",
          "Be hardcoded in production bundles"
        ],
        correctIndex: 1,
        explanation: "Server-side routes prevent client inspection of sensitive keys."
      }
    ]
  },
  {
    id: "quiz-uiux-js",
    title: "UI/UX Layouts & Event Loop Assessment",
    description: "Evaluates mastery of negative space, CSS Grid vs Flexbox, closures, and microtask queues.",
    courseName: "UI/UX Design & Advanced JS",
    duration: "12 mins",
    passingScore: 70,
    authorId: "user-1",
    authorName: "Dr. Sarah Jenkins",
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    questions: [
      {
        id: "uiux-q1",
        question: "What does the term 'negative space' refer to in interface layouts?",
        options: [
          "Area with dark-colored gradients and glowing shadows",
          "The empty space between and around elements, used to create contrast and hierarchy",
          "A broken layout that fails view-safety tests and must be fixed",
          "Low contrast areas of the viewport that are ineligible for clicks"
        ],
        correctIndex: 1,
        explanation: "Negative space structures balance and focuses ocular attention."
      },
      {
        id: "uiux-q4",
        question: "In the JavaScript Event Loop, which queue has the highest priority?",
        options: [
          "Callback queue (macrotasks like setTimeout)",
          "Microtask queue (e.g., Promise handlers and queueMicrotask)",
          "RequestAnimationFrame queue",
          "Timeout queue and DOM interval triggers"
        ],
        correctIndex: 1,
        explanation: "Microtasks are drained immediately after current synchronous execution."
      }
    ]
  }
];

const DEFAULT_QUIZ_SUBMISSIONS: NonNullable<SchemaDB["quizSubmissions"]> = [
  {
    id: "sub-101",
    userId: "user-2",
    userName: "Alex Rivera",
    userEmail: "student@apex.edu",
    quizId: "quiz-comm-ethics",
    quizTitle: "Communication Ethics Benchmark Assessment",
    courseName: "Communication Ethics",
    score: 5,
    totalQuestions: 5,
    percentage: 100,
    passingScore: 70,
    passed: true,
    timeSpent: "8 mins",
    completedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-102",
    userId: "user-3",
    userName: "Mia Thompson",
    userEmail: "student2@apex.edu",
    quizId: "quiz-comm-ethics",
    quizTitle: "Communication Ethics Benchmark Assessment",
    courseName: "Communication Ethics",
    score: 4,
    totalQuestions: 5,
    percentage: 80,
    passingScore: 70,
    passed: true,
    timeSpent: "11 mins",
    completedAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-103",
    userId: "user-2",
    userName: "Alex Rivera",
    userEmail: "student@apex.edu",
    quizId: "quiz-fullstack-web",
    quizTitle: "Fullstack Architecture & Performance Assessment",
    courseName: "Fullstack Web Architectures & Workflows",
    score: 3,
    totalQuestions: 3,
    percentage: 100,
    passingScore: 70,
    passed: true,
    timeSpent: "14 mins",
    completedAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-104",
    userId: "user-4-demo",
    userName: "Jordan Hayes",
    userEmail: "jordan.hayes@apex.edu",
    quizId: "quiz-comm-ethics",
    quizTitle: "Communication Ethics Benchmark Assessment",
    courseName: "Communication Ethics",
    score: 3,
    totalQuestions: 5,
    percentage: 60,
    passingScore: 70,
    passed: false,
    timeSpent: "9 mins",
    completedAt: new Date(Date.now() - 28 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-105",
    userId: "user-5-demo",
    userName: "Taylor Brooks",
    userEmail: "taylor.b@apex.edu",
    quizId: "quiz-fullstack-web",
    quizTitle: "Fullstack Architecture & Performance Assessment",
    courseName: "Fullstack Web Architectures & Workflows",
    score: 2,
    totalQuestions: 3,
    percentage: 67,
    passingScore: 70,
    passed: false,
    timeSpent: "13 mins",
    completedAt: new Date(Date.now() - 32 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-106",
    userId: "user-3",
    userName: "Mia Thompson",
    userEmail: "student2@apex.edu",
    quizId: "quiz-uiux-js",
    quizTitle: "UI/UX Layouts & Event Loop Assessment",
    courseName: "UI/UX Design & Advanced JS",
    score: 2,
    totalQuestions: 2,
    percentage: 100,
    passingScore: 70,
    passed: true,
    timeSpent: "6 mins",
    completedAt: new Date(Date.now() - 38 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-107",
    userId: "user-6-demo",
    userName: "Elena Rostova",
    userEmail: "elena.r@apex.edu",
    quizId: "quiz-comm-ethics",
    quizTitle: "Communication Ethics Benchmark Assessment",
    courseName: "Communication Ethics",
    score: 5,
    totalQuestions: 5,
    percentage: 100,
    passingScore: 70,
    passed: true,
    timeSpent: "10 mins",
    completedAt: new Date(Date.now() - 44 * 3600 * 1000).toISOString()
  },
  {
    id: "sub-108",
    userId: "user-7-demo",
    userName: "Marcus Vance",
    userEmail: "marcus.v@apex.edu",
    quizId: "quiz-uiux-js",
    quizTitle: "UI/UX Layouts & Event Loop Assessment",
    courseName: "UI/UX Design & Advanced JS",
    score: 1,
    totalQuestions: 2,
    percentage: 50,
    passingScore: 70,
    passed: false,
    timeSpent: "8 mins",
    completedAt: new Date(Date.now() - 52 * 3600 * 1000).toISOString()
  }
];

// Helper to Load & Save Local DB
function getDB(): SchemaDB {
  if (!fs.existsSync(DB_PATH)) {
    const initialDB: SchemaDB = {
      users: DEFAULT_USERS,
      courseTracks: DEFAULT_COURSE_TRACKS,
      quizzes: DEFAULT_QUIZZES,
      lessons: DEFAULT_LESSONS,
      progress: DEFAULT_PROGRESS,
      quizSubmissions: DEFAULT_QUIZ_SUBMISSIONS
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialDB, null, 2), "utf8");
    return initialDB;
  }
  try {
    const data = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(data);
    let modified = false;
    if (!parsed.courseTracks || !Array.isArray(parsed.courseTracks)) {
      parsed.courseTracks = DEFAULT_COURSE_TRACKS;
      modified = true;
    }
    if (!parsed.quizzes || !Array.isArray(parsed.quizzes) || parsed.quizzes.length === 0) {
      parsed.quizzes = DEFAULT_QUIZZES;
      modified = true;
    }
    if (!parsed.quizSubmissions || !Array.isArray(parsed.quizSubmissions) || parsed.quizSubmissions.length === 0) {
      parsed.quizSubmissions = DEFAULT_QUIZ_SUBMISSIONS;
      modified = true;
    }
    if (modified) {
      saveDB(parsed);
    }
    return parsed;
  } catch (err) {
    console.error("Error reading database file, using fallback initial data.", err);
    return {
      users: DEFAULT_USERS,
      courseTracks: DEFAULT_COURSE_TRACKS,
      quizzes: DEFAULT_QUIZZES,
      lessons: DEFAULT_LESSONS,
      progress: DEFAULT_PROGRESS,
      quizSubmissions: DEFAULT_QUIZ_SUBMISSIONS
    };
  }
}

function saveDB(db: SchemaDB) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing database file.", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logger middleware
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Connect to MongoDB if MONGODB_URI is available
  await connectDB();

  // JWT Authenticator Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Access token is missing" });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.status(403).json({ error: "Token is invalid or expired" });
      }
      req.user = user;
      next();
    });
  };

  // Instructor Guard Middleware
  const requireInstructor = (req: any, res: any, next: any) => {
    if (!req.user || req.user.role !== "instructor") {
      return res.status(403).json({ error: "Access denied. Instructor role is required." });
    }
    next();
  };

  // API Route: Login
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    try {
      let user: any = null;

      if (isMongoActive()) {
        user = await User.findOne({ email: email.toLowerCase() });
      } else {
        const db = getDB();
        user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      }

      if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name, role: user.role },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Database authentication failure" });
    }
  });

  // API Route: Create User (Instructor Only)
  app.post("/api/auth/create-user", authenticateToken, requireInstructor, async (req, res) => {
    const { email, password, name, role } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: "All fields (email, password, name, role) are required" });
    }

    if (role !== "instructor" && role !== "student") {
      return res.status(400).json({ error: "Role must be 'instructor' or 'student'" });
    }

    try {
      let userExists = false;

      if (isMongoActive()) {
        userExists = !!(await User.findOne({ email: email.toLowerCase() }));
      } else {
        const db = getDB();
        userExists = db.users.some((u) => u.email.toLowerCase() === email.toLowerCase());
      }

      if (userExists) {
        return res.status(400).json({ error: "User with this email already exists" });
      }

      const newUser = {
        id: `user-${Date.now()}`,
        email: email.toLowerCase(),
        passwordHash: bcrypt.hashSync(password, 10),
        name,
        role,
        createdAt: new Date().toISOString()
      };

      if (isMongoActive()) {
        await User.create(newUser);
      } else {
        const db = getDB();
        db.users.push(newUser);
        saveDB(db);
      }

      res.status(201).json({
        message: "User created successfully",
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
          createdAt: newUser.createdAt
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "User creation failed" });
    }
  });

  // API Route: Bulk Upload Users from Excel (Instructor Only)
  app.post("/api/instructor/users/bulk-upload", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { users } = req.body;

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: "A non-empty list of user rows is required for bulk upload." });
    }

    if (users.length > 500) {
      return res.status(400).json({ error: "Batch size limit exceeded (maximum 500 users per upload)." });
    }

    const createdUsers: any[] = [];
    const errors: { row: number; email?: string; name?: string; error: string }[] = [];
    const existingEmailSet = new Set<string>();

    try {
      // Gather current existing emails in system
      if (isMongoActive()) {
        const allUsers = await User.find({}, "email");
        allUsers.forEach((u) => {
          if (u.email) existingEmailSet.add(u.email.toLowerCase());
        });
      } else {
        const db = getDB();
        db.users.forEach((u) => {
          if (u.email) existingEmailSet.add(u.email.toLowerCase());
        });
      }

      const usersToInsert: any[] = [];
      const batchEmailTracker = new Set<string>();

      for (let i = 0; i < users.length; i++) {
        const raw = users[i];
        const rowNum = i + 1;

        // Support both "Full Name" / "name" and "Email Address" / "email" headers
        const name = (raw.name || raw.fullName || raw["Full Name"] || "").toString().trim();
        const email = (raw.email || raw.emailAddress || raw["Email Address"] || "").toString().trim().toLowerCase();
        let role = (raw.role || raw.accountRole || raw["Account Role"] || "student").toString().trim().toLowerCase();
        const password = (raw.password || raw.securePassword || raw["Secure Password"] || "").toString().trim();

        if (!name) {
          errors.push({ row: rowNum, error: "Missing or empty Full Name" });
          continue;
        }

        // Email basic validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
          errors.push({ row: rowNum, name, email, error: `Invalid email address format: "${email || 'empty'}"` });
          continue;
        }

        // Role normalization
        if (role.includes("instruct") || role === "admin" || role === "teacher") {
          role = "instructor";
        } else {
          role = "student";
        }

        if (!password) {
          errors.push({ row: rowNum, name, email, error: "Missing Secure Password" });
          continue;
        }

        if (password.length < 4) {
          errors.push({ row: rowNum, name, email, error: "Password must be at least 4 characters long" });
          continue;
        }

        // Duplicate check in database
        if (existingEmailSet.has(email)) {
          errors.push({ row: rowNum, name, email, error: `Email "${email}" is already registered in the system` });
          continue;
        }

        // Duplicate check in current upload batch
        if (batchEmailTracker.has(email)) {
          errors.push({ row: rowNum, name, email, error: `Duplicate email "${email}" found within this spreadsheet` });
          continue;
        }

        batchEmailTracker.add(email);
        existingEmailSet.add(email);

        const newUserDoc = {
          id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          email,
          passwordHash: bcrypt.hashSync(password, 10),
          name,
          role,
          createdAt: new Date().toISOString()
        };

        usersToInsert.push(newUserDoc);
      }

      // Perform insertion
      if (usersToInsert.length > 0) {
        if (isMongoActive()) {
          await User.insertMany(usersToInsert);
        } else {
          const db = getDB();
          if (!db.users) db.users = [];
          db.users.push(...usersToInsert);
          saveDB(db);
        }

        usersToInsert.forEach((u) => {
          createdUsers.push({
            id: u.id,
            email: u.email,
            name: u.name,
            role: u.role,
            createdAt: u.createdAt
          });
        });
      }

      return res.status(200).json({
        message: `Successfully uploaded ${createdUsers.length} user account(s).${errors.length > 0 ? ` ${errors.length} row(s) had errors and were skipped.` : ''}`,
        createdCount: createdUsers.length,
        failedCount: errors.length,
        totalProcessed: users.length,
        createdUsers,
        errors
      });
    } catch (err: any) {
      console.error("Bulk upload users error:", err);
      res.status(500).json({ error: err.message || "Bulk user upload failed." });
    }
  });

  // API Route: Update Profile
  app.post("/api/auth/update-profile", authenticateToken, async (req: any, res: any) => {
    const { name, email, role } = req.body;
    const userId = req.user.id;

    if (!name || !email) {
      return res.status(400).json({ error: "Name and email are required" });
    }

    try {
      let existingUser: any = null;
      let emailTaken = false;

      if (isMongoActive()) {
        existingUser = await User.findOne({ id: userId });
        emailTaken = !!(await User.findOne({ id: { $ne: userId }, email: email.toLowerCase() }));
      } else {
        const db = getDB();
        existingUser = db.users.find((u) => u.id === userId);
        emailTaken = db.users.some(
          (u) => u.id !== userId && u.email.toLowerCase() === email.toLowerCase()
        );
      }

      if (!existingUser) {
        return res.status(404).json({ error: "User not found" });
      }

      if (emailTaken) {
        return res.status(400).json({ error: "Email destination is already registered to another account" });
      }

      // Determine if role update is requested and allowed
      let finalRole = existingUser.role;
      if (role && role !== existingUser.role) {
        // Only instructors can adjust role privileges
        if (req.user.role === "instructor") {
          if (role === "student" || role === "instructor") {
            finalRole = role;
          } else {
            return res.status(400).json({ error: "Invalid role value" });
          }
        } else {
          return res.status(403).json({ error: "Access denied. Only instructors can adjust role privileges." });
        }
      }

      const updatedUser = {
        id: existingUser.id,
        email: email.toLowerCase(),
        name,
        role: finalRole,
        createdAt: existingUser.createdAt
      };

      if (isMongoActive()) {
        await User.updateOne(
          { id: userId },
          { $set: { name, email: email.toLowerCase(), role: finalRole } }
        );
      } else {
        const db = getDB();
        const userIndex = db.users.findIndex((u) => u.id === userId);
        db.users[userIndex] = {
          ...existingUser,
          name,
          email: email.toLowerCase(),
          role: finalRole
        };
        saveDB(db);
      }

      // Re-sign token with updated claims
      const newToken = jwt.sign(
        { id: updatedUser.id, email: updatedUser.email, name: updatedUser.name, role: updatedUser.role },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.json({
        message: "Profile updated successfully",
        token: newToken,
        user: updatedUser
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Profile update failed" });
    }
  });

  // API Route: Get All Course Tracks
  app.get("/api/course-tracks", authenticateToken, async (req, res) => {
    try {
      let tracks: any[] = [];

      if (isMongoActive()) {
        tracks = await CourseTrack.find().sort({ createdAt: 1 });
      } else {
        const db = getDB();
        tracks = db.courseTracks || DEFAULT_COURSE_TRACKS;
      }

      // Also ensure standard default course tracks exist if empty
      if (!tracks || tracks.length === 0) {
        tracks = DEFAULT_COURSE_TRACKS;
      }

      res.json(tracks);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve course tracks" });
    }
  });

  // API Route: Create Course Track (Instructor Only)
  app.post("/api/course-tracks", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Course Track Name is required" });
    }

    if (!description || typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "Short Description is required" });
    }

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();

    try {
      if (isMongoActive()) {
        const existing = await CourseTrack.findOne({ 
          name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, "i") } 
        });

        if (existing) {
          return res.status(409).json({ error: `A Course Track named "${trimmedName}" already exists.` });
        }

        const newTrack = await CourseTrack.create({
          id: `track-${Date.now()}`,
          name: trimmedName,
          description: trimmedDesc,
          createdAt: new Date().toISOString(),
          authorId: req.user.id,
          authorName: req.user.name
        });

        return res.status(201).json(newTrack);
      } else {
        const db = getDB();
        if (!db.courseTracks) {
          db.courseTracks = [...DEFAULT_COURSE_TRACKS];
        }

        const existing = db.courseTracks.find(
          (t) => t.name.toLowerCase() === trimmedName.toLowerCase()
        );

        if (existing) {
          return res.status(409).json({ error: `A Course Track named "${trimmedName}" already exists.` });
        }

        const newTrack = {
          id: `track-${Date.now()}`,
          name: trimmedName,
          description: trimmedDesc,
          createdAt: new Date().toISOString(),
          authorId: req.user.id,
          authorName: req.user.name
        };

        db.courseTracks.push(newTrack);
        saveDB(db);

        return res.status(201).json(newTrack);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to create course track" });
    }
  });

  // API Route: Update Course Track (Instructor Only)
  app.put("/api/course-tracks/:id", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Course Track Name is required" });
    }

    if (!description || typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "Short Description is required" });
    }

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();

    try {
      if (isMongoActive()) {
        const existingTrack = await CourseTrack.findOne({ id });
        if (!existingTrack) {
          return res.status(404).json({ error: "Course Track not found" });
        }

        // Check if name is taken by another track
        const duplicate = await CourseTrack.findOne({
          id: { $ne: id },
          name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, "i") }
        });
        if (duplicate) {
          return res.status(409).json({ error: `A Course Track named "${trimmedName}" already exists.` });
        }

        const oldName = existingTrack.name;
        existingTrack.name = trimmedName;
        existingTrack.description = trimmedDesc;
        await existingTrack.save();

        // If name changed, synchronize existing lessons and quizzes categorized under oldName
        if (oldName !== trimmedName) {
          await Lesson.updateMany({ courseName: oldName }, { courseName: trimmedName });
          await Quiz.updateMany({ courseName: oldName }, { courseName: trimmedName });
        }

        return res.json(existingTrack);
      } else {
        const db = getDB();
        if (!db.courseTracks) {
          db.courseTracks = [...DEFAULT_COURSE_TRACKS];
        }

        const trackIdx = db.courseTracks.findIndex((t) => t.id === id);
        if (trackIdx === -1) {
          return res.status(404).json({ error: "Course Track not found" });
        }

        const duplicate = db.courseTracks.find(
          (t) => t.id !== id && t.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (duplicate) {
          return res.status(409).json({ error: `A Course Track named "${trimmedName}" already exists.` });
        }

        const oldName = db.courseTracks[trackIdx].name;
        db.courseTracks[trackIdx].name = trimmedName;
        db.courseTracks[trackIdx].description = trimmedDesc;

        // Synchronize local lessons and quizzes if name changed
        if (oldName !== trimmedName) {
          db.lessons.forEach((l) => {
            if (l.courseName === oldName) {
              l.courseName = trimmedName;
            }
          });
          if (db.quizzes) {
            db.quizzes.forEach((q) => {
              if (q.courseName === oldName) {
                q.courseName = trimmedName;
              }
            });
          }
        }

        saveDB(db);
        return res.json(db.courseTracks[trackIdx]);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to update course track" });
    }
  });

  // API Route: Delete Course Track (Instructor Only)
  app.delete("/api/course-tracks/:id", authenticateToken, requireInstructor, async (req, res) => {
    const { id } = req.params;

    try {
      if (isMongoActive()) {
        const result = await CourseTrack.deleteOne({ id });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Course Track not found" });
        }
      } else {
        const db = getDB();
        if (!db.courseTracks) {
          db.courseTracks = [...DEFAULT_COURSE_TRACKS];
        }
        const trackIdx = db.courseTracks.findIndex((t) => t.id === id);
        if (trackIdx === -1) {
          return res.status(404).json({ error: "Course Track not found" });
        }
        db.courseTracks.splice(trackIdx, 1);
        saveDB(db);
      }

      res.json({ message: "Course Track deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Course Track deletion failed" });
    }
  });

  // API Route: Get Lessons
  app.get("/api/lessons", authenticateToken, async (req, res) => {
    const query = req.query.q ? String(req.query.q).toLowerCase() : "";
    const type = req.query.type ? String(req.query.type) : "";

    try {
      let filteredLessons: any[] = [];

      if (isMongoActive()) {
        const dbFilter: any = {};
        if (query) {
          dbFilter.$or = [
            { title: { $regex: query, $options: "i" } },
            { description: { $regex: query, $options: "i" } },
            { authorName: { $regex: query, $options: "i" } }
          ];
        }
        if (type && (type === "video" || type === "article")) {
          dbFilter.type = type;
        }
        filteredLessons = await Lesson.find(dbFilter).sort({ createdAt: -1 });
      } else {
        const db = getDB();
        filteredLessons = db.lessons;

        if (query) {
          filteredLessons = filteredLessons.filter(
            (l) =>
              l.title.toLowerCase().includes(query) ||
              l.description.toLowerCase().includes(query) ||
              l.authorName.toLowerCase().includes(query)
          );
        }

        if (type && (type === "video" || type === "article")) {
          filteredLessons = filteredLessons.filter((l) => l.type === type);
        }

        // Sort newest first
        filteredLessons = [...filteredLessons].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }

      res.json(filteredLessons);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve lessons" });
    }
  });

  // API Route: Create/Upload Lesson (Instructor Only)
  app.post("/api/lessons", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { title, description, type, content, duration, thumbnailUrl, courseName } = req.body;

    if (!title || !description || !type || !content || !duration) {
      return res.status(400).json({ error: "Missing required fields for lesson upload" });
    }

    if (type !== "video" && type !== "article") {
      return res.status(400).json({ error: "Type must be either 'video' or 'article'" });
    }

    try {
      const newLesson = {
        id: `lesson-${Date.now()}`,
        title,
        description,
        type,
        content,
        duration,
        authorId: req.user.id,
        authorName: req.user.name,
        thumbnailUrl: thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60",
        createdAt: new Date().toISOString(),
        courseName: courseName || "General Studies"
      };

      if (isMongoActive()) {
        await Lesson.create(newLesson);
      } else {
        const db = getDB();
        db.lessons.push(newLesson);
        saveDB(db);
      }

      res.status(201).json(newLesson);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lesson creation failed" });
    }
  });

  // API Route: Update Lesson (Instructor Only)
  app.put("/api/lessons/:id", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { id } = req.params;
    const { title, description, type, content, duration, thumbnailUrl, courseName } = req.body;

    if (!title || !description || !type || !content || !duration) {
      return res.status(400).json({ error: "Missing required fields for lesson update" });
    }

    if (type !== "video" && type !== "article") {
      return res.status(400).json({ error: "Type must be either 'video' or 'article'" });
    }

    try {
      if (isMongoActive()) {
        const lesson = await Lesson.findOne({ id });
        if (!lesson) {
          return res.status(404).json({ error: "Lesson not found" });
        }

        lesson.title = title.trim();
        lesson.description = description.trim();
        lesson.type = type;
        lesson.content = content.trim();
        lesson.duration = duration;
        if (thumbnailUrl !== undefined) lesson.thumbnailUrl = thumbnailUrl;
        if (courseName) lesson.courseName = courseName.trim();

        await lesson.save();
        return res.json(lesson);
      } else {
        const db = getDB();
        const lessonIdx = db.lessons.findIndex((l) => l.id === id);

        if (lessonIdx === -1) {
          return res.status(404).json({ error: "Lesson not found" });
        }

        db.lessons[lessonIdx] = {
          ...db.lessons[lessonIdx],
          title: title.trim(),
          description: description.trim(),
          type,
          content: content.trim(),
          duration,
          thumbnailUrl: thumbnailUrl !== undefined ? thumbnailUrl : db.lessons[lessonIdx].thumbnailUrl,
          courseName: courseName ? courseName.trim() : (db.lessons[lessonIdx].courseName || "General Studies")
        };

        saveDB(db);
        return res.json(db.lessons[lessonIdx]);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lesson update failed" });
    }
  });

  // API Route: Delete Lesson (Instructor Only)
  app.delete("/api/lessons/:id", authenticateToken, requireInstructor, async (req, res) => {
    const { id } = req.params;

    try {
      if (isMongoActive()) {
        const result = await Lesson.deleteOne({ id });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Lesson not found" });
        }
        await Progress.deleteMany({ lessonId: id });
      } else {
        const db = getDB();
        const lessonIdx = db.lessons.findIndex((l) => l.id === id);

        if (lessonIdx === -1) {
          return res.status(404).json({ error: "Lesson not found" });
        }

        db.lessons.splice(lessonIdx, 1);
        db.progress = db.progress.filter((p) => p.lessonId !== id);
        saveDB(db);
      }

      res.json({ message: "Lesson deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lesson deletion failed" });
    }
  });

  // API Route: Get Quizzes
  app.get("/api/quizzes", authenticateToken, async (req, res) => {
    const courseName = req.query.courseName ? String(req.query.courseName).trim() : "";

    try {
      let quizzes: any[] = [];

      if (isMongoActive()) {
        const query: any = {};
        if (courseName) {
          query.courseName = { $regex: new RegExp(`^${courseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, "i") };
        }
        quizzes = await Quiz.find(query).sort({ createdAt: 1 });

        // If no quizzes in Mongo yet, seed DEFAULT_QUIZZES
        if (quizzes.length === 0 && !courseName) {
          await Quiz.insertMany(DEFAULT_QUIZZES);
          quizzes = await Quiz.find().sort({ createdAt: 1 });
        }
      } else {
        const db = getDB();
        if (!db.quizzes || db.quizzes.length === 0) {
          db.quizzes = [...DEFAULT_QUIZZES];
          saveDB(db);
        }
        quizzes = db.quizzes;

        if (courseName) {
          quizzes = quizzes.filter(
            (q) => q.courseName.toLowerCase() === courseName.toLowerCase()
          );
        }
      }

      res.json(quizzes);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve quizzes" });
    }
  });

  // API Route: Get Single Quiz
  app.get("/api/quizzes/:id", authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
      let quiz: any = null;

      if (isMongoActive()) {
        quiz = await Quiz.findOne({ id });
      } else {
        const db = getDB();
        quiz = (db.quizzes || DEFAULT_QUIZZES).find((q) => q.id === id);
      }

      if (!quiz) {
        return res.status(404).json({ error: "Quiz not found" });
      }

      res.json(quiz);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve quiz" });
    }
  });

  // API Route: Create Quiz (Instructor Only)
  app.post("/api/quizzes", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { title, description, courseName, duration, passingScore, questions } = req.body;

    if (!title || !description || !courseName) {
      return res.status(400).json({ error: "Title, description, and course track are required for quiz creation" });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "At least one question is required for the quiz" });
    }

    // Validate each question structure
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question || !Array.isArray(q.options) || q.options.length < 2) {
        return res.status(400).json({ error: `Question #${i + 1} must have valid question text and at least 2 options` });
      }
      if (typeof q.correctIndex !== "number" || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        return res.status(400).json({ error: `Question #${i + 1} must have a valid correct answer index` });
      }
    }

    try {
      const newQuiz = {
        id: `quiz-${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        courseName: courseName.trim(),
        duration: duration || "15 mins",
        passingScore: typeof passingScore === "number" ? passingScore : 70,
        questions: questions.map((q, idx) => ({
          id: q.id || `q-${Date.now()}-${idx + 1}`,
          question: q.question.trim(),
          options: q.options.map((opt: string) => String(opt).trim()),
          correctIndex: Number(q.correctIndex),
          explanation: q.explanation ? String(q.explanation).trim() : ""
        })),
        authorId: req.user.id,
        authorName: req.user.name,
        createdAt: new Date().toISOString()
      };

      if (isMongoActive()) {
        await Quiz.create(newQuiz);
      } else {
        const db = getDB();
        if (!db.quizzes) {
          db.quizzes = [...DEFAULT_QUIZZES];
        }
        db.quizzes.push(newQuiz);
        saveDB(db);
      }

      res.status(201).json(newQuiz);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Quiz creation failed" });
    }
  });

  // API Route: Update Quiz (Instructor Only)
  app.put("/api/quizzes/:id", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const { id } = req.params;
    const { title, description, courseName, duration, passingScore, questions } = req.body;

    if (!title || !description || !courseName) {
      return res.status(400).json({ error: "Title, description, and course track are required for quiz update" });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "At least one question is required for the quiz" });
    }

    // Validate each question structure
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question || !Array.isArray(q.options) || q.options.length < 2) {
        return res.status(400).json({ error: `Question #${i + 1} must have valid question text and at least 2 options` });
      }
      if (typeof q.correctIndex !== "number" || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        return res.status(400).json({ error: `Question #${i + 1} must have a valid correct answer index` });
      }
    }

    const formattedQuestions = questions.map((q, idx) => ({
      id: q.id || `q-${Date.now()}-${idx + 1}`,
      question: q.question.trim(),
      options: q.options.map((opt: string) => String(opt).trim()),
      correctIndex: Number(q.correctIndex),
      explanation: q.explanation ? String(q.explanation).trim() : ""
    }));

    try {
      if (isMongoActive()) {
        const quiz = await Quiz.findOne({ id });
        if (!quiz) {
          return res.status(404).json({ error: "Quiz not found" });
        }

        quiz.title = title.trim();
        quiz.description = description.trim();
        quiz.courseName = courseName.trim();
        if (duration) quiz.duration = duration;
        if (passingScore !== undefined) quiz.passingScore = Number(passingScore);
        quiz.questions = formattedQuestions as any;

        await quiz.save();
        return res.json(quiz);
      } else {
        const db = getDB();
        if (!db.quizzes) {
          db.quizzes = [...DEFAULT_QUIZZES];
        }
        const quizIdx = db.quizzes.findIndex((q) => q.id === id);

        if (quizIdx === -1) {
          return res.status(404).json({ error: "Quiz not found" });
        }

        db.quizzes[quizIdx] = {
          ...db.quizzes[quizIdx],
          title: title.trim(),
          description: description.trim(),
          courseName: courseName.trim(),
          duration: duration || db.quizzes[quizIdx].duration || "15 mins",
          passingScore: passingScore !== undefined ? Number(passingScore) : (db.quizzes[quizIdx].passingScore || 70),
          questions: formattedQuestions
        };

        saveDB(db);
        return res.json(db.quizzes[quizIdx]);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Quiz update failed" });
    }
  });

  // API Route: Delete Quiz (Instructor Only)
  app.delete("/api/quizzes/:id", authenticateToken, requireInstructor, async (req, res) => {
    const { id } = req.params;

    try {
      if (isMongoActive()) {
        const result = await Quiz.deleteOne({ id });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Quiz not found" });
        }
      } else {
        const db = getDB();
        if (!db.quizzes) {
          db.quizzes = [...DEFAULT_QUIZZES];
        }
        const quizIdx = db.quizzes.findIndex((q) => q.id === id);

        if (quizIdx === -1) {
          return res.status(404).json({ error: "Quiz not found" });
        }

        db.quizzes.splice(quizIdx, 1);
        saveDB(db);
      }

      res.json({ message: "Quiz deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Quiz deletion failed" });
    }
  });

  // API Route: Submit Quiz Attempt (Record Test Taker Result)
  app.post("/api/quizzes/submit", authenticateToken, async (req: any, res: any) => {
    const { quizId, quizTitle, courseName, score, totalQuestions, passingScore, timeSpent, answers } = req.body;

    if (score === undefined || totalQuestions === undefined || (!quizId && !courseName)) {
      return res.status(400).json({ error: "Missing required parameters for quiz submission." });
    }

    const calculatedPercentage = totalQuestions > 0 ? Math.round((Number(score) / Number(totalQuestions)) * 100) : 0;
    const threshold = passingScore !== undefined ? Number(passingScore) : 70;
    const passed = calculatedPercentage >= threshold;
    const now = new Date().toISOString();

    const submissionData = {
      id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: req.user.id,
      userName: req.user.name || "Student",
      userEmail: req.user.email || "student@apex.edu",
      quizId: quizId || `quiz-${Date.now()}`,
      quizTitle: quizTitle || (courseName ? `${courseName} Assessment` : "Curriculum Assessment"),
      courseName: courseName || "General Studies",
      score: Number(score),
      totalQuestions: Number(totalQuestions),
      percentage: calculatedPercentage,
      passingScore: threshold,
      passed,
      timeSpent: timeSpent || "10 mins",
      answers: answers || {},
      completedAt: now
    };

    try {
      if (isMongoActive()) {
        const saved = await QuizSubmission.create(submissionData);
        return res.status(201).json(saved);
      } else {
        const db = getDB();
        if (!db.quizSubmissions) {
          db.quizSubmissions = [...DEFAULT_QUIZ_SUBMISSIONS];
        }
        db.quizSubmissions.unshift(submissionData);
        saveDB(db);
        return res.status(201).json(submissionData);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to save quiz submission." });
    }
  });

  // API Route: Get Test Takers Reports (Instructor Only)
  app.get("/api/reports/quiz-submissions", authenticateToken, requireInstructor, async (req: any, res: any) => {
    const courseNameFilter = req.query.courseName ? String(req.query.courseName).trim() : "";
    const quizIdFilter = req.query.quizId ? String(req.query.quizId).trim() : "";
    const statusFilter = req.query.status ? String(req.query.status).trim() : ""; // 'all' | 'passed' | 'failed'
    const searchQuery = req.query.q ? String(req.query.q).toLowerCase().trim() : "";

    try {
      let submissions: any[] = [];

      if (isMongoActive()) {
        const mongoFilter: any = {};
        if (courseNameFilter) {
          mongoFilter.courseName = { $regex: new RegExp(`^${courseNameFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, "i") };
        }
        if (quizIdFilter) {
          mongoFilter.quizId = quizIdFilter;
        }
        if (statusFilter === "passed") {
          mongoFilter.passed = true;
        } else if (statusFilter === "failed") {
          mongoFilter.passed = false;
        }
        if (searchQuery) {
          mongoFilter.$or = [
            { userName: { $regex: searchQuery, $options: "i" } },
            { userEmail: { $regex: searchQuery, $options: "i" } },
            { quizTitle: { $regex: searchQuery, $options: "i" } },
            { courseName: { $regex: searchQuery, $options: "i" } }
          ];
        }

        submissions = await QuizSubmission.find(mongoFilter).sort({ completedAt: -1 });

        // If no submissions exist yet in Mongo, insert defaults
        if (submissions.length === 0 && !courseNameFilter && !quizIdFilter && !statusFilter && !searchQuery) {
          await QuizSubmission.insertMany(DEFAULT_QUIZ_SUBMISSIONS);
          submissions = await QuizSubmission.find().sort({ completedAt: -1 });
        }
      } else {
        const db = getDB();
        if (!db.quizSubmissions || db.quizSubmissions.length === 0) {
          db.quizSubmissions = [...DEFAULT_QUIZ_SUBMISSIONS];
          saveDB(db);
        }
        submissions = db.quizSubmissions;

        if (courseNameFilter) {
          submissions = submissions.filter(
            (s) => s.courseName.toLowerCase() === courseNameFilter.toLowerCase()
          );
        }
        if (quizIdFilter) {
          submissions = submissions.filter((s) => s.quizId === quizIdFilter);
        }
        if (statusFilter === "passed") {
          submissions = submissions.filter((s) => s.passed === true);
        } else if (statusFilter === "failed") {
          submissions = submissions.filter((s) => s.passed === false);
        }
        if (searchQuery) {
          submissions = submissions.filter(
            (s) =>
              s.userName.toLowerCase().includes(searchQuery) ||
              s.userEmail.toLowerCase().includes(searchQuery) ||
              s.quizTitle.toLowerCase().includes(searchQuery) ||
              s.courseName.toLowerCase().includes(searchQuery)
          );
        }

        submissions = [...submissions].sort(
          (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        );
      }

      // Compute aggregate statistics for reports
      const totalSubmissions = submissions.length;
      const uniqueTestTakers = new Set(submissions.map((s) => s.userId || s.userEmail)).size;
      const passedCount = submissions.filter((s) => s.passed).length;
      const failedCount = totalSubmissions - passedCount;
      const overallPassRate = totalSubmissions > 0 ? Math.round((passedCount / totalSubmissions) * 100) : 0;
      const totalScorePercent = submissions.reduce((acc, curr) => acc + (curr.percentage || 0), 0);
      const averageScore = totalSubmissions > 0 ? Math.round(totalScorePercent / totalSubmissions) : 0;
      const highestScore = totalSubmissions > 0 ? Math.max(...submissions.map((s) => s.percentage || 0)) : 0;
      const lowestScore = totalSubmissions > 0 ? Math.min(...submissions.map((s) => s.percentage || 0)) : 0;

      res.json({
        totalSubmissions,
        uniqueTestTakers,
        passedCount,
        failedCount,
        overallPassRate,
        averageScore,
        highestScore,
        lowestScore,
        submissions
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to generate quiz reports" });
    }
  });

  // API Route: Delete Single Quiz Submission / Test Record (Instructor Only)
  app.delete("/api/reports/quiz-submissions/:id", authenticateToken, requireInstructor, async (req, res) => {
    const { id } = req.params;

    try {
      if (isMongoActive()) {
        const result = await QuizSubmission.deleteOne({ id });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Test taker record not found" });
        }
      } else {
        const db = getDB();
        if (!db.quizSubmissions) {
          db.quizSubmissions = [...DEFAULT_QUIZ_SUBMISSIONS];
        }
        const idx = db.quizSubmissions.findIndex((s) => s.id === id);
        if (idx === -1) {
          return res.status(404).json({ error: "Test taker record not found" });
        }
        db.quizSubmissions.splice(idx, 1);
        saveDB(db);
      }

      res.json({ message: "Test taker record deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to delete test taker record" });
    }
  });

  // API Route: Get Student Progress
  app.get("/api/progress", authenticateToken, async (req: any, res: any) => {
    try {
      let userProgress: any[] = [];

      if (isMongoActive()) {
        userProgress = await Progress.find({ userId: req.user.id });
      } else {
        const db = getDB();
        userProgress = db.progress.filter((p) => p.userId === req.user.id);
      }

      res.json(userProgress);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve student progress" });
    }
  });

  // API Route: Track Milestone / Update Progress (Student or anyone consuming)
  app.post("/api/progress/:lessonId", authenticateToken, async (req: any, res: any) => {
    const { lessonId } = req.params;
    const { status } = req.body; // 'started' | 'completed'

    if (status !== "started" && status !== "completed") {
      return res.status(400).json({ error: "Status must be 'started' or 'completed'" });
    }

    try {
      let lessonExists = false;
      if (isMongoActive()) {
        lessonExists = !!(await Lesson.findOne({ id: lessonId }));
      } else {
        const db = getDB();
        lessonExists = db.lessons.some((l) => l.id === lessonId);
      }

      if (!lessonExists) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      const now = new Date().toISOString();

      if (isMongoActive()) {
        const updateFields: any = { status, lastAccessedAt: now };
        if (status === "completed") {
          updateFields.completedAt = now;
        }

        const updatedProgress = await Progress.findOneAndUpdate(
          { userId: req.user.id, lessonId },
          { $set: updateFields },
          { upsert: true, new: true }
        );

        res.json({
          message: "Progress updated successfully",
          progress: updatedProgress
        });
      } else {
        const db = getDB();
        const progressIdx = db.progress.findIndex(
          (p) => p.userId === req.user.id && p.lessonId === lessonId
        );

        if (progressIdx === -1) {
          db.progress.push({
            userId: req.user.id,
            lessonId,
            status,
            completedAt: status === "completed" ? now : undefined,
            lastAccessedAt: now
          });
        } else {
          const current = db.progress[progressIdx];
          current.status = status;
          current.lastAccessedAt = now;
          if (status === "completed") {
            current.completedAt = current.completedAt || now;
          }
        }

        saveDB(db);
        res.json({
          message: "Progress updated successfully",
          progress: db.progress.find((p) => p.userId === req.user.id && p.lessonId === lessonId)
        });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Progress tracking failed" });
    }
  });

  // API Route: Send Simulated Email Notification
  app.post("/api/notifications/send-email", authenticateToken, (req: any, res: any) => {
    const { email, subject, body } = req.body;
    if (!email || !subject || !body) {
      return res.status(400).json({ error: "Missing required fields: email, subject, body are required" });
    }

    console.log(`\n==================================================`);
    console.log(`[EMAIL DISPATCH SYSTEM - SIMULATION]`);
    console.log(`TIMESTAMP: ${new Date().toISOString()}`);
    console.log(`RECIPIENT: ${email}`);
    console.log(`SUBJECT: ${subject}`);
    console.log(`BODY:\n${body}`);
    console.log(`==================================================\n`);

    res.json({
      success: true,
      message: "Notification email successfully compiled and simulated-sent.",
      recipient: email,
      subject,
      body,
      timestamp: new Date().toISOString()
    });
  });

  // API Route: Get Performance Analytics (Instructor Only)
  app.get("/api/instructor/stats", authenticateToken, requireInstructor, async (req, res) => {
    try {
      if (isMongoActive()) {
        const totalStudents = await User.countDocuments({ role: "student" });
        const totalLessons = await Lesson.countDocuments();
        const totalCompletions = await Progress.countDocuments({ status: "completed" });

        const lessonsList = await Lesson.find();
        const completionsByLesson = await Promise.all(
          lessonsList.map(async (lesson) => {
            const count = await Progress.countDocuments({ lessonId: lesson.id, status: "completed" });
            return {
              lessonId: lesson.id,
              title: lesson.title,
              completions: count
            };
          })
        );

        const students = await User.find({ role: "student" });
        const studentProgress = await Promise.all(
          students.map(async (student) => {
            const startedCount = await Progress.countDocuments({ userId: student.id, status: "started" });
            const completedCount = await Progress.countDocuments({ userId: student.id, status: "completed" });
            const completionPercentage =
              totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

            return {
              studentId: student.id,
              studentName: student.name,
              studentEmail: student.email,
              startedCount,
              completedCount,
              completionPercentage
            };
          })
        );

        res.json({
          totalStudents,
          totalLessons,
          totalCompletions,
          completionsByLesson,
          studentProgress
        });
      } else {
        const db = getDB();

        const totalStudents = db.users.filter((u) => u.role === "student").length;
        const totalLessons = db.lessons.length;
        const totalCompletions = db.progress.filter((p) => p.status === "completed").length;

        const completionsByLesson = db.lessons.map((lesson) => {
          const completions = db.progress.filter(
            (p) => p.lessonId === lesson.id && p.status === "completed"
          ).length;
          return {
            lessonId: lesson.id,
            title: lesson.title,
            completions
          };
        });

        const studentUsers = db.users.filter((u) => u.role === "student");
        const studentProgress = studentUsers.map((student) => {
          const studentLogs = db.progress.filter((p) => p.userId === student.id);
          const startedCount = studentLogs.filter((p) => p.status === "started").length;
          const completedCount = studentLogs.filter((p) => p.status === "completed").length;
          const totalAvailable = totalLessons;

          const completionPercentage =
            totalAvailable > 0 ? Math.round((completedCount / totalAvailable) * 100) : 0;

          return {
            studentId: student.id,
            studentName: student.name,
            studentEmail: student.email,
            startedCount,
            completedCount,
            completionPercentage
          };
        });

        res.json({
          totalStudents,
          totalLessons,
          totalCompletions,
          completionsByLesson,
          studentProgress
        });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to retrieve instructor analytics" });
    }
  });

  // Vite development integrations and static distribution routing
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`E-Learning full-stack service launched at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server bootstrap failure:", err);
});
