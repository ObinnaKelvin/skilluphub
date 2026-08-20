export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface Quiz {
  courseTitle: string;
  questions: QuizQuestion[];
}

export const QUIZZES: { [courseTitle: string]: QuizQuestion[] } = {
  "Communication Ethics": [
    {
      id: "comm-q1",
      question: "What is the fundamental duty of truthfulness in communication ethics?",
      options: [
        "To increase click-through rates and public engagement",
        "To respect the autonomy of the audience by providing accurate information",
        "To shield organizations and authors from legal liability",
        "To minimize social disagreements and maintain uniform opinions"
      ],
      correctIndex: 1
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
      correctIndex: 2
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
      correctIndex: 2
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
      correctIndex: 1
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
      correctIndex: 1
    },
    {
      id: "comm-q6",
      question: "What is 'plagiarism' in professional and academic communication?",
      options: [
        "Citing a source too many times in a bibliography",
        "Paraphrasing someone else's idea with appropriate credit and citation",
        "Presenting someone else's work or ideas as your own without consent or credit",
        "Creating synthetic text with an authorized AI assistant"
      ],
      correctIndex: 2
    },
    {
      id: "comm-q7",
      question: "In workplace conflicts, ethical feedback should be:",
      options: [
        "Delivered publicly to set an example for the team",
        "Highly critical of the person's character traits and personality",
        "Constructive, respectful, objective, and focused on behaviors/outcomes",
        "Delayed as long as possible to avoid temporary tension"
      ],
      correctIndex: 2
    },
    {
      id: "comm-q8",
      question: "What ethical challenge is most prominent with synthetic AI voice cloning?",
      options: [
        "Increased CPU consumption on cloud rendering servers",
        "High audio fidelity that exceeds human hearing capability",
        "Lack of consent, potential fraud, and deceptive impersonation",
        "Slightly faster audio rendering times than standard text-to-speech"
      ],
      correctIndex: 2
    },
    {
      id: "comm-q9",
      question: "A 'conflict of interest' in professional communications is best described as:",
      options: [
        "Disagreeing with a colleague during a public presentation",
        "A situation where personal or financial interests clash with professional duties",
        "Having two different assignments due on the same day",
        "Representing a competitor after a non-compete clause expires"
      ],
      correctIndex: 1
    },
    {
      id: "comm-q10",
      question: "The concept of 'informed consent' in research or reporting requires that:",
      options: [
        "Participants are paid high compensation for their time",
        "Participants fully understand the risks, benefits, and purposes before agreeing to join",
        "Investigators publish all collected data publicly without anonymity",
        "The government reviews all communication materials before release"
      ],
      correctIndex: 1
    }
  ],
  "UI/UX Design & Advanced JS": [
    {
      id: "uiux-q1",
      question: "What does the term 'negative space' refer to in interface layouts?",
      options: [
        "Area with dark-colored gradients and glowing shadows",
        "The empty space between and around elements, used to create contrast and hierarchy",
        "A broken layout that fails view-safety tests and must be fixed",
        "Low contrast areas of the viewport that are ineligible for clicks"
      ],
      correctIndex: 1
    },
    {
      id: "uiux-q2",
      question: "Which font selection is ideal for small, highly dense micro-metadata (e.g. system logs or metrics)?",
      options: [
        "Elegant display serif with fine ligatures",
        "Soft brush script with variable thickness",
        "Monospace font styled with letter spacing",
        "Highly bold sans-serif with compressed kerning"
      ],
      correctIndex: 2
    },
    {
      id: "uiux-q3",
      question: "What is the main threat of using too many layout transitions and flashing animations?",
      options: [
        "Increased package bundle size in production",
        "Reduced readability, motion sickness, and low accessibility compliance",
        "Incompatibility with newer tailwind CSS grids",
        "Higher bundle compile times in development"
      ],
      correctIndex: 1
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
      correctIndex: 1
    },
    {
      id: "uiux-q5",
      question: "How does a Closure work in JavaScript?",
      options: [
        "It terminates the execution of a function immediately",
        "It allows an inner function to retain access to variables from its outer enclosing scope even after that outer function has returned",
        "It deletes unused object references from memory to prevent memory leaks",
        "It prevents objects from being modified"
      ],
      correctIndex: 1
    },
    {
      id: "uiux-q6",
      question: "Which CSS layout method is designed specifically for two-dimensional structures (rows and columns simultaneously)?",
      options: [
        "CSS Flexbox with row wraps",
        "Floating elements aligned left or right",
        "CSS Grid configured with columns and rows",
        "Absolute positioning with computed coordinates"
      ],
      correctIndex: 2
    },
    {
      id: "uiux-q7",
      question: "What is the primary purpose of debouncing an event handler (like window resizing)?",
      options: [
        "To make the event trigger more frequently",
        "To postpone execution until a certain period of inactivity has elapsed, optimizing performance",
        "To run the event handler on a background web worker thread",
        "To catch runtime execution exceptions"
      ],
      correctIndex: 1
    },
    {
      id: "uiux-q8",
      question: "In responsive design, why is using fixed pixels for layouts discouraged?",
      options: [
        "It is not supported by Tailwind CSS",
        "It prevents elements from adjusting to fluid viewport sizes, causing horizontal scrolls on small screens",
        "It increases rendering latency in Chrome",
        "It disables browser font scaling"
      ],
      correctIndex: 1
    },
    {
      id: "uiux-q9",
      question: "What is the difference between == and === in JavaScript?",
      options: [
        "== checks for reference equality, while === checks for value equality",
        "== performs type coercion before comparing, while === checks both value and type without coercion",
        "== is faster to compile than ===",
        "== is deprecated in ES6"
      ],
      correctIndex: 1
    },
    {
      id: "uiux-q10",
      question: "What is a 'Strict Mode' benefit in modern JavaScript ('use strict')?",
      options: [
        "It automatically minifies your code",
        "It catches common coding bloopers, throwing exceptions for silent errors like assigning to undeclared variables",
        "It disables all asynchronous functions",
        "It speeds up network requests"
      ],
      correctIndex: 1
    }
  ],
  "Fullstack Web Architectures & Workflows": [
    {
      id: "fs-q1",
      question: "What is the main difference between Single Page Applications (SPAs) and Server-Side Rendering (SSR)?",
      options: [
        "SPAs can only run on mobile devices, while SSR runs on desktop browsers",
        "SPAs render the application entirely on the client-side browser, while SSR compiles the HTML dynamically on the server for each request",
        "SPAs do not use APIs, while SSR is entirely API-driven",
        "SSR compiles static files only at build time"
      ],
      correctIndex: 1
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
      correctIndex: 1
    },
    {
      id: "fs-q3",
      question: "Which HTTP status code indicates a 'Bad Gateway' error?",
      options: [
        "400 Bad Request",
        "404 Not Found",
        "502 Bad Gateway",
        "500 Internal Server Error"
      ],
      correctIndex: 2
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
      correctIndex: 1
    },
    {
      id: "fs-q5",
      question: "What is the purpose of database indexes?",
      options: [
        "To structure the UI schema",
        "To compress tabular columns",
        "To drastically speed up data retrieval queries at the cost of slight write-performance overhead",
        "To encrypt passwords securely"
      ],
      correctIndex: 2
    },
    {
      id: "fs-q6",
      question: "In a standard REST API, which HTTP method should be used to partially update an existing resource?",
      options: [
        "GET",
        "POST",
        "PATCH",
        "DELETE"
      ],
      correctIndex: 2
    },
    {
      id: "fs-q7",
      question: "What is 'CORS' (Cross-Origin Resource Sharing) in web browsers?",
      options: [
        "A protocol for compressing images on the server",
        "A security mechanism that restricts resources on a web page from being requested from another domain outside the domain from which the first resource was served",
        "A database indexing algorithm",
        "A browser cache clearing command"
      ],
      correctIndex: 1
    },
    {
      id: "fs-q8",
      question: "What is a major risk of running npm package installs without package locks (package-lock.json)?",
      options: [
        "The build process will always fail",
        "Non-deterministic dependency resolution, leading to unexpected package version upgrades that can break the build in production",
        "Higher pricing for package distribution",
        "Automatic conversion of TypeScript to CommonJS"
      ],
      correctIndex: 1
    },
    {
      id: "fs-q9",
      question: "Why should database connection strings never be committed to git repositories?",
      options: [
        "It causes git merge conflicts",
        "It leaks database credentials, allowing anyone to read, modify, or delete sensitive data",
        "It slows down git push commands",
        "It violates HTML responsive rules"
      ],
      correctIndex: 1
    },
    {
      id: "fs-q10",
      question: "In a fullstack context, what is 'Load Balancing'?",
      options: [
        "Distributing incoming network traffic across multiple backend servers to prevent overloading and ensure high availability",
        "Formatting database columns in equal size",
        "Ensuring UI elements have balanced grid spacing",
        "Evenly distributing files between public and private folders"
      ],
      correctIndex: 0
    }
  ]
};
