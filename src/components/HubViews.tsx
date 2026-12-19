"use client";

import { useEffect, useMemo, useState } from "react";
import { daysUntil, formatDayLabel, formatTime } from "@/lib/time";

export type HubBoot = {
  today: string;
  displayName: string;
  hour: number;
  theme: string;
  readiness: { average: number; percent: number; proofDone: number; proofTotal: number };
  sidebarTodos: { id: string; text: string; done: boolean }[];
  errors: {
    id: string;
    title: string;
    subject: string;
    gap: string;
    why: string;
    steps: { id: string; text: string; done: boolean }[];
    links: { title: string; href: string }[];
    durationMin: number;
    status: string;
  }[];
  assignments: {
    id: string;
    title: string;
    subject: string;
    dueOn: string | null;
    priority: string;
    status: string;
    subtasks: { id: string; text: string; done: boolean }[];
    submissionLink: string;
    durationTag: string;
  }[];
  topics: { id: string; subject: string; topic: string; done: boolean; weak: boolean }[];
  resources: { id: string; subject: string; title: string; href: string }[];
  stickies: { id: string; text: string; color: string }[];
  inboxiaSessions: { id: string; title: string; start: string | null; end: string | null; dueOn: string | null; kind: string; emailNote: string }[];
  topikProgress: { words: number; grammar: number; sentences: number };
  collegeNotes: { statementProgress: number; interviewNotes: string };
  suggestions: { id: string; title: string; minutes: number; detail: string; impact: "Critical" | "High"; why: string; subject: string }[];
  scores: { id: string; subject: string; score: number; maxScore: number; takenOn: string; weakTopics: string }[];
  deadlines: { id: string; title: string; dueLabel: string; dueOn: string | null; status: string; category: string; notes: string }[];
  milestones: { id: string; title: string; date: string }[];
  links: { title: string; href: string }[];
  checklist: { id: string; projectId: string; text: string; done: boolean }[];
  blocks: { id: string; summary: string; start: string; end: string; completed: boolean; source: string; description: string; colorId: string | null; pinned: boolean; googleEventId: string | null; commitmentId: string | null }[];
  top3: { id: string; day: string; position: number; text: string; done: boolean }[];
};

type Run = (action: () => Promise<void>) => Promise<void>;

async function api(path: string, method = "GET", body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function SidebarTodo({ todos, run }: { todos: HubBoot["sidebarTodos"]; run: Run }) {
  const [text, setText] = useState("");
  return (
    <section className="sidebar-todo" data-testid="sidebar-todo">
      <h2>Quick to-do</h2>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          run(async () => {
            await api("/api/sidebar-todos", "POST", { text });
            setText("");
          });
        }}
      >
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="+ Add" data-testid="sidebar-todo-input" />
      </form>
      <div className="stack" style={{ marginTop: 8 }}>
        {todos.filter((item) => !item.done).slice(0, 6).map((item) => (
          <label className="checkline" key={item.id}>
            <input
              type="checkbox"
              checked={item.done}
              data-testid={`sidebar-todo-${item.id}`}
              onChange={() => run(() => api("/api/sidebar-todos", "PATCH", { id: item.id, done: true }).then(() => undefined))}
            />
            <span>{item.text}</span>
          </label>
        ))}
      </div>
    </section>
  );
}

function SuggestionCard({
  item,
  today,
  run,
  openPreview,
  scheduleId,
}: {
  item: HubBoot["suggestions"][number];
  today: string;
  run: Run;
  openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void>;
  scheduleId: string;
}) {
  return (
    <article className="sage-card" data-testid={`idea-${item.id}`}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{item.title}</strong>
        <span className={`impact-tag ${item.impact === "Critical" ? "is-critical" : ""}`}>{item.impact}</span>
      </div>
      <p className="small">{item.minutes}m · {item.detail}</p>
      <p className="small why-note"><strong>Why Yonsei UIC cares:</strong> {item.why}</p>
      <div className="row">
        <button
          className="btn"
          data-testid={scheduleId}
          onClick={() => openPreview("slot", {
            title: item.title,
            duration: item.minutes,
            description: `College suggestion. ${item.detail}`,
            colorId: "8",
          })}
        >
          + Schedule
        </button>
        <button
          className="btn secondary"
          data-testid={`task-${item.id}`}
          onClick={() => run(() => api("/api/assignments", "POST", {
            title: item.title,
            subject: item.subject,
            dueOn: today,
            priority: item.impact === "Critical" ? "high" : "medium",
            durationTag: item.minutes <= 30 ? "30m" : "1h",
          }).then(() => undefined))}
        >
          + Add Task
        </button>
      </div>
    </article>
  );
}

export function CollegeRail({
  suggestions,
  today,
  run,
  openPreview,
}: {
  suggestions: HubBoot["suggestions"];
  today: string;
  run: Run;
  openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <aside className="college-rail" data-testid="college-rail">
      <h2>Yonsei profile ideas</h2>
      <p className="small">Built for Yonsei UIC Economics, Fall 2028. Add one only when you have room.</p>
      <div className="stack">
        {suggestions.map((item) => (
          <SuggestionCard
            key={item.id}
            item={item}
            today={today}
            run={run}
            openPreview={openPreview}
            scheduleId={`suggest-${item.id}`}
          />
        ))}
      </div>
    </aside>
  );
}

export function MiniCalendar({
  today,
  blocks,
  onPick,
}: {
  today: string;
  blocks: { start: string }[];
  onPick: (date: string) => void;
}) {
  const [cursor, setCursor] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const year = Number(cursor.slice(0, 4));
  const month = Number(cursor.slice(5, 7));
  const first = new Date(`${cursor}-01T12:00:00+05:30`);
  const startPad = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const eventDays = new Set(blocks.map((block) => block.start.slice(0, 10)));
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  function shift(delta: number) {
    const next = new Date(`${cursor}-01T12:00:00+05:30`);
    next.setUTCMonth(next.getUTCMonth() + delta);
    setCursor(next.toISOString().slice(0, 7));
  }
  return (
    <div data-testid="mini-calendar">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <button className="btn ghost" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
        <strong>{first.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</strong>
        <button className="btn ghost" onClick={() => shift(1)} aria-label="Next month">›</button>
      </div>
      <div className="mini-cal">
        {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => <span key={`${label}-${index}`} className="muted">{label}</span>)}
        {cells.map((day, index) => {
          if (!day) return <span key={`pad-${index}`} />;
          const date = `${cursor}-${String(day).padStart(2, "0")}`;
          return (
            <button
              key={date}
              className={`${date === today ? "is-today" : ""} ${date === selected ? "is-selected" : ""} ${eventDays.has(date) ? "has-event" : ""}`}
              data-testid={`mini-day-${date}`}
              aria-current={date === today ? "date" : undefined}
              onClick={() => setSelected(date)}
            >
              {day}
            </button>
          );
        })}
      </div>
      {selected && (
        <button className="btn secondary" style={{ marginTop: 8 }} data-testid="mini-open-week" onClick={() => onPick(selected)}>
          Open {formatDayLabel(selected)} in Calendar
        </button>
      )}
    </div>
  );
}

export function ReadinessRing({ readiness }: { readiness: HubBoot["readiness"] }) {
  return (
    <section className="card ring-wrap" data-testid="readiness-ring">
      <h2>Yonsei UIC readiness</h2>
      <div className="ring" style={{ ["--pct" as string]: readiness.percent }}>
        <span>{readiness.average.toFixed(1)}/10</span>
      </div>
      <p className="small muted">{readiness.percent}% ready · proof {readiness.proofDone}/{readiness.proofTotal}</p>
      <a className="btn secondary" href="/college">Open College Workspace</a>
    </section>
  );
}

const GRADE_ORDER = ["Math AA HL", "Econ HL", "Physics HL", "CS SL", "English SL", "French ab initio", "SAT", "IEO", "TOPIK"];

function gradeLabel(subject: string) {
  return subject === "Econ HL" ? "Economics HL" : subject;
}

function latestBySubject(scores: HubBoot["scores"]) {
  const latest = new Map<string, HubBoot["scores"][number]>();
  for (const score of [...scores].sort((a, b) => a.takenOn.localeCompare(b.takenOn))) latest.set(score.subject, score);
  return [...latest.values()].sort((a, b) => {
    const ai = GRADE_ORDER.indexOf(a.subject);
    const bi = GRADE_ORDER.indexOf(b.subject);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

export function GradesChart({ scores }: { scores: HubBoot["scores"] }) {
  const rows = latestBySubject(scores);
  return (
    <section className="card" data-testid="grades-chart">
      <h2>Grades and mocks</h2>
      <p className="small muted">Latest score in each subject. The line is the Yonsei target: 85%+, IB 6–7. Math AA HL is the climb to watch.</p>
      <div className="chart-wrap">
        <div className="chart-target" data-testid="yonsei-target-line"><span>Yonsei 85%</span></div>
        <div className="chart">
          {rows.length === 0 && <p className="muted">No scores logged yet.</p>}
          {rows.map((score) => {
            const pct = Math.round((score.score / score.maxScore) * 100);
            return (
              <div className="chart-col" key={score.id} title={`${gradeLabel(score.subject)} ${score.score}/${score.maxScore}`}>
                <div className="chart-track">
                  <i style={{ height: `${Math.max(6, pct)}%` }} className={pct < 85 ? "is-below" : ""} />
                </div>
                <div className="small">{pct}%</div>
                <div className="small muted chart-label">{gradeLabel(score.subject)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MissionHeader({ today, milestones }: { today: string; milestones: HubBoot["milestones"] }) {
  const wanted = [
    { id: "ieo", label: "IEO Round 1" },
    { id: "sat-exam", label: "March SAT" },
    { id: "topik", label: "TOPIK 11 Jul 2027" },
    { id: "yonsei", label: "Yonsei Fall 2028" },
  ];
  return (
    <section className="mission-header" data-testid="mission-header">
      <p className="mission-kicker">Target: Yonsei UIC Economics · Fall 2028 · No Plan B</p>
      <div className="mission-counts">
        {wanted.map((item) => {
          const milestone = milestones.find((row) => row.id === item.id);
          if (!milestone) return null;
          const days = daysUntil(milestone.date, today);
          return (
            <span className="mission-count" key={item.id} data-testid={`countdown-${item.id}`}>
              {item.label} · {days === 0 ? "today" : `${days}d`}
            </span>
          );
        })}
      </div>
    </section>
  );
}

function checklistProgress(checklist: HubBoot["checklist"], projectId: string) {
  const rows = checklist.filter((item) => item.projectId === projectId);
  const done = rows.filter((item) => item.done).length;
  return { done, total: rows.length };
}

export function YonseiScorecard({ boot }: { boot: HubBoot }) {
  const latest = latestBySubject(boot.scores);
  const pct = (subject: string) => {
    const row = latest.find((item) => item.subject === subject);
    return row ? Math.round((row.score / row.maxScore) * 100) : null;
  };
  const core = ["Math AA HL", "Econ HL", "Physics HL", "CS SL", "English SL", "French ab initio"];
  const corePcts = core.map(pct).filter((value): value is number => value != null);
  const average = corePcts.length ? Math.round(corePcts.reduce((sum, value) => sum + value, 0) / corePcts.length) : null;
  const math = pct("Math AA HL");
  const sat = pct("SAT");
  const ieo = pct("IEO");
  const fiscal = checklistProgress(boot.checklist, "fiscal");
  const school = checklistProgress(boot.checklist, "schoolfind");
  const ieoTopics = boot.topics.filter((item) => item.subject === "IEO");
  const ieoDone = ieoTopics.filter((item) => item.done).length;
  const items = [
    {
      id: "ib",
      title: "IB 40+ trajectory",
      detail: average == null ? "Log the subject baseline to track the diploma path." : `${average}% average across the six IB subjects. Yonsei target is 85%+ / IB 6–7, with the diploma aim at 40+.`,
      pct: average ?? 0,
    },
    {
      id: "math",
      title: "Math AA HL recovery",
      detail: math == null ? "No Math AA HL score logged." : `${math}% midterm. First repair mark is 35/50, then the 85% Yonsei line.`,
      pct: math ?? 0,
    },
    {
      id: "sat",
      title: "SAT 1500+ target",
      detail: sat == null ? "No SAT mock logged yet. Exam date 6 Mar 2027." : `Latest SAT mock ${sat}%. Target remains 1500+.`,
      pct: sat ?? 0,
    },
    {
      id: "ieo",
      title: "IEO distinction",
      detail: ieo == null ? `Syllabus ${ieoDone}/${ieoTopics.length || 0} topics. No IEO mock score logged yet.` : `Latest IEO mock ${ieo}%. Syllabus ${ieoDone}/${ieoTopics.length}.`,
      pct: ieo ?? (ieoTopics.length ? Math.round((ieoDone / ieoTopics.length) * 100) : 0),
    },
    {
      id: "paper",
      title: "Published research paper",
      detail: `Fiscal paper checklist ${fiscal.done}/${fiscal.total || 0}. Path: WYE, Aequitas, HSJAR, then a plain-English Substack note.`,
      pct: fiscal.total ? Math.round((fiscal.done / fiscal.total) * 100) : 0,
    },
    {
      id: "schoolfind",
      title: "SchoolFind360 live traction",
      detail: `Relaunch checklist ${school.done}/${school.total || 0}. Live URL and monthly users are the proof.`,
      pct: school.total ? Math.round((school.done / school.total) * 100) : 0,
    },
    {
      id: "cas",
      title: "CAS financial literacy impact",
      detail: "Saturday 08:00–12:00 teaching stays pinned. The impact report still needs the workbook and pre/post quiz gains from both schools.",
      pct: 0,
    },
    {
      id: "topik",
      title: "TOPIK Level 4",
      detail: `${boot.topikProgress.words} words · ${boot.topikProgress.grammar} grammar · ${boot.topikProgress.sentences} sentences. Exam 11 Jul 2027.`,
      pct: Math.min(100, Math.round(((boot.topikProgress.words / 2000) + (boot.topikProgress.grammar / 200) + (boot.topikProgress.sentences / 100)) / 3 * 100)),
    },
    {
      id: "statement",
      title: "Personal statement and interview",
      detail: `Statement ${boot.collegeNotes.statementProgress}%. ${boot.collegeNotes.interviewNotes ? "Interview notes are saved." : "Interview notes are still empty."}`,
      pct: boot.collegeNotes.statementProgress,
    },
  ];
  return (
    <section className="card" data-testid="yonsei-scorecard">
      <h2>Yonsei UIC must-haves</h2>
      <p className="small muted">Every lever points at Yonsei UIC Economics, Fall 2028. There is no Plan B.</p>
      <div className="scorecard-grid">
        {items.map((item) => (
          <article key={item.id} className="scorecard-item" data-testid={`must-${item.id}`}>
            <strong>{item.title}</strong>
            <div className="score-bar"><span style={{ width: `${Math.max(4, Math.min(100, item.pct))}%` }} /></div>
            <p className="small">{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Pomodoro({ tasks }: { tasks: string[] }) {
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [task, setTask] = useState(tasks[0] ?? "Focus block");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((value) => {
        if (value <= 1) {
          setRunning(false);
          setDone(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const label = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section className="card" data-testid="pomodoro">
      <h2>Focus timer</h2>
      <select value={task} onChange={(e) => setTask(e.target.value)} data-testid="pomodoro-task">
        {(tasks.length ? tasks : ["Focus block"]).map((item) => <option key={item}>{item}</option>)}
      </select>
      <div className="pomo-time" data-testid="pomodoro-time">{label}</div>
      <div className="row">
        <button className="btn secondary" data-testid="pomodoro-minus" onClick={() => { const next = Math.max(5, minutes - 5); setMinutes(next); if (!running) setLeft(next * 60); }}>−</button>
        <button className="btn secondary" data-testid="pomodoro-plus" onClick={() => { const next = Math.min(60, minutes + 5); setMinutes(next); if (!running) setLeft(next * 60); }}>+</button>
        <button className="btn" data-testid="pomodoro-start" onClick={() => { setDone(false); setRunning(true); }}>Start</button>
        <button className="btn secondary" data-testid="pomodoro-pause" onClick={() => setRunning(false)}>Pause</button>
        <button className="btn ghost" data-testid="pomodoro-reset" onClick={() => { setRunning(false); setLeft(minutes * 60); setDone(false); }}>Reset</button>
      </div>
      {done && <p className="small" data-testid="pomodoro-done">Focus block finished. Take a short breath.</p>}
      <p className="small muted">On: {task}</p>
    </section>
  );
}

export function TopikMini({ boot, run }: { boot: HubBoot; run: Run }) {
  const days = daysUntil("2027-07-11", boot.today);
  const [words, setWords] = useState(boot.topikProgress.words);
  const [grammar, setGrammar] = useState(boot.topikProgress.grammar);
  const [sentences, setSentences] = useState(boot.topikProgress.sentences);
  const unlocked = words >= 40 && grammar >= 8 && sentences >= 24;
  return (
    <section className="card" data-testid="topik-card">
      <h2>TOPIK · Level 4</h2>
      <p data-testid="topik-countdown">{days} days · 11 Jul 2027</p>
      <p className="small">Hangul · done. Thursday and Sunday mocks stay on the timetable.</p>
      <div className="grid-3">
        <label className="small">Words<input type="number" value={words} data-testid="topik-words" onChange={(e) => setWords(Number(e.target.value))} /></label>
        <label className="small">Grammar<input type="number" value={grammar} data-testid="topik-grammar" onChange={(e) => setGrammar(Number(e.target.value))} /></label>
        <label className="small">Sentences<input type="number" value={sentences} data-testid="topik-sentences" onChange={(e) => setSentences(Number(e.target.value))} /></label>
      </div>
      <p className="small muted">{unlocked ? "Full TOPIK I mock is unlocked." : "Full mock unlocks at 40 words · 8 grammar · 24 sentences."}</p>
      <div className="row">
        <button className="btn secondary" data-testid="save-topik" onClick={() => run(() => api("/api/topik", "PATCH", { words, grammar, sentences }).then(() => undefined))}>Save progress</button>
        <a className="btn secondary" href="https://hangeoreum-topik.netlify.app" target="_blank" rel="noreferrer" data-testid="topik-launch">Open 한걸음 TOPIK</a>
      </div>
    </section>
  );
}

export function ErrorBookView({ boot, run, openPreview }: { boot: HubBoot; run: Run; openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void> }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Math AA HL");
  const [gap, setGap] = useState("");
  const [fixPlan, setFixPlan] = useState("");
  const [href, setHref] = useState("");
  const open = boot.errors.find((item) => item.id === openId) ?? null;
  const visible = boot.errors.filter((item) => item.status !== "resolved");
  return (
    <div className="stack">
      <section className="card">
        <h2>Wrongs / Error Book</h2>
        <p className="muted">Each item is a gap with a fix plan. Open one when you have a quiet minute.</p>
        <div className="stack">
          {visible.map((item) => (
            <button key={item.id} className="error-row" data-testid={`error-${item.id}`} onClick={() => setOpenId(item.id)}>
              <strong>{item.title}</strong>
              <div className="small muted">{item.subject} · {item.gap}</div>
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Add your own</h2>
        <form
          className="stack"
          data-testid="error-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api("/api/errors", "POST", { title, subject, gap, fixPlan, href });
              setTitle("");
              setGap("");
              setFixPlan("");
              setHref("");
            });
          }}
        >
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is off-track" data-testid="error-title" />
          <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
          <input type="text" value={gap} onChange={(e) => setGap(e.target.value)} placeholder="Mistake or gap" />
          <textarea value={fixPlan} onChange={(e) => setFixPlan(e.target.value)} placeholder="One fix step per line" />
          <input type="text" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https:// resource link" />
          <button className="btn" data-testid="save-error">Add to Error Book</button>
        </form>
      </section>
      {open && (
        <div className="modal-backdrop">
          <div className="modal" data-testid="error-drawer">
            <h2>{open.title}</h2>
            <p>{open.gap}</p>
            <p className="small">{open.why}</p>
            <h3>Fix plan</h3>
            <div className="stack">
              {open.steps.map((step) => (
                <label className="checkline" key={step.id}>
                  <input
                    type="checkbox"
                    checked={step.done}
                    data-testid={`error-step-${step.id}`}
                    onChange={(e) => run(() => api("/api/errors", "PATCH", {
                      id: open.id,
                      steps: open.steps.map((item) => (item.id === step.id ? { ...item, done: e.target.checked } : item)),
                    }).then(() => undefined))}
                  />
                  <span>{step.text}</span>
                </label>
              ))}
            </div>
            <div className="stack" style={{ marginTop: 10 }}>
              {open.links.map((link) => (
                <a key={link.href} href={link.href} target={link.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{link.title}</a>
              ))}
            </div>
            <div className="row modal-actions">
              <button
                className="btn"
                data-testid="schedule-repair"
                onClick={() => openPreview("slot", {
                  title: `Repair: ${open.title}`,
                  duration: open.durationMin,
                  description: `College suggestion. ${open.gap}`,
                  colorId: "4",
                })}
              >
                Schedule Repair Block
              </button>
              <button className="btn secondary" data-testid="resolve-error" onClick={() => run(async () => { await api("/api/errors", "PATCH", { id: open.id, status: "resolved" }); setOpenId(null); })}>Mark resolved</button>
              <button className="btn ghost" onClick={() => setOpenId(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TasksView({ boot, run }: { boot: HubBoot; run: Run }) {
  const [filter, setFilter] = useState<"today" | "week" | "upcoming" | "done">("today");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Math AA HL");
  const [dueOn, setDueOn] = useState(boot.today);
  const weekEnd = useMemo(() => {
    const date = new Date(`${boot.today}T12:00:00+05:30`);
    date.setUTCDate(date.getUTCDate() + 6);
    return date.toISOString().slice(0, 10);
  }, [boot.today]);
  const rows = boot.assignments.filter((item) => {
    if (filter === "done") return item.status === "completed";
    if (item.status === "completed") return false;
    if (filter === "today") return item.dueOn === boot.today;
    if (filter === "week") return Boolean(item.dueOn && item.dueOn >= boot.today && item.dueOn <= weekEnd);
    return !item.dueOn || item.dueOn > weekEnd;
  });
  return (
    <div className="stack">
      <div className="tab-bar" data-testid="task-filters">
        {([["today", "Today"], ["week", "This Week"], ["upcoming", "Upcoming"], ["done", "Done"]] as const).map(([id, label]) => (
          <button key={id} className={`btn ${filter === id ? "" : "secondary"}`} data-testid={`task-filter-${id}`} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      <section className="card">
        <h2>Tasks and assignments</h2>
        <form
          className="grid-2"
          data-testid="assignment-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            run(async () => {
              await api("/api/assignments", "POST", { title, subject, dueOn, priority: "medium", durationTag: "30m" });
              setTitle("");
            });
          }}
        >
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment or task" data-testid="assignment-title" />
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {["Math AA HL", "Physics HL", "Econ HL", "CS SL", "English SL", "French ab initio", "SAT", "IEO", "TOPIK"].map((item) => <option key={item}>{item}</option>)}
          </select>
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
          <button className="btn" data-testid="save-assignment">Add</button>
        </form>
      </section>
      <div className="stack" data-testid="assignment-list">
        {rows.map((item) => {
          const doneCount = item.subtasks.filter((task) => task.done).length;
          const progress = item.status === "completed" ? 100 : item.subtasks.length ? Math.round((doneCount / item.subtasks.length) * 100) : item.status === "in_progress" ? 50 : 0;
          return (
            <article className="card" key={item.id} data-testid={`assignment-${item.id}`}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{item.title}</strong>
                <span className="pill">{item.priority}{item.durationTag ? ` · ${item.durationTag}` : ""}</span>
              </div>
              <p className="small muted">{item.subject}{item.dueOn ? ` · due ${item.dueOn}` : ""}</p>
              <div className="score-bar"><span style={{ width: `${progress}%` }} /></div>
              <div className="row" style={{ marginTop: 8 }}>
                <select value={item.status} data-testid={`assignment-status-${item.id}`} onChange={(e) => run(() => api("/api/assignments", "PATCH", { id: item.id, status: e.target.value }).then(() => undefined))}>
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
                <button className="btn ghost" onClick={() => run(() => api("/api/assignments", "DELETE", { id: item.id }).then(() => undefined))}>Remove</button>
              </div>
              {item.submissionLink && <a className="small" href={item.submissionLink} target="_blank" rel="noreferrer">Submission link</a>}
            </article>
          );
        })}
      </div>
      <details className="card accordion">
        <summary>Project checklists</summary>
        {["schoolfind", "fiscal"].map((projectId) => (
          <div className="stack" key={projectId} style={{ marginTop: 8 }}>
            <strong>{projectId === "schoolfind" ? "SchoolFind360" : "Fiscal paper"}</strong>
            {boot.checklist.filter((item) => item.projectId === projectId).map((item) => (
              <label className="checkline" key={item.id}>
                <input type="checkbox" checked={item.done} onChange={(e) => run(() => api("/api/checklist", "PATCH", { id: item.id, done: e.target.checked }).then(() => undefined))} />
                <span>{item.text}</span>
              </label>
            ))}
          </div>
        ))}
      </details>
    </div>
  );
}

const SUBJECTS = ["Math AA HL", "Physics HL", "Econ HL", "CS SL", "English SL", "French ab initio", "SAT", "IEO", "TOPIK"];

export function SubjectsView({ boot, run, openPreview }: { boot: HubBoot; run: Run; openPreview: (kind: string) => Promise<void> }) {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("50");
  const [takenOn, setTakenOn] = useState(boot.today);
  const [weak, setWeak] = useState("");
  const [resTitle, setResTitle] = useState("");
  const [resHref, setResHref] = useState("");
  const topics = boot.topics.filter((item) => item.subject === subject);
  const done = topics.filter((item) => item.done).length;
  const scores = boot.scores.filter((item) => item.subject === subject);
  const ieoTopics = boot.topics.filter((item) => item.subject === "IEO");
  const ieoScores = boot.scores.filter((item) => item.subject === "IEO");
  const ieoRound = boot.milestones.find((item) => item.id === "ieo");
  return (
    <div className="stack">
      <GradesChart scores={boot.scores} />
      <div className="tab-bar" data-testid="subject-tabs">
        {SUBJECTS.map((item) => (
          <button key={item} className={`btn ${subject === item ? "" : "secondary"}`} data-testid={`subject-${item}`} onClick={() => setSubject(item)}>{item}</button>
        ))}
      </div>
      {subject === "IEO" && (
        <section className="card" data-testid="ieo-prep">
          <h2>IEO (International Economics Olympiad)</h2>
          <p className="small">Round 1 readiness{ieoRound ? ` · ${daysUntil(ieoRound.date, boot.today)} days · ${ieoRound.date}` : ""}. Weekly Micro, Macro, and Finance drills, timed mocks, and the business case.</p>
          <div className="score-bar"><span style={{ width: `${ieoTopics.length ? (ieoTopics.filter((item) => item.done).length / ieoTopics.length) * 100 : 0}%` }} /></div>
          <p className="small muted">{ieoTopics.filter((item) => item.done).length} of {ieoTopics.length} IEO syllabus checks done</p>
          <h3>Mock score log</h3>
          <div className="stack">
            {ieoScores.length === 0 && <p className="small muted">No IEO mock logged yet. Save the next timed paper below.</p>}
            {ieoScores.map((item) => <div key={item.id} className="small">{item.takenOn} · {item.score}/{item.maxScore}{item.weakTopics ? ` · ${item.weakTopics}` : ""}</div>)}
          </div>
          <h3>Free past papers and prep</h3>
          <div className="stack">
            {boot.resources.filter((item) => item.subject === "IEO").map((item) => (
              <a key={item.id} href={item.href} target="_blank" rel="noreferrer">{item.title}</a>
            ))}
          </div>
        </section>
      )}
      <section className="card" data-testid="syllabus-panel">
        <h2>{subject} syllabus</h2>
        <div className="score-bar"><span style={{ width: `${topics.length ? (done / topics.length) * 100 : 0}%` }} /></div>
        <p className="small muted">{done} of {topics.length} topics marked done</p>
        <div className="stack">
          {topics.map((topic) => (
            <div className="row" key={topic.id} style={{ justifyContent: "space-between" }}>
              <label className="checkline">
                <input type="checkbox" checked={topic.done} data-testid={`topic-${topic.id}`} onChange={(e) => run(() => api("/api/topics", "PATCH", { id: topic.id, done: e.target.checked, weak: topic.weak }).then(() => undefined))} />
                <span>{topic.topic}{topic.weak ? " · weak" : ""}</span>
              </label>
              <button
                className="btn ghost"
                data-testid={`weak-${topic.id}`}
                onClick={() => run(async () => {
                  await api("/api/topics", "PATCH", { id: topic.id, done: topic.done, weak: true });
                  await api("/api/errors", "POST", { title: `${subject}: ${topic.topic}`, subject, gap: `Weak topic: ${topic.topic}`, fixPlan: `Review ${topic.topic}\nDo one short practice set\nLog the score`, durationMin: 30 });
                })}
              >
                Send to Error Book
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Mock and test scores</h2>
        <form
          className="grid-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const result = await api("/api/scores", "POST", { subject, score: Number(score), maxScore: Number(maxScore), takenOn, weakTopics: weak }) as { mathRepair?: boolean };
              if (result.mathRepair) await openPreview("math-repair");
            });
          }}
        >
          <input type="number" value={score} onChange={(e) => setScore(e.target.value)} placeholder="Score" data-testid="subject-score" />
          <input type="number" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} placeholder="Max" />
          <input type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
          <input type="text" value={weak} onChange={(e) => setWeak(e.target.value)} placeholder="Weak topics" />
          <button className="btn" data-testid="subject-save-score">Log score</button>
        </form>
        <div className="stack" style={{ marginTop: 10 }}>
          {scores.map((item) => <div key={item.id} className="small">{item.takenOn} · {item.score}/{item.maxScore}{item.weakTopics ? ` · ${item.weakTopics}` : ""}</div>)}
        </div>
        <button className="btn secondary" style={{ marginTop: 10 }} data-testid="adapt-plan" onClick={() => openPreview("adapt")}>Adapt Study Plan</button>
      </section>
      <section className="card">
        <h2>Resources</h2>
        <div className="stack">
          {boot.resources.filter((item) => item.subject === subject).map((item) => (
            <div className="row" key={item.id} style={{ justifyContent: "space-between" }}>
              <a href={item.href} target="_blank" rel="noreferrer">{item.title}</a>
              <button className="btn ghost" onClick={() => run(() => api("/api/resources", "DELETE", { id: item.id }).then(() => undefined))}>Remove</button>
            </div>
          ))}
        </div>
        <form
          className="row"
          style={{ marginTop: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api("/api/resources", "POST", { subject, title: resTitle, href: resHref });
              setResTitle("");
              setResHref("");
            });
          }}
        >
          <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="Resource title" />
          <input type="text" value={resHref} onChange={(e) => setResHref(e.target.value)} placeholder="https:// link or PDF" data-testid="resource-href" />
          <button className="btn secondary">Add resource</button>
        </form>
      </section>
    </div>
  );
}

export function InboxiaPanel({ boot, run }: { boot: HubBoot; run: Run }) {
  const [emailText, setEmailText] = useState("");
  const opportunities = boot.deadlines.filter((item) => item.category !== "outreach");
  const outreach = boot.deadlines.filter((item) => item.category === "outreach");
  const link = boot.links.find((item) => item.title === "Opportunities Page");
  return (
    <div className="stack">
      <section className="card" data-testid="inboxia-panel">
        <h2>Inboxia Sessions & Deadlines</h2>
        <p className="muted">Emailed sessions land on the calendar as pinned Inboxia blocks. Meeting passcodes stay in the email.</p>
        <div className="stack">
          {boot.inboxiaSessions.map((session) => (
            <article key={session.id} className="block-card tone-graphite" data-testid={`inboxia-${session.id}`}>
              <strong>{session.title}</strong>
              <p className="small">{session.start ? `${formatDayLabel(session.dueOn || session.start.slice(0, 10))} · ${formatTime(session.start)} IST` : session.dueOn}</p>
              <p className="small muted">{session.emailNote}</p>
              <span className="source-badge">Inboxia</span>
            </article>
          ))}
        </div>
        <form
          className="stack"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api("/api/inboxia/sessions", "POST", { emailText });
              setEmailText("");
            });
          }}
        >
          <textarea value={emailText} onChange={(e) => setEmailText(e.target.value)} placeholder="Paste an Inboxia email. Include the date and time." data-testid="inboxia-paste" />
          <button className="btn" data-testid="inboxia-sync">Add session from email</button>
        </form>
      </section>
      <section className="card">
        <h2>Opportunities and deadlines</h2>
        {link && <a className="btn secondary" href={link.href} target="_blank" rel="noreferrer">Open Opportunities Page</a>}
        <div className="stack" style={{ marginTop: 12 }}>
          {opportunities.map((item) => (
            <div className="row" key={item.id} style={{ justifyContent: "space-between" }}>
              <span>{item.title} · {item.dueLabel}<span className="small muted"> {item.notes}</span></span>
              <select value={item.status} data-testid={`deadline-${item.id}`} onChange={(e) => run(() => api("/api/deadlines", "PATCH", { id: item.id, status: e.target.value }).then(() => undefined))}>
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="drafted">Drafted</option>
                <option value="sent">Sent</option>
                <option value="done">Done</option>
              </select>
            </div>
          ))}
        </div>
      </section>
      <section className="card" data-testid="outreach-panel">
        <h2>Pending outreach drafts</h2>
        {outreach.map((item) => (
          <div className="row" key={item.id} style={{ justifyContent: "space-between" }}>
            <span>{item.title.replace("Outreach draft: ", "")}</span>
            <select value={item.status} onChange={(e) => run(() => api("/api/deadlines", "PATCH", { id: item.id, status: e.target.value }).then(() => undefined))}>
              <option value="drafted">Drafted</option>
              <option value="sent">Sent</option>
              <option value="replied">Replied</option>
            </select>
          </div>
        ))}
      </section>
    </div>
  );
}

export function CollegeStickies({ boot, run, openPreview }: { boot: HubBoot; run: Run; openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void> }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState("lavender");
  return (
    <div className="grid-2 align-start" data-testid="college-stickies">
      <section className="card">
        <h2>Jhanvi&apos;s idea stickies</h2>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            run(async () => {
              await api("/api/stickies", "POST", { text, color });
              setText("");
            });
          }}
        >
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="An idea you could try" data-testid="sticky-text" />
          <select value={color} onChange={(e) => setColor(e.target.value)}>
            <option value="lavender">Lavender</option>
            <option value="blush">Blush</option>
            <option value="cream">Cream</option>
          </select>
          <button className="btn" data-testid="save-sticky">Add sticky</button>
        </form>
        <div className="stack" style={{ marginTop: 12 }}>
          {boot.stickies.map((note) => (
            <article key={note.id} className={`sticky sticky-${note.color}`}>
              <p>{note.text}</p>
              <button className="btn ghost" onClick={() => run(() => api("/api/stickies", "DELETE", { id: note.id }).then(() => undefined))}>Delete</button>
            </article>
          ))}
        </div>
      </section>
      <section className="stack">
        <h2>Yonsei profile ideas</h2>
        <p className="small muted">Making economics usable for everyday people and testing it in real Indian markets.</p>
        {boot.suggestions.map((item) => (
          <SuggestionCard
            key={item.id}
            item={item}
            today={boot.today}
            run={run}
            openPreview={openPreview}
            scheduleId={`schedule-${item.id}`}
          />
        ))}
      </section>
    </div>
  );
}

export function CollegeNotesCard({ boot, run }: { boot: HubBoot; run: Run }) {
  const [progress, setProgress] = useState(boot.collegeNotes.statementProgress);
  const [notes, setNotes] = useState(boot.collegeNotes.interviewNotes);
  return (
    <section className="card" data-testid="college-notes">
      <h2>Personal statement and interview notes</h2>
      <label className="small">Statement progress · {progress}%</label>
      <input type="range" min={0} max={100} value={progress} data-testid="statement-progress" onChange={(e) => setProgress(Number(e.target.value))} />
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interview prep notes" data-testid="interview-notes" />
      <button className="btn secondary" data-testid="save-college-notes" onClick={() => run(() => api("/api/college-notes", "PATCH", { statementProgress: progress, interviewNotes: notes }).then(() => undefined))}>Save notes</button>
    </section>
  );
}
