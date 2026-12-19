export type CollegeSuggestion = {
  id: string;
  title: string;
  minutes: number;
  detail: string;
  impact: "Critical" | "High";
  why: string;
  subject: string;
};

export const COLLEGE_SUGGESTIONS: CollegeSuggestion[] = [
  {
    id: "sug-sf",
    title: "SchoolFind360 relaunch and traction",
    minutes: 60,
    detail: "Fix the Vercel or Netlify deploy, add a Bengaluru school affordability-vs-outcomes index, write a 1-page methodology brief, and log monthly active users.",
    impact: "Critical",
    why: "Yonsei UIC cares about civic-tech that real Bengaluru families can use, with a live URL and counted users.",
    subject: "SchoolFind360",
  },
  {
    id: "sug-fiscal",
    title: "Tamil Nadu vs Karnataka fiscal paper to publication",
    minutes: 75,
    detail: "Finish the charts and econometric analysis in Jan/Feb 2027, then submit to the WYE Research Prize in early February, Aequitas Journal of Economics by 25 Feb, and HSJAR Issue 3 around Mar–Apr. Publish a plain-English summary on Substack.",
    impact: "Critical",
    why: "A judged or published paper is the macro proof that her economics work can stand outside school.",
    subject: "Econ HL",
  },
  {
    id: "sug-cas",
    title: "CAS financial literacy impact report",
    minutes: 50,
    detail: "Turn Saturday 08:00–12:00 teaching at 2 schools, Grades 5–7, into a 6-week open-source kids' money workbook and a pre/post quiz that shows learning gains at both schools.",
    impact: "Critical",
    why: "Yonsei UIC reads measured teaching impact, student counts, and stamped letters more clearly than a list of sessions.",
    subject: "CAS",
  },
  {
    id: "sug-substack",
    title: "India–Korea economics Substack series",
    minutes: 60,
    detail: "Write one monthly comparative essay, such as Bengaluru vs Seoul tech and urban economics, household savings, or India–Korea trade and semiconductors, tying the India work to Yonsei UIC.",
    impact: "High",
    why: "A Korea-facing essay shows she can use economics across the two markets Yonsei UIC sits between.",
    subject: "Econ HL",
  },
  {
    id: "sug-ieo",
    title: "IEO national qualification push",
    minutes: 45,
    detail: "Weekly Micro, Macro, and Finance drills, timed past-paper mocks, and business-case practice before Round 1.",
    impact: "Critical",
    why: "IEO is the judged economics checkpoint Yonsei UIC can verify.",
    subject: "IEO",
  },
  {
    id: "sug-topik",
    title: "TOPIK Level 4 proof of Korea readiness",
    minutes: 30,
    detail: "Hit the vocab and grammar milestones, keep Thursday and Sunday mocks, and use https://hangeoreum-topik.netlify.app. Exam date 11 Jul 2027.",
    impact: "High",
    why: "TOPIK 4 is the language proof that she can live and study in Korea, not only apply in English.",
    subject: "TOPIK",
  },
  {
    id: "sug-fellow",
    title: "Fellowship capstone and econMENTOR",
    minutes: 45,
    detail: "Turn the 20-hour Social Impact Fellowship Economics track into a concrete policy brief, and finish the econMENTOR by Economiga application. Zoom link and passcode stay in the email.",
    impact: "High",
    why: "A finished brief and a completed mentor application show follow-through on the economics opportunities already in hand.",
    subject: "Econ HL",
  },
  {
    id: "sug-yonsei",
    title: "Yonsei UIC Underwood narrative and interview prep",
    minutes: 50,
    detail: "Build the Why Yonsei UIC Economics essay outline, activity impact bullets, and a mock interview Q&A bank around making economics usable for everyday people.",
    impact: "Critical",
    why: "The application is won in the essay and interview. Every activity has to point at Yonsei UIC Economics, Fall 2028.",
    subject: "Econ HL",
  },
];

export const ERROR_SEED: {
  id: string;
  title: string;
  subject: string;
  gap: string;
  why: string;
  durationMin: number;
  steps: string[];
  links: { title: string; href: string }[];
}[] = [
  {
    id: "err-math",
    title: "Math AA HL midterm gap",
    subject: "Math AA HL",
    gap: "Latest midterm is 23/50, under 50%.",
    why: "Yonsei UIC Economics expects quantitative readiness. Math AA HL is the proof that the economics work can survive a rigorous classroom.",
    durationMin: 45,
    steps: [
      "Redo 3 missed midterm questions without notes",
      "Write the slip in the Math HL error log",
      "Sit one short timed set on the weakest topic",
    ],
    links: [
      { title: "Christos Nikolaidis Math AA notes", href: "https://www.christosnikolaidis.com/en/maa-lecture-notes/" },
      { title: "Revision Village Math AA HL", href: "https://www.revisionvillage.com/ib-math/analysis-and-approaches-hl/" },
    ],
  },
  {
    id: "err-awards",
    title: "Awards gap · 2/10",
    subject: "IEO",
    gap: "Academic distinction is 2/10. The next judged checkpoints are IEO, HSJAR, and John Locke.",
    why: "Awards are external validation for the Yonsei application. One judged result matters more than a long list of paused activities.",
    durationMin: 30,
    steps: [
      "Confirm the IEO Round 1 date",
      "Finish the next timed IEO mock",
      "Keep the HSJAR draft moving toward 8 Jan 2027",
    ],
    links: [
      { title: "IEO preparation and past tasks", href: "https://ieo-official.org/prepare" },
      { title: "CORE Econ textbooks", href: "https://www.core-econ.org" },
    ],
  },
  {
    id: "err-schoolfind",
    title: "SchoolFind360 proof is still open",
    subject: "SchoolFind360",
    gap: "Monthly visitors and verified Bengaluru schools are not logged yet.",
    why: "SchoolFind360 is the local-market proof. It counts for Yonsei when real schools and families have used it.",
    durationMin: 45,
    steps: [
      "Redeploy the site and check the live URL",
      "Add analytics",
      "Log monthly visitors or verified schools",
    ],
    links: [{ title: "SchoolFind360", href: "https://schoolfind360.com" }],
  },
  {
    id: "err-cas",
    title: "CAS teaching proof is still open",
    subject: "CAS",
    gap: "Student count, the 10-question pre/post lift, and stamped letters are not logged yet.",
    why: "Financial literacy teaching is the household-scale proof. It counts when sessions, students, learning gains, and letters are measured.",
    durationMin: 45,
    steps: [
      "Draft the 10-question pre/post quiz",
      "Log student count after the next Saturday session",
      "Ask both schools for stamped letters",
    ],
    links: [{ title: "Open the CAS pillar", href: "/college?tab=pillars#pillar-cas" }],
  },
];

export const SYLLABUS_SEED: Record<string, string[]> = {
  "Math AA HL": [
    "Number and algebra",
    "Functions",
    "Geometry and trigonometry",
    "Statistics and probability",
    "Calculus",
    "HL: complex numbers, proof, and vectors",
  ],
  "Physics HL": [
    "A. Space, time and motion",
    "B. The particulate nature of matter",
    "C. Wave behaviour",
    "D. Fields",
    "E. Nuclear and quantum physics",
    "Experimental programme",
  ],
  "Econ HL": [
    "Introduction to economics",
    "Microeconomics",
    "Macroeconomics",
    "The global economy",
  ],
  "CS SL": [
    "System fundamentals",
    "Computer organization",
    "Networks",
    "Computational thinking, problem-solving and programming",
  ],
  "English SL": [
    "Readers, writers and texts",
    "Time and space",
    "Intertextuality: connecting texts",
  ],
  "French ab initio": [
    "Identities",
    "Experiences",
    "Human ingenuity",
    "Social organization",
    "Sharing the planet",
  ],
  SAT: ["Reading and Writing", "Math"],
  IEO: [
    "Economics and finance",
    "Financial literacy",
    "Business case",
    "Microeconomics: demand, supply, elasticity, market failure",
    "Macroeconomics: GDP, inflation, unemployment, policy",
    "Finance: markets, banking, ratios, and personal finance",
    "Round 1 readiness: timed 45-question mock",
  ],
  TOPIK: ["Hangul", "Vocabulary", "Grammar", "Listening and reading"],
};

export const RESOURCE_SEED: { id: string; subject: string; title: string; href: string }[] = [
  { id: "res-cn-notes", subject: "Math AA HL", title: "Christos Nikolaidis Math AA lecture notes", href: "https://www.christosnikolaidis.com/en/maa-lecture-notes/" },
  { id: "res-cn-ex", subject: "Math AA HL", title: "Christos Nikolaidis Math AA exercises", href: "https://www.christosnikolaidis.com/en/maa-exercise/" },
  { id: "res-rv", subject: "Math AA HL", title: "Revision Village Math AA HL", href: "https://www.revisionvillage.com/ib-math/analysis-and-approaches-hl/" },
  { id: "res-bluebook", subject: "SAT", title: "College Board Bluebook practice tests", href: "https://satsuite.collegeboard.org/practice/practice-tests/bluebook" },
  { id: "res-sat-practice", subject: "SAT", title: "SAT Suite practice", href: "https://satsuite.collegeboard.org/practice" },
  { id: "res-ieo", subject: "IEO", title: "IEO preparation and past tasks", href: "https://ieo-official.org/prepare" },
  { id: "res-ieo-core", subject: "IEO", title: "CORE Econ free textbooks", href: "https://www.core-econ.org" },
  { id: "res-core", subject: "Econ HL", title: "CORE Econ textbooks", href: "https://www.core-econ.org" },
  { id: "res-topik", subject: "TOPIK", title: "Official TOPIK past papers", href: "https://www.topik.go.kr/TWSTDY/TWSTDY0090.do" },
  { id: "res-hangeoreum", subject: "TOPIK", title: "한걸음 TOPIK", href: "https://hangeoreum-topik.netlify.app" },
  { id: "res-ibo-physics", subject: "Physics HL", title: "IB Physics curriculum page", href: "https://www.ibo.org/programmes/diploma-programme/curriculum/sciences/physics/" },
];

export const INBOXIA_SESSIONS: {
  id: string;
  title: string;
  date: string;
  startMin: number | null;
  endMin: number | null;
  kind: "session" | "deadline";
  note: string;
}[] = [
  {
    id: "inb-fellow-orient",
    title: "Social Impact Fellowship: Orientation",
    date: "2026-12-20",
    startMin: 11 * 60,
    endMin: 12 * 60,
    kind: "session",
    note: "Optional. Economics track, about 20 hours self-paced from 20 Dec to 17 Jan. Zoom link & passcode in email.",
  },
  {
    id: "inb-fellow-1227",
    title: "Social Impact Fellowship: Weekly Live Session",
    date: "2026-12-27",
    startMin: 11 * 60,
    endMin: 12 * 60,
    kind: "session",
    note: "Optional weekly live session. Zoom link & passcode in email.",
  },
  {
    id: "inb-fellow-0103",
    title: "Social Impact Fellowship: Weekly Live Session",
    date: "2027-01-03",
    startMin: 11 * 60,
    endMin: 12 * 60,
    kind: "session",
    note: "Optional weekly live session. Zoom link & passcode in email.",
  },
  {
    id: "inb-fellow-0110",
    title: "Social Impact Fellowship: Weekly Live Session",
    date: "2027-01-10",
    startMin: 11 * 60,
    endMin: 12 * 60,
    kind: "session",
    note: "Optional weekly live session. Zoom link & passcode in email.",
  },
  {
    id: "inb-fellow-done",
    title: "Social Impact Fellowship completion",
    date: "2027-01-17",
    startMin: null,
    endMin: null,
    kind: "deadline",
    note: "Fellowship completion deadline. Self-paced Economics track runs 20 Dec – 17 Jan.",
  },
];

export const ASSIGNMENT_SEED: {
  id: string;
  title: string;
  subject: string;
  dueOn: string | null;
  priority: string;
  durationTag: string;
}[] = [
  { id: "asg-ieo-misses", title: "Log IEO Mock 1 misses", subject: "IEO", dueOn: "2026-12-19", priority: "high", durationTag: "30m" },
  { id: "asg-sat-pack", title: "Pack TI-Nspire for the SAT diagnostic", subject: "SAT", dueOn: "2026-12-19", priority: "medium", durationTag: "30m" },
  { id: "asg-fiscal-gaps", title: "Note fiscal paper source gaps", subject: "Econ HL", dueOn: "2026-12-19", priority: "medium", durationTag: "1h" },
  { id: "asg-hsjar", title: "HSJAR Fiscal Paper Issue 2 draft", subject: "Econ HL", dueOn: "2027-01-08", priority: "high", durationTag: "1h" },
];
