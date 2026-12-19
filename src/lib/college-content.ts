export const CORE_NARRATIVE =
  "Making economics usable for everyday people and testing it in real Indian markets";

export const WHY_KOREA =
  "Korea is a real-world lab for development, education markets, and tech-driven growth. Yonsei UIC Underwood Division Economics is English-taught, and it pairs with TOPIK 4.";

export const SCALE_PROOF = [
  { scale: "Household", proof: "Financial Literacy CAS" },
  { scale: "Local market", proof: "SchoolFind360" },
  { scale: "Macro", proof: "Substack + HSJAR Fiscal Paper" },
];

export const PROFILE_SEED: { area: string; score: number; target: number; note: string }[] = [
  { area: "Academic competitiveness", score: 4, target: 8, note: "IB predicted 38+, Econ HL 7, Math AA HL 6+" },
  { area: "Quantitative & math readiness", score: 3, target: 7, note: "Math HL 23/50 → 35+/50, SAT Math 750+, 1 dataset/regression" },
  { area: "Economics intellectual engagement", score: 6, target: 9, note: "Published paper + judged competition result" },
  { area: "Leadership", score: 4, target: 7, note: "Recruit 2–3 peers to co-teach financial literacy" },
  { area: "Entrepreneurship & initiative", score: 5, target: 8, note: "Live SchoolFind360 with real users & verified schools" },
  { area: "Social impact", score: 4, target: 8, note: "Measured pre/post learning gains + stamped letters from both schools" },
  { area: "International exposure", score: 3, target: 7, note: "TOPIK 4 + 1 Korea-focused economics deep-dive" },
  { area: "Technical capability", score: 6, target: 8, note: "Live app + public write-up + Python/R on 1 econ dataset" },
  { area: "Academic distinction & awards", score: 2, target: 7, note: "IEO Round 2 / John Locke shortlist / HSJAR publication" },
  { area: "Communication & intellectual maturity", score: 6, target: 8, note: "Judged John Locke essay + crisp 2-min interview answers" },
  { area: "Narrative coherence", score: 5, target: 9, note: "Lead with 5 econ items; cut filler" },
];

export type PillarSeed = {
  id: string;
  title: string;
  framing: string;
  steps: string[];
  proofs: { id: string; label: string; kind: "text" | "check" }[];
};

export const PILLARS: PillarSeed[] = [
  {
    id: "math-sat",
    title: "Math HL & SAT",
    framing: "Yonsei UIC Economics expects quantitative readiness. Math AA HL and SAT Math are the proof that the economics work can survive a rigorous classroom.",
    steps: [
      "Redo the weakest questions from the 23/50 midterm without notes",
      "Keep the Math HL error log current after every practice set",
      "Sit a weekly 25-mark quiz and write the score down",
      "Protect SAT Math practice until the March exam",
    ],
    proofs: [
      { id: "math-error-log", label: "Math HL error log updated", kind: "check" },
      { id: "math-quiz", label: "Latest weekly 25-mark quiz score", kind: "text" },
      { id: "sat-math", label: "Latest SAT Math score", kind: "text" },
    ],
  },
  {
    id: "ieo",
    title: "IEO",
    framing: "IEO is external validation for economics intellectual engagement and the awards gap. Round 1 readiness is the next judged checkpoint.",
    steps: [
      "Finish the remaining timed 45-question mocks",
      "Log every miss and repair the weakest topic the same day",
      "Treat Round 1 as a judged result, then aim for Round 2",
    ],
    proofs: [
      { id: "ieo-mocks", label: "Timed 45-question mocks completed (of 5)", kind: "text" },
      { id: "ieo-r2", label: "IEO Round 2 certificate", kind: "check" },
    ],
  },
  {
    id: "fiscal",
    title: "Fiscal Policy Research Paper / HSJAR",
    framing: "The Tamil Nadu vs Karnataka fiscal paper is the macro proof in the application narrative, and HSJAR is the publication path.",
    steps: [
      "Finish the 1,000–1,500 word draft",
      "Write the 150-word abstract",
      "Lock the dataset notes and citations",
      "Prepare the submission PDF before 8 Jan 2027",
    ],
    proofs: [
      { id: "hsjar-draft", label: "HSJAR draft ready", kind: "check" },
      { id: "hsjar-abstract", label: "150-word abstract", kind: "check" },
      { id: "hsjar-dataset", label: "Dataset notes complete", kind: "check" },
      { id: "hsjar-pdf", label: "Submission PDF ready", kind: "check" },
    ],
  },
  {
    id: "schoolfind",
    title: "SchoolFind360",
    framing: "SchoolFind360 is the local-market proof: a live tool tested with real Bengaluru schools and families, not a slide about entrepreneurship.",
    steps: [
      "Get the site live again after the pause",
      "Log monthly visitors",
      "Count verified Bengaluru schools",
      "Collect 3–5 parent testimonials",
    ],
    proofs: [
      { id: "sf-visitors", label: "Monthly visitors", kind: "text" },
      { id: "sf-schools", label: "Verified Bengaluru schools", kind: "text" },
      { id: "sf-testimonials", label: "Parent testimonials (3–5)", kind: "text" },
    ],
  },
  {
    id: "cas",
    title: "CAS Financial Literacy Teaching (2 Schools)",
    framing: "Household-scale proof: financial literacy teaching only counts for Yonsei when sessions, students, learning gains, and stamped letters are measured.",
    steps: [
      "Log sessions held at both schools",
      "Record student count and the 10-question pre/post lift",
      "Recruit 2–3 peers to co-teach",
      "Collect stamped letters from both schools",
    ],
    proofs: [
      { id: "cas-sessions", label: "Total sessions", kind: "text" },
      { id: "cas-students", label: "Student count", kind: "text" },
      { id: "cas-lift", label: "10-question pre/post quiz score lift", kind: "text" },
      { id: "cas-peers", label: "Peer co-teachers (2–3)", kind: "text" },
      { id: "cas-letters", label: "Stamped letters from both schools", kind: "check" },
    ],
  },
  {
    id: "substack",
    title: "Substack",
    framing: "Substack carries the macro story in public language, including one Korea-focused economics deep-dive by June 2027.",
    steps: [
      "Draft one post from the fiscal paper or IEO",
      "Keep the voice usable for everyday readers",
      "Schedule the Korea-focused deep-dive before June 2027",
    ],
    proofs: [
      { id: "substack-korea", label: "Korea-focused deep-dive published by June 2027", kind: "check" },
      { id: "substack-posts", label: "Published posts", kind: "text" },
    ],
  },
  {
    id: "topik",
    title: "Korean / TOPIK",
    framing: "TOPIK 4 is the international-exposure proof that sits beside English-taught Underwood Economics.",
    steps: [
      "Keep the short TOPIK vocab and grammar block",
      "Track weak grammar points",
      "Sit TOPIK on 11 Jul 2027 and file the certificate",
    ],
    proofs: [
      { id: "topik-cert", label: "TOPIK 11 Jul 2027 certificate", kind: "check" },
      { id: "topik-level", label: "Latest TOPIK practice level", kind: "text" },
    ],
  },
  {
    id: "locke",
    title: "John Locke 2027",
    framing: "A judged John Locke essay is both an awards signal and proof of communication and intellectual maturity.",
    steps: [
      "Register for John Locke 2027",
      "Choose an economics question that fits the core narrative",
      "Submit the essay and keep the confirmation",
    ],
    proofs: [
      { id: "locke-reg", label: "John Locke 2027 registration", kind: "check" },
      { id: "locke-submit", label: "John Locke 2027 submission", kind: "check" },
    ],
  },
];

export const PAUSED_GUARDRAILS = [
  { title: "TOEFL", detail: "Not needed — UIC accepts IB English A: Lang & Lit. 0 new hours." },
  { title: "Paid contests", detail: "HIEEC, Ashoka YSP, and Futurowise stay paused. 0 new hours." },
  { title: "Kitne Kaa? Instagram", detail: "Paused until after the March SAT. 0 new hours." },
  { title: "To The Stars And Beyond", detail: "List only. 0 new hours." },
  { title: "Astronomy Club", detail: "List only. 0 new hours." },
  { title: "Volleyball", detail: "List only. 0 new hours." },
  { title: "Treambiz", detail: "List only. 0 new hours." },
  { title: "MUN", detail: "List only. 0 new hours." },
  { title: "VDart", detail: "List only. 0 new hours." },
];

export const DIVISION_LOCK =
  "UIC division choice is effectively final. Economics sits in Underwood Division; QRM and Policy sit in HASS; UIC has no CS major. Keep Underwood Division Economics as the primary target.";

export const SLEEP_GUARDRAIL = {
  hours: "7.5h",
  wrapUp: "22:45",
  wake: "06:15",
  studyStart: "07:00",
};

export function pillarIdForSummary(summary: string): string | null {
  const s = summary.toLowerCase();
  if (s.includes("john locke") || s.includes("locke")) return "locke";
  if (s.includes("substack")) return "substack";
  if (s.includes("korean") || s.includes("topik")) return "topik";
  if (s.includes("cas teaching") || s.includes("teaching") || s.includes("financial literacy") || s.includes("cas")) return "cas";
  if (s.includes("schoolfind")) return "schoolfind";
  if (s.startsWith("paper:") || s.includes("fiscal") || s.includes("hsjar") || s.includes("abstract:")) return "fiscal";
  if (s.includes("ieo")) return "ieo";
  if (s.includes("math") || s.includes("sat")) return "math-sat";
  if (s.includes("econ")) return "fiscal";
  return null;
}
