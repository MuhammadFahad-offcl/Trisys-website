/**
 * Mock data of the /learn concept: tools, roles, metrics and saved work.
 * Nothing here comes from a real school. The document templates live in ./documents, which
 * only the views that show a document load.
 */
export const productName = "Trisys Learn";

export const categories = ["Planning", "Teaching", "Assessment", "Communication", "Data"] as const;
export type Category = (typeof categories)[number];

export type ToolId =
  | "chat"
  | "homework"
  | "content"
  | "slides"
  | "analytics"
  | "quiz"
  | "lesson"
  | "newsletter"
  | "feedback"
  | "attendance";

export interface Tool {
  id: ToolId;
  name: string;
  description: string;
  category: Category;
  /** What the tool makes. Also the library filter. */
  output: string;
  /** Prompts to start from. The first one is also what the mock microphone "hears". */
  prompts: readonly [string, ...string[]];
  /** Words that make the chat pick this tool. */
  keywords: RegExp;
}

export const tools: readonly Tool[] = [
  {
    id: "chat",
    name: "Chat AI",
    description: "Ask, plan or think out loud",
    category: "Teaching",
    output: "Note",
    prompts: ["How do I start a class discussion on fairness?"],
    keywords: /$^/,
  },
  {
    id: "homework",
    name: "Homework Help",
    description: "Guided steps, not just answers",
    category: "Teaching",
    output: "Study guide",
    prompts: [
      "Explain solving equations with x on both sides",
      "Help me understand photosynthesis",
      "Explain how to find the area of a circle",
    ],
    keywords: /homework|explain|understand|study|revise|solve/i,
  },
  {
    id: "content",
    name: "Content AI",
    description: "Worksheets and reading passages",
    category: "Planning",
    output: "Worksheet",
    prompts: [
      "Worksheet on the water cycle for Grade 5",
      "Reading passage about coral reefs for Grade 6",
      "Practice sheet on adding fractions for Grade 4",
    ],
    keywords: /worksheet|passage|practice sheet|reading/i,
  },
  {
    id: "slides",
    name: "Presentations",
    description: "Outline to slides, with notes",
    category: "Planning",
    output: "Slide deck",
    prompts: [
      "Slides about the causes of World War I for Grade 9",
      "Presentation on plate tectonics for Grade 8",
      "Slides about healthy eating for Grade 3",
    ],
    keywords: /slide|presentation|deck/i,
  },
  {
    id: "analytics",
    name: "Analytics AI",
    description: "Ask questions of your class data",
    category: "Data",
    output: "Report",
    prompts: [
      "Report on Grade 7 science mastery this term",
      "Summary of reading progress for Grade 4",
      "Report on maths results across the school",
    ],
    keywords: /report|data|analy|mastery|results|trend|progress/i,
  },
  {
    id: "quiz",
    name: "Rubric & Quiz",
    description: "Questions, answer key and rubric",
    category: "Assessment",
    output: "Quiz",
    prompts: [
      "Quiz on photosynthesis for Grade 7",
      "Quiz about the French Revolution for Grade 10",
      "Quiz on decimals and percentages for Grade 6",
    ],
    keywords: /quiz|rubric|test|question/i,
  },
  {
    id: "lesson",
    name: "Lesson Planner",
    description: "A timed plan with checks built in",
    category: "Planning",
    output: "Lesson plan",
    prompts: [
      "Lesson plan on ecosystems for Grade 7",
      "Lesson plan about persuasive writing for Grade 8",
      "Lesson plan on telling the time for Grade 2",
    ],
    keywords: /lesson|plan|starter|activity/i,
  },
  {
    id: "newsletter",
    name: "Family Newsletter",
    description: "Clear updates families will read",
    category: "Communication",
    output: "Newsletter",
    prompts: [
      "Newsletter about the science fair",
      "Letter to families about parent evening",
      "Newsletter about our reading week",
    ],
    keywords: /newsletter|letter|famil|parent|email|announce/i,
  },
  {
    id: "feedback",
    name: "Feedback Writer",
    description: "Specific comments, in your tone",
    category: "Assessment",
    output: "Feedback",
    prompts: [
      "Feedback on a persuasive essay for Grade 8",
      "Feedback on a lab report for Grade 9",
      "Report card comment on effort in maths",
    ],
    keywords: /feedback|comment|marking|grading/i,
  },
  {
    id: "attendance",
    name: "Early Support",
    description: "Spot who needs a check-in",
    category: "Data",
    output: "Report",
    prompts: [
      "Attendance check-in list for Grade 9",
      "Who missed more than three days this month?",
      "Attendance summary for the whole school",
    ],
    keywords: /attendance|absen|missed|at.risk|check-in/i,
  },
];

export const homeToolIds: readonly ToolId[] = [
  "chat",
  "homework",
  "content",
  "slides",
  "analytics",
  "quiz",
];

export function toolById(id: ToolId): Tool {
  const tool = tools.find((entry) => entry.id === id);
  if (!tool) throw new Error(`Unknown tool: ${id}`);
  return tool;
}

/** The tool that fits a chat message, from most to least specific. */
export function toolForPrompt(prompt: string): ToolId {
  const order: readonly ToolId[] = [
    "attendance",
    "quiz",
    "newsletter",
    "feedback",
    "slides",
    "content",
    "lesson",
    "analytics",
    "homework",
  ];
  return order.find((id) => toolById(id).keywords.test(prompt)) ?? "chat";
}

export const roles = ["Teacher", "Student", "Admin"] as const;
export type Role = (typeof roles)[number];

export interface Persona {
  name: string;
  initials: string;
  detail: string;
  email: string;
  greeting: string;
  starters: readonly [string, ...string[]];
}

export const personas: Record<Role, Persona> = {
  Teacher: {
    name: "Sara Malik",
    initials: "SM",
    detail: "Science, Grades 7 and 8",
    email: "sara.malik@northfield.example",
    greeting: "Two lessons to prepare for tomorrow.",
    starters: [
      "Lesson plan on ecosystems for Grade 7",
      "Quiz on photosynthesis for Grade 7",
      "Feedback on a lab report for Grade 8",
      "Newsletter about the science fair",
    ],
  },
  Student: {
    name: "Omar Haddad",
    initials: "OH",
    detail: "Grade 8, Northfield School",
    email: "omar.haddad@northfield.example",
    greeting: "Your algebra homework is due on Thursday.",
    starters: [
      "Explain solving equations with x on both sides",
      "Quiz me on the water cycle",
      "Help me understand photosynthesis",
      "Slides about plate tectonics for Grade 8",
    ],
  },
  Admin: {
    name: "Helen Brooks",
    initials: "HB",
    detail: "Principal, Northfield School",
    email: "helen.brooks@northfield.example",
    greeting: "This week’s attendance summary is ready.",
    starters: [
      "Attendance check-in list for Grade 9",
      "Report on maths results across the school",
      "Letter to families about parent evening",
      "Summary of reading progress for Grade 4",
    ],
  },
};

export const impactMetrics = [
  { value: "80%", label: "Less admin time", detail: "Planning, marking and reports" },
  { value: "1 in 4", label: "Students recovered", detail: "After an early check-in" },
  { value: "Days → Minutes", label: "To reach an insight", detail: "From question to report" },
] as const;

export const refinements = [
  { id: "shorter", label: "Shorter" },
  { id: "simple", label: "Simplify" },
  { id: "spanish", label: "Translate" },
  { id: "levels", label: "Differentiate" },
] as const;
export type Variant = "original" | (typeof refinements)[number]["id"];

/** Everything needed to show a piece of work again: the documents are generated from it. */
export interface Draft {
  toolId: ToolId;
  prompt: string;
  variant: Variant;
}

export interface SavedItem extends Draft {
  id: string;
  savedAt: string;
  tags: readonly string[];
  /** Whose recent work it is. */
  role: Role;
}

export const savedWork: readonly SavedItem[] = [
  {
    id: "s1",
    toolId: "lesson",
    prompt: "Lesson plan on ecosystems for Grade 7",
    variant: "original",
    savedAt: "Today, 9:12",
    tags: ["Science", "Grade 7"],
    role: "Teacher",
  },
  {
    id: "s2",
    toolId: "quiz",
    prompt: "Quiz on photosynthesis for Grade 7",
    variant: "original",
    savedAt: "Yesterday, 16:40",
    tags: ["Science", "Grade 7"],
    role: "Teacher",
  },
  {
    id: "s3",
    toolId: "homework",
    prompt: "Explain solving equations with x on both sides",
    variant: "original",
    savedAt: "Yesterday, 18:05",
    tags: ["Maths", "Grade 8"],
    role: "Student",
  },
  {
    id: "s4",
    toolId: "slides",
    prompt: "Slides about plate tectonics for Grade 8",
    variant: "original",
    savedAt: "Mon, 11:20",
    tags: ["Geography", "Grade 8"],
    role: "Student",
  },
  {
    id: "s5",
    toolId: "newsletter",
    prompt: "Newsletter about the science fair",
    variant: "original",
    savedAt: "Mon, 8:30",
    tags: ["Families", "Whole school"],
    role: "Admin",
  },
  {
    id: "s6",
    toolId: "analytics",
    prompt: "Report on maths results across the school",
    variant: "original",
    savedAt: "Fri, 14:55",
    tags: ["Maths", "Whole school"],
    role: "Admin",
  },
  {
    id: "s7",
    toolId: "slides",
    prompt: "Slides about the causes of World War I for Grade 9",
    variant: "original",
    savedAt: "Thu, 10:02",
    tags: ["History", "Grade 9"],
    role: "Teacher",
  },
];

export const devices = [
  { id: "d1", name: "iPhone 15", detail: "Safari, Leeds", lastSeen: "Active now", kind: "phone" },
  {
    id: "d2",
    name: "MacBook Air",
    detail: "Chrome, Leeds",
    lastSeen: "2 hours ago",
    kind: "laptop",
  },
  {
    id: "d3",
    name: "Staff room PC",
    detail: "Edge, Leeds",
    lastSeen: "3 days ago",
    kind: "desktop",
  },
] as const;

export const compliance = [
  { name: "FERPA", detail: "Student records" },
  { name: "COPPA", detail: "Under-13 privacy" },
  { name: "SOC 2", detail: "Security controls" },
] as const;

/** Shown wherever invented figures, badges or prices appear. */
export const sampleNote =
  "Concept preview. The people, figures, badges and prices are sample content.";
