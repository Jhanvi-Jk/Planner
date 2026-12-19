export const PROFILE_SEED: { area: string; score: number }[] = [
  { area: "Awards", score: 2 },
  { area: "Math", score: 3 },
  { area: "Economics Engagement", score: 6 },
  { area: "Technical Skills", score: 6 },
  { area: "Communication", score: 6 },
  { area: "Research", score: 4 },
  { area: "Leadership", score: 5 },
  { area: "Initiative", score: 5 },
  { area: "Writing", score: 5 },
  { area: "Korean", score: 3 },
  { area: "Consistency", score: 5 },
];

export const CHECKLIST_SEED: { projectId: string; text: string; done: boolean }[] = [
  { projectId: "schoolfind", text: "Confirm why the Vercel project is paused", done: true },
  { projectId: "schoolfind", text: "Redeploy the site and check the live URL", done: false },
  { projectId: "schoolfind", text: "Audit caching and stale school pages", done: false },
  { projectId: "schoolfind", text: "Add analytics and a short feedback form", done: false },
  { projectId: "schoolfind", text: "Collect user-proof notes from 5 testers", done: false },
  { projectId: "schoolfind", text: "Prepare for the 3 Jan Vercel reset", done: false },
  { projectId: "fiscal", text: "5-page literature brief", done: true },
  { projectId: "fiscal", text: "1,000–1,500 word draft", done: false },
  { projectId: "fiscal", text: "Abstract", done: false },
  { projectId: "fiscal", text: "Citations in one style", done: false },
  { projectId: "fiscal", text: "Research notes", done: false },
  { projectId: "fiscal", text: "Individual contribution log", done: false },
  { projectId: "fiscal", text: "Group presentation", done: false },
];

export const DEADLINE_SEED: {
  id: string;
  title: string;
  dueLabel: string;
  dueOn: string | null;
  status: string;
  category: string;
  notes: string;
}[] = [
  { id: "dl-hsjar-2", title: "HSJAR Fiscal Paper Issue 2", dueLabel: "8 Jan 2027", dueOn: "2027-01-08", status: "in_progress", category: "opportunity", notes: "Tamil Nadu vs Karnataka fiscal paper." },
  { id: "dl-hsjar-3", title: "HSJAR Issue 3", dueLabel: "Mar–Apr 2027", dueOn: "2027-03-15", status: "pending", category: "opportunity", notes: "Window is about Mar–Apr 2027. Section Editor Nate Loretan will email when dates lock." },
  { id: "dl-aequitas", title: "Aequitas Journal", dueLabel: "25 Feb 2027", dueOn: "2027-02-25", status: "pending", category: "opportunity", notes: "Up to 8,000 words." },
  { id: "dl-sat-reg", title: "SAT Registration", dueLabel: "19 Feb 2027", dueOn: "2027-02-19", status: "pending", category: "opportunity", notes: "Register before the March SAT." },
  { id: "dl-fellow", title: "Social Impact Fellowship: Orientation", dueLabel: "20 Dec 2026 · 11:00", dueOn: "2026-12-20", status: "pending", category: "opportunity", notes: "Optional. Economics track, about 20h self-paced 20 Dec – 17 Jan. Zoom link & passcode in email." },
  { id: "dl-fellow-done", title: "Social Impact Fellowship completion", dueLabel: "17 Jan 2027", dueOn: "2027-01-17", status: "pending", category: "opportunity", notes: "Fellowship completion deadline." },
  { id: "dl-econmentor", title: "econMENTOR by Economiga", dueLabel: "Arrived 19 Dec 2026", dueOn: "2026-12-19", status: "pending", category: "opportunity", notes: "Email confirmation link is ready to start the application." },
  { id: "dl-ashoka-horizons", title: "Ashoka Horizons Summer 2027", dueLabel: "Jan 2027", dueOn: "2027-01-15", status: "pending", category: "opportunity", notes: "Applications open in January 2027." },
  { id: "dl-ashoka-ysp", title: "Ashoka YSP 2027 scholarship", dueLabel: "14 Mar 2027", dueOn: "2027-03-14", status: "pending", category: "opportunity", notes: "Paid program. Only pursue with a scholarship." },
  { id: "dl-wye", title: "WYE Research Prize", dueLabel: "February 2027", dueOn: "2027-02-20", status: "pending", category: "opportunity", notes: "Research prize window." },
  { id: "dl-yeoy", title: "Young Economist of the Year", dueLabel: "2027 cycle", dueOn: null, status: "pending", category: "opportunity", notes: "Watch the call for entries." },
  { id: "dl-marshall", title: "Marshall Society", dueLabel: "2027 cycle", dueOn: null, status: "pending", category: "opportunity", notes: "Essay opportunity." },
  { id: "dl-locke", title: "John Locke 2027", dueLabel: "2027 cycle", dueOn: null, status: "pending", category: "opportunity", notes: "Essay competition." },
  { id: "dl-mids", title: "Outreach draft: MIDS", dueLabel: "Pending draft", dueOn: null, status: "drafted", category: "outreach", notes: "Pending outreach draft." },
  { id: "dl-cbga", title: "Outreach draft: CBGA", dueLabel: "Pending draft", dueOn: null, status: "drafted", category: "outreach", notes: "Pending outreach draft." },
  { id: "dl-pac", title: "Outreach draft: Public Affairs Centre", dueLabel: "Pending draft", dueOn: null, status: "drafted", category: "outreach", notes: "Pending outreach draft." },
  { id: "dl-tse", title: "Outreach draft: The Student Economist", dueLabel: "Pending draft", dueOn: null, status: "drafted", category: "outreach", notes: "Pending outreach draft." },
];

export const COMMITMENT_SEED: {
  id: string;
  kind: "recurring" | "test" | "oneoff";
  title: string;
  subject: string;
  weekday: number | null;
  startTime: string | null;
  endTime: string | null;
  onDate: string | null;
  heavy: boolean;
  placeOnCalendar: boolean;
  notes: string;
}[] = [
  { id: "c-school", kind: "recurring", title: "School hours", subject: "", weekday: null, startTime: "07:30", endTime: "16:30", onDate: null, heavy: false, placeOnCalendar: false, notes: "School days after winter break. Left off the break calendar so study blocks stay visible." },
  { id: "c-tuition", kind: "recurring", title: "Physics Tuition", subject: "Physics HL", weekday: 1, startTime: "19:00", endTime: "19:30", onDate: null, heavy: true, placeOnCalendar: false, notes: "Already on the seeded calendar as a pinned Monday block." },
  { id: "c-jhanvi", kind: "recurring", title: "Jhanvi", subject: "", weekday: 1, startTime: "19:30", endTime: "20:30", onDate: null, heavy: false, placeOnCalendar: true, notes: "External Monday commitment. Seeded as a pinned block." },
  { id: "c-rest", kind: "recurring", title: "Rest: Half-day off", subject: "", weekday: 0, startTime: "13:00", endTime: "22:45", onDate: null, heavy: false, placeOnCalendar: false, notes: "Sunday rest is already on the seeded calendar." },
  { id: "c-ieo", kind: "test", title: "IEO Round 1 readiness", subject: "IEO", weekday: null, startTime: "09:00", endTime: "11:00", onDate: "2026-12-23", heavy: false, placeOnCalendar: false, notes: "Readiness check during winter break. IEO is not a heavy-subject swap lock." },
  { id: "c-fellow", kind: "oneoff", title: "Social Impact Fellowship: Orientation", subject: "", weekday: null, startTime: "11:00", endTime: "12:00", onDate: "2026-12-20", heavy: false, placeOnCalendar: true, notes: "Sunday 20 Dec, 11:00 IST. Pinned Inboxia event. Zoom link & passcode in email." },
  { id: "c-cas", kind: "recurring", title: "CAS Teaching: Financial Literacy (2 Schools)", subject: "CAS", weekday: 6, startTime: "08:00", endTime: "12:00", onDate: null, heavy: false, placeOnCalendar: true, notes: "Saturday 08:00–12:00 IST. 1 Government school + 1 Public school, Grades 5–7." },
];

export const JHANVI_MONDAYS = ["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"];

export const MILESTONES = [
  { id: "ieo", title: "IEO Round 1 readiness", date: "2026-12-23" },
  { id: "break", title: "Winter break end & SchoolFind360 Vercel reset", date: "2027-01-03" },
  { id: "hsjar2", title: "HSJAR Fiscal Paper Issue 2", date: "2027-01-08" },
  { id: "sat-reg", title: "SAT Registration", date: "2027-02-19" },
  { id: "aequitas", title: "Aequitas deadline", date: "2027-02-25" },
  { id: "sat-exam", title: "SAT Exam", date: "2027-03-06" },
  { id: "hsjar3", title: "HSJAR Issue 3", date: "2027-03-15" },
  { id: "topik", title: "TOPIK Exam", date: "2027-07-11" },
  { id: "yonsei", title: "Yonsei UIC Applications", date: "2028-02-01" },
];

export const QUICK_LINKS = [
  { title: "Yonsei Assessment", href: "https://cursor.com/canvas/store-6bc0edb1-e9d6-4fa9-b4ef-dfa85d0d18b5/c4124978-732e-4f88-9ad9-ffb11fb48ee5" },
  { title: "Winter Break Plan", href: "https://cursor.com/canvas/store-6bc0edb1-e9d6-4fa9-b4ef-dfa85d0d18b5/5fbd1e5c-4004-4bd1-991a-06c27b31045e" },
  { title: "Opportunities Page", href: "https://cursor.com/canvas/store-6bc0edb1-e9d6-4fa9-b4ef-dfa85d0d18b5/87ff0e6c-5241-4107-996b-dd237003d746" },
  { title: "한걸음 TOPIK App", href: "https://hangeoreum-topik.netlify.app" },
  { title: "SchoolFind360", href: "https://schoolfind360.com" },
  { title: "Google Calendar", href: "https://calendar.google.com" },
];

export const TARGETS = [
  { label: "Math AA HL", value: "23/50 → 35+", note: "Highest priority" },
  { label: "IB Predicted", value: "38+", note: "Diploma target" },
  { label: "SAT", value: "1500+", note: "Exam 6 Mar 2027" },
  { label: "TOPIK", value: "Level 4", note: "Exam 11 Jul 2027" },
];
