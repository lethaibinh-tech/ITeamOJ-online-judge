export interface Problem {
  id: string;
  title: string;
  slug: string;
  description: string;
  inputFormat?: string;
  outputFormat?: string;
  constraints?: string;
  timeLimit: number;
  memoryLimit: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  points: number;
  tags: string[];
  testCases: TestCase[];
  createdAt: any;
  authorId: string;
}

export interface TestCase {
  input: string;
  output: string;
  isSample: boolean;
}

export interface Submission {
  id: string;
  problemId: string;
  problemTitle: string;
  userId: string;
  userName: string;
  languageId: number;
  languageName: string;
  sourceCode: string;
  status: 'Pending' | 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Memory Limit Exceeded' | 'Runtime Error' | 'Compilation Error';
  time: number;
  memory: number;
  createdAt: any;
  errorMessage?: string;
}

export interface UserStats {
  userId: string;
  displayName: string;
  photoURL?: string;
  solvedCount: number;
  totalPoints: number;
  rating: number;
  solvedProblems: string[];
  organizationId?: string;
  organizationName?: string;
}

export interface Organization {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  ownerName: string;
  members: string[]; // Array of userIds
  inviteCode: string;
  createdAt: any;
  memberCount: number;
}

export interface Contest {
  id: string;
  title: string;
  description: string;
  startTime: any; // Timestamp
  endTime: any; // Timestamp
  problems: string[]; // Array of problemIds
  organizationId?: string; // If null, it's a public contest
  organizationName?: string;
  authorId: string;
  authorName: string;
  createdAt: any;
  status: 'Upcoming' | 'Ongoing' | 'Past';
}

export const RATING_TIERS = [
  { min: 0, max: 999, label: 'Newbie', color: 'text-slate-400', bg: 'bg-slate-100' },
  { min: 1000, max: 1999, label: 'Pupil', color: 'text-gray-500', bg: 'bg-gray-100' },
  { min: 2000, max: 2999, label: 'Specialist', color: 'text-emerald-600', bg: 'bg-emerald-100' },
  { min: 3000, max: 3999, label: 'Expert', color: 'text-blue-600', bg: 'bg-blue-100' },
  { min: 4000, max: 4999, label: 'Candidate Master', color: 'text-violet-600', bg: 'bg-violet-100' },
  { min: 5000, max: 5999, label: 'Master', color: 'text-orange-600', bg: 'bg-orange-100' },
  { min: 6000, max: Infinity, label: 'Grandmaster', color: 'text-rose-600', bg: 'bg-rose-100' },
];

export const getRatingTier = (rating: number) => {
  return RATING_TIERS.find(t => rating >= t.min && rating <= t.max) || RATING_TIERS[0];
};

export const LANGUAGES = [
  { id: 54, name: "C++ (GCC 9.2.0)", monaco: "cpp" },
  { id: 62, name: "Java (OpenJDK 13.0.1)", monaco: "java" },
  { id: 71, name: "Python (3.8.1)", monaco: "python" },
  { id: 63, name: "JavaScript (Node.js 12.14.0)", monaco: "javascript" },
  { id: 50, name: "C (GCC 9.2.0)", monaco: "c" },
  { id: 51, name: "C# (Mono 6.6.0.161)", monaco: "csharp" },
  { id: 60, name: "Go (1.13.5)", monaco: "go" },
  { id: 73, name: "Rust (1.40.0)", monaco: "rust" },
  { id: 74, name: "TypeScript (3.7.4)", monaco: "typescript" },
];
