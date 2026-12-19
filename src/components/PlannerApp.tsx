"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { blockSource, categoryLabel, sourceLetter, toneClass } from "@/lib/subjects";
import {
  addDays,
  atIst,
  columnDateFor,
  daysUntil,
  durationMinutes,
  formatDayLabel,
  formatLongDay,
  formatTime,
  greetingFor,
  minutesFromGridStart,
  mondayOf,
  weekDates,
} from "@/lib/time";
import type { Block, Commitment, PlanChange, PlanPreview, Tiredness } from "@/lib/types";
import { CollegeBoost, CollegeGuidance, PriorityCheckin, type Boost, type CollegeBoot } from "@/components/CollegeGuidance";
import { CompetitionsView } from "@/components/CompetitionsView";
import {
  CollegeNotesCard,
  CollegeRail,
  CollegeStickies,
  ErrorBookView,
  GradesChart,
  InboxiaPanel,
  MiniCalendar,
  MissionHeader,
  Pomodoro,
  ReadinessRing,
  SidebarTodo,
  SubjectsView,
  TasksView,
  TopikMini,
  YonseiScorecard,
  type HubBoot,
} from "@/components/HubViews";

type View = "today" | "week" | "brain" | "college" | "projects" | "settings" | "errors" | "tasks" | "subjects" | "competitions";
type WeekFilter = "all" | "schedulina" | "college" | "inboxia" | "topik" | "ieo";
type CollegeTab = "zoom" | "notes" | "profile";
type CalendarMode = "day" | "four" | "week" | "month";

type Boot = HubBoot & {
  displayName: string;
  today: string;
  now: string;
  hour: number;
  blocks: Block[];
  top3: { id: string; day: string; position: number; text: string; done: boolean }[];
  tasks: { id: string; text: string; done: boolean }[];
  scores: { id: string; subject: string; score: number; maxScore: number; takenOn: string; weakTopics: string }[];
  commitments: Commitment[];
  checklist: { id: string; projectId: string; text: string; done: boolean }[];
  deadlines: { id: string; title: string; dueLabel: string; dueOn: string | null; status: string; category: string; notes: string }[];
  competitionStatus: Record<string, string>;
  profile: { area: string; score: number; target: number; note: string }[];
  college: CollegeBoot;
  google: { configured: boolean; connected: boolean; email: string | null; mode: string };
  milestones: { id: string; title: string; date: string }[];
  links: { title: string; href: string }[];
  targets: { label: string; value: string; note: string }[];
  weather: { place: string; temperature: number | null; summary: string; tip: string };
  rhythm: { glasses: number; liters: number; streak: number; sleepTarget: string };
};

const NAV: { view: View; href: string; label: string; icon: string; testId: string }[] = [
  { view: "today", href: "/", label: "Today", icon: "☀", testId: "nav-today" },
  { view: "week", href: "/week", label: "Calendar", icon: "▦", testId: "nav-week" },
  { view: "errors", href: "/errors", label: "Wrongs / Error Book", icon: "☰", testId: "nav-errors" },
  { view: "tasks", href: "/tasks", label: "Tasks & Assignments", icon: "☑", testId: "nav-tasks" },
  { view: "subjects", href: "/subjects", label: "Subjects & Exams", icon: "✎", testId: "nav-subjects" },
  { view: "college", href: "/college", label: "College Workspace", icon: "◇", testId: "nav-college" },
  { view: "competitions", href: "/competitions", label: "Competitions & Deadlines", icon: "◈", testId: "nav-competitions" },
  { view: "brain", href: "/brain", label: "Brain Dump & AI", icon: "☁", testId: "nav-brain" },
  { view: "settings", href: "/settings", label: "Commitments & Settings", icon: "⚙", testId: "nav-settings" },
];

const PX_PER_MIN = 84 / 60;
const GRID_MINUTES = 17.5 * 60;

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function matchesFilter(block: Block, filter: WeekFilter) {
  if (filter === "all") return true;
  const source = blockSource(block);
  if (filter === "schedulina") return source === "Schedulina";
  if (filter === "college") return source === "College";
  if (filter === "inboxia") return source === "Inboxia";
  if (filter === "ieo") return source === "IEO";
  return source === "TOPIK";
}

export function PlannerApp({ view }: { view: View }) {
  const [boot, setBoot] = useState<Boot | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [preview, setPreview] = useState<PlanPreview | null>(null);
  const [undoReady, setUndoReady] = useState(false);
  const [weekMonday, setWeekMonday] = useState(() => mondayOf("2026-12-19"));
  const [brain, setBrain] = useState("");
  const [listening, setListening] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [taskText, setTaskText] = useState("");
  const [popover, setPopover] = useState<{ block: Block; x: number; y: number } | null>(null);
  const [topDraft, setTopDraft] = useState<Record<string, string>>({});
  const [theme, setTheme] = useState("light");
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("week");
  const [focusDay, setFocusDay] = useState("2026-12-19");
  const calendarUrlReady = useRef(false);
  const [calendarReady, setCalendarReady] = useState(false);

  const reload = useCallback(async () => {
    const data = await api<Boot>("/api/bootstrap");
    setBoot(data);
    try {
      const stored = localStorage.getItem("jhanvi-theme");
      setTheme(stored === "dark" || stored === "light" ? stored : data.theme === "dark" ? "dark" : "light");
    } catch {
      setTheme(data.theme === "dark" ? "dark" : "light");
    }
    setWeekMonday((current) => current || mondayOf(data.today));
    setFocusDay((current) => current || data.today);
  }, []);

  useEffect(() => {
    reload().catch((err: Error) => setError(err.message));
  }, [reload]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("jhanvi-theme");
      if (stored === "dark" || stored === "light") setTheme(stored);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!boot || calendarUrlReady.current) return;
    calendarUrlReady.current = true;
    setWeekMonday((current) => (current === mondayOf("2026-12-19") ? mondayOf(boot.today) : current));
    setFocusDay((current) => (current === "2026-12-19" ? boot.today : current));
    const params = new URLSearchParams(window.location.search);
    const day = params.get("day");
    const mode = params.get("mode");
    if (day) {
      setFocusDay(day);
      setWeekMonday(mondayOf(day));
    }
    if (mode === "day" || mode === "four" || mode === "week" || mode === "month") setCalendarMode(mode);
    setCalendarReady(true);
  }, [boot]);

  useEffect(() => {
    if (view !== "week" || !calendarReady) return;
    const url = new URL(window.location.href);
    url.searchParams.set("mode", calendarMode);
    url.searchParams.set("day", focusDay);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [view, calendarReady, calendarMode, focusDay]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("jhanvi-theme", theme); } catch { /* ignore */ }
  }, [theme]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  async function run(action: () => Promise<void>) {
    try {
      await action();
      await reload();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function openPreview(kind: string, extra: Record<string, unknown> = {}) {
    try {
      const data = await api<{ preview: PlanPreview }>("/api/plan/preview", "POST", { kind, ...extra });
      setPreview(data.preview);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not build a preview");
    }
  }

  if (error) return <main className="main"><p>{error}</p></main>;
  if (!boot) return <main className="main"><p>Opening your planner…</p></main>;

  const nextMilestone = boot.milestones
    .map((m) => ({ ...m, days: daysUntil(m.date, boot.today) }))
    .filter((m) => m.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <p className="brand">Jhanvi</p>
        <p className="brand-sub">Yonsei UIC Economics · Fall 2028 · No Plan B</p>
        {NAV.map((item) => (
          <Link key={item.view} href={item.href} className={`nav-btn ${view === item.view ? "active" : ""}`} data-testid={item.testId}>
            <span aria-hidden="true">{item.icon}</span>
            {item.label}
          </Link>
        ))}
        <button
          className="btn secondary"
          data-testid="theme-toggle"
          onClick={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            run(() => api("/api/theme", "PATCH", { theme: next }).then(() => undefined));
          }}
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <SidebarTodo todos={boot.sidebarTodos} run={run} />
      </aside>
      <main className="main">
        <MissionHeader today={boot.today} milestones={boot.milestones} />
        {view !== "today" && <header className="topbar">
          <div>
            <h1 className="hello">{greetingFor(boot.hour)}, {boot.displayName}</h1>
            <p className="subtle">{formatLongDay(boot.today)} · Asia/Kolkata</p>
          </div>
          <span className="status-pill" data-testid="milestone-pill">
            {boot.weather.place}
            {boot.weather.temperature !== null ? ` · ${boot.weather.temperature}°C` : ""}
            {nextMilestone ? ` · ${nextMilestone.title} ${nextMilestone.days === 0 ? "today" : `in ${nextMilestone.days}d`}` : ""}
          </span>
        </header>}

        {view === "today" && (
          <TodayView
            boot={boot}
            showDone={showDone}
            setShowDone={setShowDone}
            taskText={taskText}
            setTaskText={setTaskText}
            run={run}
            openPreview={openPreview}
            topDraft={topDraft}
            setTopDraft={setTopDraft}
          />
        )}
        {view === "week" && (
          <WeekView
            boot={boot}
            weekMonday={weekMonday}
            setWeekMonday={setWeekMonday}
            popover={popover}
            setPopover={setPopover}
            run={run}
            flash={flash}
            mode={calendarMode}
            setMode={setCalendarMode}
            focusDay={focusDay}
            setFocusDay={setFocusDay}
          />
        )}
        {view === "brain" && (
          <BrainView brain={brain} setBrain={setBrain} listening={listening} setListening={setListening} openPreview={openPreview} flash={flash} />
        )}
        {view === "college" && <CollegeView boot={boot} run={run} openPreview={openPreview} />}
        {view === "projects" && <InboxiaPanel boot={boot} run={run} />}
        {view === "errors" && <ErrorBookView boot={boot} run={run} openPreview={openPreview} />}
        {view === "tasks" && <TasksView boot={boot} run={run} />}
        {view === "subjects" && <SubjectsView boot={boot} run={run} openPreview={openPreview} />}
        {view === "competitions" && (
          <CompetitionsView
            today={boot.today}
            saved={boot.competitionStatus ?? {}}
            run={run}
            openPreview={openPreview}
          />
        )}
        {view === "settings" && <SettingsView boot={boot} run={run} flash={flash} />}
      </main>

      {preview && (
        <PreviewDialog
          preview={preview}
          onClose={() => setPreview(null)}
          onChange={setPreview}
          onApply={async () => {
            await run(async () => {
              await api("/api/plan/apply", "POST", { id: preview.id, changes: preview.changes });
              setUndoReady(true);
              setPreview(null);
              flash("Plan applied. You can undo this.");
            });
          }}
        />
      )}

      {undoReady && (
        <button
          className="btn secondary"
          data-testid="undo-plan"
          style={{ position: "fixed", left: 18, bottom: 18, zIndex: 40 }}
          onClick={() =>
            run(async () => {
              await api("/api/plan/undo", "POST", {});
              setUndoReady(false);
              flash("Undid the last plan.");
            })
          }
        >
          Undo last plan
        </button>
      )}
      {toast && <div className="toast" data-testid="toast">{toast}</div>}
    </div>
  );
}

function TodayView({
  boot, showDone, setShowDone, taskText, setTaskText, run, openPreview, topDraft, setTopDraft,
}: {
  boot: Boot;
  showDone: boolean;
  setShowDone: (v: boolean) => void;
  taskText: string;
  setTaskText: (v: string) => void;
  run: (action: () => Promise<void>) => Promise<void>;
  openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void>;
  topDraft: Record<string, string>;
  setTopDraft: (v: Record<string, string>) => void;
}) {
  const todays = boot.blocks.filter((b) => columnDateFor(b.start) === boot.today).sort((a, b) => a.start.localeCompare(b.start));
  const now = new Date(boot.now);
  const current = todays.find((block) => new Date(block.start) <= now && new Date(block.end) > now && !block.completed);
  const upcoming = todays.find((block) => new Date(block.start) > now && !block.completed);
  const focus = current ?? upcoming ?? todays.find((block) => !block.completed) ?? null;
  const top = [1, 2, 3].map((position) => boot.top3.find((item) => item.day === boot.today && item.position === position) ?? {
    id: `top3_${boot.today}_${position}`,
    day: boot.today,
    position,
    text: "",
    done: false,
  });
  const dueToday = boot.assignments.filter((item) => item.dueOn === boot.today && item.status !== "completed");
  const taskCount = todays.filter((block) => !block.completed).length + dueToday.length;
  const [focusOpen, setFocusOpen] = useState(false);
  void showDone;
  void setShowDone;

  async function saveTop(next: typeof top) {
    await api("/api/top3", "PUT", { day: boot.today, items: next });
  }

  return (
    <div className="with-rail">
    <div className="today-board" data-testid="bento-overview">
        <section className="card bento-hero" data-testid="hero-card">
          <div className="hero-split">
            <div>
              <h1 className="hello">{greetingFor(boot.hour)}, {boot.displayName}</h1>
              <p className="subtle">{formatLongDay(boot.today)} · Asia/Kolkata</p>
              <p data-testid="today-task-count">You have {taskCount} {taskCount === 1 ? "task" : "tasks"} for today</p>
              <span className="status-pill" data-testid="milestone-pill">
                {boot.weather.place}
                {boot.weather.temperature !== null ? ` · ${boot.weather.temperature}°C` : ""}
                {boot.milestones.filter((m) => daysUntil(m.date, boot.today) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0]
                  ? ` · ${boot.milestones.filter((m) => daysUntil(m.date, boot.today) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0].title}`
                  : ""}
              </span>
            </div>
            <MiniCalendar
              today={boot.today}
              blocks={boot.blocks}
              onPick={(date) => { window.location.href = `/week?day=${date}&mode=week`; }}
            />
          </div>
        </section>
      <div className="today-columns">
      <div className="today-col">
        <section className="card bento-side" data-testid="today-tasks-card">
          <h2>Top 3 and today&apos;s tasks</h2>
          <div className="stack">
            {top.map((item, index) => (
              <label className="checkline" key={item.id}>
                <input
                  type="checkbox"
                  checked={item.done}
                  data-testid={`top3-check-${index + 1}`}
                  onChange={(e) => {
                    const next = top.map((row, i) => (i === index ? { ...row, done: e.target.checked } : row));
                    run(() => saveTop(next));
                  }}
                />
                <input
                  type="text"
                  value={topDraft[item.id] ?? item.text}
                  data-testid={`top3-text-${index + 1}`}
                  onChange={(e) => setTopDraft({ ...topDraft, [item.id]: e.target.value })}
                  onBlur={() => {
                    const next = top.map((row) => ({ ...row, text: topDraft[row.id] ?? row.text }));
                    run(() => saveTop(next));
                  }}
                />
              </label>
            ))}
          </div>
          <div className="stack" style={{ marginTop: 10 }}>
            {dueToday.map((item) => (
              <div className="row" key={item.id}>
                <span className="subject-dot" />
                <span>{item.title}</span>
                <span className="small muted">{item.subject}</span>
              </div>
            ))}
            {todays.filter((block) => !block.completed).slice(0, 4).map((block) => (
              <div className="row" key={block.id}>
                <span className="subject-dot" />
                <span>{formatTime(block.start)} · {block.summary}</span>
              </div>
            ))}
          </div>
          <form
            className="row"
            style={{ marginTop: 10 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskText.trim()) return;
              run(async () => {
                await api("/api/assignments", "POST", { title: taskText, subject: "", dueOn: boot.today, durationTag: "30m" });
                setTaskText("");
              });
            }}
          >
            <input type="text" value={taskText} onChange={(e) => setTaskText(e.target.value)} placeholder="Quick-add a task" data-testid="task-input" />
            <button className="btn" data-testid="add-task">+ Add</button>
          </form>
        </section>
        <section className="card focus-card" data-testid="right-now">
          <p className="small muted">{current ? "Right now" : "Up next"}</p>
          {focus ? (
            <>
              <h2>{focus.summary}</h2>
              <p>{formatTime(focus.start)}–{formatTime(focus.end)} IST · {blockSource(focus)}</p>
              <div className="row">
                <button className="btn secondary" data-testid="focus-start" onClick={() => setFocusOpen(true)}>Start</button>
                <button
                  className="btn"
                  data-testid="focus-done"
                  onClick={() => run(() => api("/api/blocks", "PATCH", { id: focus.id, completed: true }).then(() => undefined))}
                >
                  Done
                </button>
              </div>
              {focusOpen && <p className="small">{focus.description || "No notes on this block."}</p>}
              {focusOpen && <CollegeBoost boost={boot.college.boosts[focus.id] ?? null} />}
            </>
          ) : (
            <p>Nothing left on today’s timeline. Rest is allowed.</p>
          )}
        </section>
        <section className="card">
          <h2>Today&apos;s timeline</h2>
          <div className="timeline" data-testid="today-timeline">
            {todays.length === 0 && <p className="muted">No blocks today.</p>}
            {todays.map((block) => (
              <TodayBlock key={block.id} block={block} run={run} boost={boot.college.boosts[block.id] ?? null} />
            ))}
          </div>
        </section>
        <section className="card rhythm-card" data-testid="daily-rhythm">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2>Daily Rhythm</h2>
            <span className="pill" data-testid="rhythm-streak">{boot.rhythm.streak > 0 ? `${boot.rhythm.streak}-day rhythm` : "Start a gentle streak"}</span>
          </div>
          <p className="small muted">Optional. Sleep target {boot.rhythm.sleepTarget}. A glass is about 0.25L.</p>
          <div className="row">
            <span data-testid="rhythm-glasses">{boot.rhythm.glasses} {boot.rhythm.glasses === 1 ? "glass" : "glasses"} · {boot.rhythm.liters === 0 ? "0L" : `${boot.rhythm.liters.toFixed(2)}L`}</span>
            <button className="btn secondary" data-testid="add-glass" onClick={() => run(() => api("/api/rhythm", "POST", { glasses: boot.rhythm.glasses + 1, liters: boot.rhythm.liters + 0.25 }).then(() => undefined))}>+ glass</button>
            <button className="btn secondary" data-testid="add-half-liter" onClick={() => run(() => api("/api/rhythm", "POST", { glasses: boot.rhythm.glasses + 2, liters: boot.rhythm.liters + 0.5 }).then(() => undefined))}>+ 0.5L</button>
          </div>
        </section>
      </div>
      <div className="today-col">
        <ReadinessRing readiness={boot.readiness} />
        <GradesChart scores={boot.scores} />
        <Pomodoro tasks={[...top.map((item) => item.text).filter(Boolean), ...todays.map((block) => block.summary)]} />
        <TopikMini boot={boot} run={run} />
        <section className="card">
          <h2>One-tap tiredness check-in</h2>
          <p className="muted small">Low, medium, or high. You will see a before/after preview before anything moves.</p>
          <div className="tired-bar">
            {(["low", "medium", "high"] as Tiredness[]).map((level) => (
              <button key={level} className="btn secondary" data-testid={`tired-${level}`} onClick={() => openPreview("tiredness", { level })}>
                {level === "low" ? "Low" : level === "medium" ? "Medium" : "High"}
              </button>
            ))}
          </div>
        </section>
        <PriorityCheckin
          nudges={boot.college.nudges.filter((nudge) => nudge.id !== "sleep")}
          onRepair={() => openPreview("math-repair")}
          onJump={(pillarId) => { window.location.href = pillarId ? `/college?tab=pillars#pillar-${pillarId}` : "/college"; }}
        />
      </div>
      </div>
    </div>
    <CollegeRail suggestions={boot.suggestions} today={boot.today} run={run} openPreview={openPreview} />
    </div>
  );
}

function TodayBlock({ block, run, boost }: { block: Block; run: (action: () => Promise<void>) => Promise<void>; boost: Boost }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`block-card ${toneClass(block.colorId, block.summary)}`} data-testid={`today-block-${block.id}`} onClick={() => setOpen(true)}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{formatTime(block.start)}–{formatTime(block.end)} · {block.summary}</strong>
        <span className="row">
          <span className="source-badge">{blockSource(block)}</span>
          <span className="pill">{categoryLabel(block.colorId, block.summary)}</span>
          <button
            className="btn ghost"
            data-testid={`pin-${block.id}`}
            aria-label={block.pinned ? "Unpin" : "Pin"}
            onClick={(e) => { e.stopPropagation(); run(() => api("/api/blocks", "PATCH", { id: block.id, pinned: !block.pinned }).then(() => undefined)); }}
          >
            {block.pinned ? "Pinned" : "Pin"}
          </button>
          <input
            type="checkbox"
            checked={block.completed}
            aria-label="Mark done"
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => run(() => api("/api/blocks", "PATCH", { id: block.id, completed: e.target.checked }).then(() => undefined))}
          />
        </span>
      </div>
      <button className="btn ghost" onClick={(e) => { e.stopPropagation(); setOpen(!open); }}>{open ? "Hide details" : "Show details"}</button>
      {open && <p className="small">{block.description || "No notes on this block."}</p>}
      {open && <CollegeBoost boost={boost} />}
      {block.pinned && <p className="small muted">Pinned — protected from drag, swap, and AI moves.</p>}
    </article>
  );
}

function WeekView({
  boot, weekMonday, setWeekMonday, popover, setPopover, run, flash, mode, setMode, focusDay, setFocusDay,
}: {
  boot: Boot;
  weekMonday: string;
  setWeekMonday: (v: string) => void;
  popover: { block: Block; x: number; y: number } | null;
  setPopover: (v: { block: Block; x: number; y: number } | null) => void;
  run: (action: () => Promise<void>) => Promise<void>;
  flash: (m: string) => void;
  mode: CalendarMode;
  setMode: (v: CalendarMode) => void;
  focusDay: string;
  setFocusDay: (v: string) => void;
}) {
  const days = mode === "day"
    ? [focusDay]
    : mode === "four"
      ? Array.from({ length: 4 }, (_, i) => addDays(focusDay, i))
      : weekDates(weekMonday);
  const drag = useRef<{ id: string; startX: number; startY: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const [filter, setFilter] = useState<WeekFilter>("all");
  const [dropDay, setDropDay] = useState<string | null>(null);
  const [dropBlock, setDropBlock] = useState<string | null>(null);
  const [dropMinute, setDropMinute] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  function clearDrop() {
    setDropDay(null);
    setDropBlock(null);
    setDropMinute(null);
    setDraggingId(null);
  }

  function readDrop(clientX: number, clientY: number) {
    const node = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    const dayCol = node?.closest("[data-day]") as HTMLElement | null;
    const target = node?.closest("[data-block-id]") as HTMLElement | null;
    if (!dayCol?.dataset.day) return null;
    const rect = dayCol.getBoundingClientRect();
    const minute = Math.max(0, Math.min(GRID_MINUTES - 15, Math.round((clientY - rect.top) / PX_PER_MIN / 15) * 15));
    const targetId = target?.dataset.blockId && target.dataset.blockId !== drag.current?.id ? target.dataset.blockId : null;
    return { day: dayCol.dataset.day, minute, targetId };
  }

  async function dropOn(targetId: string | null, day: string, minute: number) {
    const id = drag.current?.id;
    if (!id) return;
    const block = boot.blocks.find((b) => b.id === id);
    if (!block) return;
    const target = targetId ? boot.blocks.find((b) => b.id === targetId) : null;
    if (block.pinned || target?.pinned) {
      flash("This block is pinned — unpin it first to move or swap");
      return;
    }
    try {
      if (targetId && targetId !== id) {
        await api("/api/blocks/move", "POST", { id, targetId });
        flash("Swapped the two blocks.");
      } else if (!targetId) {
        const duration = durationMinutes(block.start, block.end);
        const startMin = 7 * 60 + minute;
        await api("/api/blocks/move", "POST", { id, start: atIst(day, startMin), end: atIst(day, startMin + duration) });
        flash("Moved the block.");
      }
      await run(async () => undefined);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not move that block");
    }
  }

  function finishDrag(clientX: number, clientY: number) {
    if (!drag.current?.moved) {
      drag.current = null;
      clearDrop();
      return;
    }
    ignoreClick.current = true;
    const drop = readDrop(clientX, clientY);
    clearDrop();
    if (!drop) {
      drag.current = null;
      return;
    }
    void dropOn(drop.targetId, drop.day, drop.minute).finally(() => {
      drag.current = null;
    });
  }

  const filters: { id: WeekFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "schedulina", label: "Schedulina" },
    { id: "college", label: "College" },
    { id: "inboxia", label: "Inboxia Deadlines" },
    { id: "topik", label: "TOPIK" },
    { id: "ieo", label: "IEO" },
  ];

  const monthStart = `${focusDay.slice(0, 7)}-01`;
  const monthGridStart = mondayOf(monthStart);
  const monthDays = Array.from({ length: 42 }, (_, i) => addDays(monthGridStart, i));
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${monthStart}T00:00:00Z`));

  function shiftMonth(delta: number) {
    const [year, month] = focusDay.split("-").map(Number);
    const next = new Date(Date.UTC(year, month - 1 + delta, 1));
    const nextDay = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`;
    setFocusDay(nextDay);
    setWeekMonday(mondayOf(nextDay));
  }

  return (
    <section>
      <div className="tab-bar" data-testid="calendar-modes">
        {([
          { id: "week", label: "Week" },
          { id: "four", label: "4-Day" },
          { id: "day", label: "Day" },
          { id: "month", label: "Month" },
        ] as { id: CalendarMode; label: string }[]).map((item) => (
          <button
            key={item.id}
            className={`btn ${mode === item.id ? "" : "secondary"}`}
            data-testid={`mode-${item.id}`}
            onClick={() => {
              if (item.id === "four") {
                const weekEnd = addDays(weekMonday, 6);
                if (focusDay < weekMonday || focusDay > weekEnd) setFocusDay(weekMonday);
              }
              setMode(item.id);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="week-toolbar">
        <button className="btn secondary" data-testid="prev-week" onClick={() => {
          if (mode === "day") { const next = addDays(focusDay, -1); setFocusDay(next); setWeekMonday(mondayOf(next)); }
          else if (mode === "four") { const next = addDays(focusDay, -4); setFocusDay(next); setWeekMonday(mondayOf(next)); }
          else if (mode === "month") shiftMonth(-1);
          else { const next = addDays(weekMonday, -7); setWeekMonday(next); setFocusDay(next); }
        }}>Previous</button>
        <button className="btn secondary" data-testid="next-week" onClick={() => {
          if (mode === "day") { const next = addDays(focusDay, 1); setFocusDay(next); setWeekMonday(mondayOf(next)); }
          else if (mode === "four") { const next = addDays(focusDay, 4); setFocusDay(next); setWeekMonday(mondayOf(next)); }
          else if (mode === "month") shiftMonth(1);
          else { const next = addDays(weekMonday, 7); setWeekMonday(next); setFocusDay(next); }
        }}>Next</button>
        <button className="btn" data-testid="jump-break" onClick={() => { setWeekMonday("2026-12-21"); setFocusDay("2026-12-21"); }}>Jump to Winter Break</button>
        <span className="muted" data-testid="calendar-range">{mode === "day" ? formatDayLabel(focusDay) : mode === "month" ? monthLabel : mode === "four" ? `${formatDayLabel(focusDay)} – ${formatDayLabel(addDays(focusDay, 3))}` : `${formatDayLabel(weekMonday)} – ${formatDayLabel(addDays(weekMonday, 6))}`}</span>
      </div>
      <div className="filter-bar" data-testid="week-filters">
        {filters.map((item) => (
          <button
            key={item.id}
            className={`btn ${filter === item.id ? "" : "secondary"}`}
            data-testid={`filter-${item.id}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {mode === "month" ? (
        <div className="month-grid" data-testid="month-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
            <div className="month-dow" key={label}>{label}</div>
          ))}
          {monthDays.map((day) => {
            const inMonth = day.slice(0, 7) === focusDay.slice(0, 7);
            return (
              <button
                key={day}
                className={`month-cell ${day === boot.today ? "is-today" : ""} ${inMonth ? "" : "is-outside"}`}
                data-testid={`month-${day}`}
                onClick={() => { setFocusDay(day); setMode("day"); }}
              >
                <strong className={day === boot.today ? "today-pill" : ""}>{formatDayLabel(day)}</strong>
                <div className="small muted">{boot.blocks.filter((block) => columnDateFor(block.start) === day).length} blocks</div>
                {boot.deadlines.filter((item) => item.dueOn === day).slice(0, 2).map((item) => (
                  <div className="deadline-chip" key={item.id}>{item.title}</div>
                ))}
              </button>
            );
          })}
        </div>
      ) : (
      <div className="week-scroll" data-testid="week-grid">
        <div className={`week-grid ${mode === "day" ? "day-mode" : mode === "four" ? "four-mode" : ""}`}>
          <div>
            <div className="day-head">IST</div>
            {Array.from({ length: 18 }, (_, i) => {
              const hour = 7 + i;
              const label = hour < 24 ? `${String(hour).padStart(2, "0")}:00` : "00:00";
              return <div className="hour-line" key={label}>{label}</div>;
            })}
          </div>
          {days.map((day) => {
            const chips = [
              ...boot.deadlines.filter((item) => item.dueOn === day && (filter === "all" || filter === "inboxia")),
              ...boot.inboxiaSessions.filter((item) => item.kind === "deadline" && item.dueOn === day).map((item) => ({ id: item.id, title: item.title })),
            ].filter((chip, index, all) => all.findIndex((item) => item.title === chip.title) === index);
            return (
              <div key={day}>
                <div className={`day-head ${day === boot.today ? "is-today" : ""}`}>
                  <strong className={day === boot.today ? "today-pill" : ""}>{formatDayLabel(day)}</strong>
                  <div className="chip-row">
                    {chips.map((chip) => (
                      <span className="deadline-chip" key={chip.id} data-testid={`deadline-chip-${chip.id}`}>{chip.title}</span>
                    ))}
                  </div>
                </div>
                <div
                  className={`day-col ${day === boot.today ? "is-today" : ""} ${dropDay === day ? "drop-target" : ""}`}
                  data-day={day}
                  data-testid={`day-${day}`}
                >
                  {dropDay === day && !dropBlock && dropMinute != null && (() => {
                    const dragging = boot.blocks.find((item) => item.id === draggingId);
                    const height = dragging ? Math.max(28, durationMinutes(dragging.start, dragging.end) * PX_PER_MIN - 4) : 42;
                    return <div className="drop-slot" data-testid="drop-slot" style={{ top: dropMinute * PX_PER_MIN, height }} />;
                  })()}
                  {boot.blocks.filter((b) => columnDateFor(b.start) === day && matchesFilter(b, filter)).map((block) => {
                    const top = minutesFromGridStart(block.start, day) * PX_PER_MIN;
                    const height = Math.max(28, durationMinutes(block.start, block.end) * PX_PER_MIN - 4);
                    if (top > GRID_MINUTES * PX_PER_MIN) return null;
                    const dropClass = dropBlock === block.id ? (block.pinned ? "drop-locked" : "drop-swap") : "";
                    const compact = height < 52;
                    return (
                      <div
                        key={block.id}
                        className={`week-block ${toneClass(block.colorId, block.summary)} ${block.pinned ? "pinned" : ""} ${compact ? "compact" : ""} ${dropClass} ${draggingId === block.id ? "dragging" : ""}`}
                        style={{ top, height }}
                        title={block.summary}
                        data-block-id={block.id}
                        data-testid={`week-block-${block.id}`}
                        data-summary={block.summary}
                        data-pinned={block.pinned ? "true" : "false"}
                        onPointerDown={(e) => {
                          if ((e.target as HTMLElement).closest("button")) return;
                          if (block.pinned) {
                            flash("This block is pinned — unpin it first to move or swap");
                            return;
                          }
                          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                          drag.current = { id: block.id, startX: e.clientX, startY: e.clientY, moved: false };
                          setDraggingId(block.id);
                        }}
                        onPointerMove={(e) => {
                          if (!drag.current || drag.current.id !== block.id) return;
                          if (Math.hypot(e.clientX - drag.current.startX, e.clientY - drag.current.startY) > 6) drag.current.moved = true;
                          const drop = readDrop(e.clientX, e.clientY);
                          setDropDay(drop?.day ?? null);
                          setDropBlock(drop?.targetId ?? null);
                          setDropMinute(drop?.minute ?? null);
                        }}
                        onPointerUp={(e) => {
                          finishDrag(e.clientX, e.clientY);
                        }}
                        onPointerCancel={() => {
                          drag.current = null;
                          clearDrop();
                        }}
                        onClick={(e) => {
                          if (ignoreClick.current) {
                            ignoreClick.current = false;
                            return;
                          }
                          setPopover({ block, x: e.clientX, y: e.clientY });
                        }}
                      >
                        <div className="week-block-head">
                          <span className="week-time">{formatTime(block.start)}</span>
                          <span className="week-block-tools">
                            <span className="source-letter" title={blockSource(block)} data-testid={`source-${block.id}`}>{sourceLetter(blockSource(block))}</span>
                            <button
                              className="pin-btn"
                              data-testid={`week-pin-${block.id}`}
                              aria-label={block.pinned ? "Unpin block" : "Pin block"}
                              title={block.pinned ? "Pinned" : "Pin"}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                run(() => api("/api/blocks", "PATCH", { id: block.id, pinned: !block.pinned }).then(() => undefined));
                              }}
                            >
                              {block.pinned ? "On" : "Pin"}
                            </button>
                          </span>
                        </div>
                        <div className="week-title">{block.summary}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
      <InboxiaPanel boot={boot} run={run} />
      {popover && (
        <BlockPopover
          block={popover.block}
          x={popover.x}
          y={popover.y}
          blocks={boot.blocks}
          boost={boot.college.boosts[popover.block.id] ?? null}
          onClose={() => setPopover(null)}
          run={run}
          flash={flash}
        />
      )}
    </section>
  );
}

function BlockPopover({
  block, x, y, blocks, boost, onClose, run, flash,
}: {
  block: Block;
  x: number;
  y: number;
  blocks: Block[];
  boost: Boost;
  onClose: () => void;
  run: (action: () => Promise<void>) => Promise<void>;
  flash: (m: string) => void;
}) {
  const [summary, setSummary] = useState(block.summary);
  const [description, setDescription] = useState(block.description);
  const [swapId, setSwapId] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  useEffect(() => {
    const node = popoverRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    setPos({
      left: Math.max(12, Math.min(x, window.innerWidth - rect.width - 12)),
      top: Math.max(12, Math.min(y, window.innerHeight - rect.height - 12)),
    });
  }, [x, y, block.id]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onPointer = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => window.addEventListener("mousedown", onPointer), 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
    };
  }, [onClose]);
  return (
    <div ref={popoverRef} className="popover" style={{ left: pos.left, top: pos.top }} data-testid="block-popover">
      <strong>{block.summary}</strong>
      <p className="small"><span className="source-badge">{blockSource(block)}</span></p>
      <CollegeBoost boost={boost} />
      <input type="text" value={summary} onChange={(e) => setSummary(e.target.value)} />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="row">
        <button className="btn" onClick={() => run(async () => { await api("/api/blocks", "PATCH", { id: block.id, summary, description }); onClose(); })}>Save</button>
        <button className="btn secondary" data-testid="popover-pin" onClick={() => run(async () => { await api("/api/blocks", "PATCH", { id: block.id, pinned: !block.pinned }); onClose(); })}>
          {block.pinned ? "Unpin" : "Pin"}
        </button>
        <button className="btn secondary" onClick={() => run(async () => { await api("/api/blocks", "PATCH", { id: block.id, completed: !block.completed }); onClose(); })}>
          {block.completed ? "Mark open" : "Mark done"}
        </button>
        <button className="btn ghost" onClick={() => run(async () => { await api("/api/blocks", "DELETE", { id: block.id }); onClose(); })}>Delete</button>
      </div>
      <label className="small">Move / swap with</label>
      <select value={swapId} onChange={(e) => setSwapId(e.target.value)} data-testid="swap-select">
        <option value="">Choose a block</option>
        {blocks.filter((b) => b.id !== block.id).map((b) => (
          <option key={b.id} value={b.id}>{formatDayLabel(columnDateFor(b.start))} {formatTime(b.start)} · {b.summary}</option>
        ))}
      </select>
      <button
        className="btn secondary"
        data-testid="popover-swap"
        onClick={() => {
          if (!swapId) return;
          run(async () => {
            try {
              await api("/api/blocks/move", "POST", { id: block.id, targetId: swapId });
              onClose();
            } catch (err) {
              flash(err instanceof Error ? err.message : "Could not swap");
            }
          });
        }}
      >
        Move / Swap
      </button>
      <button className="btn ghost" onClick={onClose}>Close</button>
    </div>
  );
}

function BrainView({
  brain, setBrain, listening, setListening, openPreview, flash,
}: {
  brain: string;
  setBrain: (v: string) => void;
  listening: boolean;
  setListening: (v: boolean) => void;
  openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void>;
  flash: (m: string) => void;
}) {
  function dictate() {
    const Speech = (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec; SpeechRecognition?: new () => SpeechRec }).SpeechRecognition
      || (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!Speech) {
      flash("Voice dictation is not available in this browser. Type the brain dump instead.");
      return;
    }
    const rec = new Speech();
    rec.lang = "en-IN";
    rec.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript ?? "";
      setBrain(`${brain} ${said}`.trim());
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>Brain dump</h2>
        <p className="muted">Type or dictate what is on your mind. The planner reads it locally and always shows a before/after preview.</p>
        <textarea data-testid="brain-text" value={brain} onChange={(e) => setBrain(e.target.value)} placeholder="I have a Physics test next Tuesday, I'm really tired today, and I need to fit in Math HL practice and SchoolFind fixes." />
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn secondary" data-testid="dictate" onClick={dictate}>{listening ? "Listening…" : "Dictate"}</button>
          <button className="btn" data-testid="preview-brain" onClick={() => openPreview("brain", { text: brain })}>Preview brain dump</button>
          <button className="btn secondary" data-testid="fix-week" onClick={() => openPreview("fix")}>Fix my week</button>
        </div>
      </section>
      <section className="card">
        <h2>Tiredness rebalancer</h2>
        <div className="tired-bar">
          {(["low", "medium", "high"] as Tiredness[]).map((level) => (
            <button key={level} className="btn secondary" data-testid={`brain-tired-${level}`} onClick={() => openPreview("tiredness", { level })}>
              {level === "low" ? "Low" : level === "medium" ? "Medium" : "High"}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

type SpeechRec = {
  lang: string;
  start: () => void;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onend: (() => void) | null;
};

function CollegeView({ boot, run, openPreview }: { boot: Boot; run: (a: () => Promise<void>) => Promise<void>; openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void> }) {
  const [tab, setTab] = useState<CollegeTab>("zoom");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("tab");
    if (next === "notes" || next === "profile") setTab(next);
    if (next === "pillars") setTab("profile");
    if (next === "zoom" || next === "overview") setTab("zoom");
  }, []);

  const tabs: { id: CollegeTab; label: string }[] = [
    { id: "zoom", label: "Yonsei Zoom-In & Requirements" },
    { id: "notes", label: "Sticky Notes & Recommendations" },
    { id: "profile", label: "Profile, Pillars & Activities" },
  ];

  return (
    <div className="stack">
      <div className="tab-bar" data-testid="college-tabs">
        {tabs.map((item) => (
          <button key={item.id} className={`btn ${tab === item.id ? "" : "secondary"}`} data-testid={`college-tab-${item.id}`} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      {tab === "zoom" && (
        <>
          <YonseiScorecard boot={boot} />
          <ReadinessRing readiness={boot.readiness} />
          <CollegeGuidance college={boot.college} profile={boot.profile} run={run} onRepair={() => openPreview("math-repair")} section="overview" />
          <CollegeNotesCard boot={boot} run={run} />
          <section className="card">
            <h2>Yonsei UIC Economics · Fall 2028</h2>
            <div className="grid-2">
              {boot.targets.map((t) => (
                <div key={t.label} className="block-card tone-rest">
                  <strong>{t.label}</strong>
                  <div>{t.value}</div>
                  <div className="small muted">{t.note}</div>
                </div>
              ))}
            </div>
          </section>
          <section className="card">
            <h2>Countdowns</h2>
            <div className="stack" data-testid="countdowns">
              {boot.milestones.map((m) => (
                <div className="row" key={m.id} style={{ justifyContent: "space-between" }}>
                  <span>{m.title}</span>
                  <span className="pill">{daysUntil(m.date, boot.today)} days · {m.date}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
      {tab === "notes" && <CollegeStickies boot={boot} run={run} openPreview={openPreview} />}
      {tab === "profile" && (
        <>
          <CollegeGuidance college={boot.college} profile={boot.profile} run={run} onRepair={() => openPreview("math-repair")} section="profile" />
          <CollegeGuidance college={boot.college} profile={boot.profile} run={run} onRepair={() => openPreview("math-repair")} section="pillars" />
          <section className="card" data-testid="activities-list">
            <h2>Activities and certificates</h2>
            <div className="stack">
              {["CAS Financial Literacy Teaching", "SchoolFind360", "Fiscal Policy Research Paper", "IEO", "John Locke 2027"].map((item) => (
                <div className="row" key={item}><span className="subject-dot" /><span>{item}</span></div>
              ))}
            </div>
            <details className="accordion" style={{ marginTop: 12 }}>
              <summary>List-only / 0 new hours</summary>
              <div className="stack">
                {boot.college.paused.map((item) => (
                  <div key={item.title}><strong>{item.title}</strong><div className="small muted">{item.detail}</div></div>
                ))}
              </div>
            </details>
          </section>
        </>
      )}
    </div>
  );
}

function SettingsView({ boot, run, flash }: { boot: Boot; run: (a: () => Promise<void>) => Promise<void>; flash: (m: string) => void }) {
  const [name, setName] = useState(boot.displayName);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Commitment["kind"]>("oneoff");
  const [subject, setSubject] = useState("");
  const [weekday, setWeekday] = useState("1");
  const [onDate, setOnDate] = useState(boot.today);
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("18:00");
  const [heavy, setHeavy] = useState(false);
  const callback = typeof window !== "undefined" ? `${window.location.origin}/api/google/callback` : "/api/google/callback";

  return (
    <div className="stack">
      <section className="card">
        <h2>Display name</h2>
        <div className="row">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} data-testid="display-name" />
          <button className="btn" data-testid="save-name" onClick={() => run(() => api("/api/settings", "PATCH", { displayName: name }).then(() => undefined))}>Save name</button>
        </div>
      </section>
      <section className="card">
        <h2>Google Calendar</h2>
        <p data-testid="google-status">
          {boot.google.connected
            ? `Connected${boot.google.email ? ` as ${boot.google.email}` : ""}. Drag, swap, edits, and applied plans push to your primary calendar.`
            : boot.google.configured
              ? "Credentials are present. Connect to turn on two-way sync."
              : "Running on the local calendar. Google sync can wait until you want it."}
        </p>
        <div className="row">
          <button
            className="btn"
            data-testid="connect-google"
            onClick={async () => {
              const result = await api<{ url?: string; message?: string }>("/api/google/start", "POST", { origin: window.location.origin });
              if (result.url) window.location.href = result.url;
              else flash(result.message || "Google Calendar is not configured yet.");
            }}
          >
            Connect Google Calendar
          </button>
          <button className="btn secondary" data-testid="sync-now" onClick={() => run(() => api("/api/google/sync", "POST", {}).then(() => undefined))}>Sync Now</button>
          <button className="btn ghost" onClick={() => run(() => api("/api/google/disconnect", "POST", {}).then(() => undefined))}>Disconnect</button>
        </div>
        <p className="small muted">Callback URI if you connect later: <code data-testid="google-callback">{callback}</code></p>
      </section>
      <section className="card">
        <h2>Commitments</h2>
        <form
          className="stack"
          data-testid="commitment-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api("/api/commitments", "POST", {
              kind,
              title,
              subject,
              weekday: kind === "recurring" ? Number(weekday) : null,
              onDate: kind === "recurring" ? null : onDate,
              startTime,
              endTime,
              heavy,
              placeOnCalendar: true,
            }).then(() => undefined));
            setTitle("");
          }}
        >
          <select value={kind} onChange={(e) => setKind(e.target.value as Commitment["kind"])} data-testid="commitment-kind">
            <option value="recurring">Recurring</option>
            <option value="test">Test or exam</option>
            <option value="oneoff">One-off</option>
          </select>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" data-testid="commitment-title" />
          <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" data-testid="commitment-subject" />
          {kind === "recurring" ? (
            <select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
              {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          ) : (
            <input type="date" value={onDate} onChange={(e) => setOnDate(e.target.value)} data-testid="commitment-date" />
          )}
          <div className="row">
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} data-testid="commitment-start" />
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} data-testid="commitment-end" />
          </div>
          <label className="checkline"><input type="checkbox" checked={heavy} onChange={(e) => setHeavy(e.target.checked)} data-testid="commitment-heavy" /> Heavy subject</label>
          <button className="btn" data-testid="save-commitment">Add commitment</button>
        </form>
        <div className="stack" style={{ marginTop: 12 }} data-testid="commitment-list">
          {boot.commitments.map((c) => (
            <div className="row" key={c.id} style={{ justifyContent: "space-between" }}>
              <span>{c.title} · {c.kind}{c.onDate ? ` · ${c.onDate}` : ""}{c.startTime ? ` · ${c.startTime}–${c.endTime}` : ""}{c.heavy ? " · heavy" : ""}</span>
              <button className="btn ghost" onClick={() => run(() => api("/api/commitments", "DELETE", { id: c.id }).then(() => undefined))}>Delete</button>
            </div>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Calendar reset</h2>
        <p className="muted">Restore the seeded calendar, including pinned exams, tuition, Monday Jhanvi, Saturday teaching, and Fellowship Orientation.</p>
        <button className="btn secondary" data-testid="reset-calendar" onClick={() => run(() => api("/api/calendar/reset", "POST", {}).then(() => undefined))}>Reset to Seeded Calendar</button>
      </section>
    </div>
  );
}

function PreviewDialog({
  preview, onClose, onChange, onApply,
}: {
  preview: PlanPreview;
  onClose: () => void;
  onChange: (preview: PlanPreview) => void;
  onApply: () => Promise<void>;
}) {
  const included = useMemo(() => preview.changes.filter((c) => c.included).length, [preview]);
  function update(id: string, patch: Partial<PlanChange>) {
    onChange({ ...preview, changes: preview.changes.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  }
  return (
    <div className="modal-backdrop">
      <div className="modal" data-testid="preview-dialog">
        <h2>{preview.title}</h2>
        <p>{preview.summary}</p>
        <p className="small muted">{included} {included === 1 ? "change" : "changes"} selected. Untick anything you want to leave out, or edit a proposed time.</p>
        {preview.changes.map((change) => (
          <article className="change" key={change.id} data-testid="preview-change">
            <label className="checkline">
              <input type="checkbox" checked={change.included} onChange={(e) => update(change.id, { included: e.target.checked })} />
              <strong>{change.title}</strong>
            </label>
            <p className="small">{change.reason}</p>
            <div className="grid-2">
              <div>
                <div className="small muted">Before</div>
                <div>{change.before ? `${formatDayLabel(columnDateFor(change.before.start))} ${formatTime(change.before.start)}–${formatTime(change.before.end)} · ${change.before.summary}` : "—"}</div>
              </div>
              <div>
                <div className="small muted">After</div>
                <div>{change.after ? `${formatDayLabel(columnDateFor(change.after.start))} ${formatTime(change.after.start)}–${formatTime(change.after.end)} · ${change.after.summary}` : "Kept in place"}</div>
                {change.after && (
                  <div className="row">
                    <input
                      type="time"
                      value={formatTime(change.after.start)}
                      onChange={(e) => {
                        const [h, m] = e.target.value.split(":").map(Number);
                        const date = columnDateFor(change.after!.start);
                        const duration = durationMinutes(change.after!.start, change.after!.end);
                        const start = atIst(date, h * 60 + m);
                        update(change.id, { after: { ...change.after!, start, end: atIst(date, h * 60 + m + duration) } });
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
        <div className="row modal-actions">
          <button className="btn" data-testid="preview-apply" onClick={() => void onApply()}>Apply</button>
          <button className="btn secondary" data-testid="preview-tweak" onClick={onClose}>Tweak later</button>
          <button className="btn ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
