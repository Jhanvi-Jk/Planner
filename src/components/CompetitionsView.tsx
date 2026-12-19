"use client";

import { useMemo, useState } from "react";
import {
  COMPETITIONS,
  COMPETITION_STATUSES,
  competitionDates,
  type Competition,
  type CompetitionCategory,
  type CompetitionStatus,
} from "@/lib/competitions";
import { addDays, mondayOf } from "@/lib/time";

type Run = (action: () => Promise<void>) => Promise<void>;
type CostView = "free" | "all";
type CategoryFilter = "all" | CompetitionCategory;

const MONTHS = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08"];
const JUMPS: { id: string; label: string }[] = [
  { id: "2026-12", label: "Dec" },
  { id: "2027-01", label: "Jan" },
  { id: "2027-02", label: "Feb" },
  { id: "2027-03", label: "Mar" },
  { id: "2027-04", label: "Apr" },
  { id: "2027-05", label: "May" },
  { id: "tba", label: "TBA / Rolling" },
];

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

function monthLabel(month: string) {
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

function statusOf(item: Competition, saved: Record<string, string>): CompetitionStatus {
  const value = saved[item.id];
  if (COMPETITION_STATUSES.some((row) => row.id === value)) return value as CompetitionStatus;
  return item.defaultStatus;
}

function categoryClass(category: CompetitionCategory) {
  if (category === "Competition") return "opp-competition";
  if (category === "Essay / Journal") return "opp-essay";
  return "opp-intern";
}

export function CompetitionsView({
  today,
  saved,
  run,
  openPreview,
}: {
  today: string;
  saved: Record<string, string>;
  run: Run;
  openPreview: (kind: string, extra?: Record<string, unknown>) => Promise<void>;
}) {
  const [costView, setCostView] = useState<CostView>("free");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [month, setMonth] = useState(today.slice(0, 7) < "2026-12" ? "2026-12" : today.slice(0, 7) > "2027-08" ? "2027-08" : today.slice(0, 7));
  const [openId, setOpenId] = useState<string | null>(null);
  const [added, setAdded] = useState("");

  const visible = useMemo(() => COMPETITIONS.filter((item) => {
    if (costView === "free" && item.cost !== "free") return false;
    if (category !== "all" && item.category !== category) return false;
    return true;
  }), [costView, category]);

  const monthStart = `${month}-01`;
  const gridStart = mondayOf(monthStart);
  const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  const monthItems = visible.filter((item) => competitionDates(item).some((date) => date.slice(0, 7) === month));
  const rolling = visible.filter((item) => !item.dueOn);
  const selected = COMPETITIONS.find((item) => item.id === openId) ?? null;
  const monthIndex = MONTHS.indexOf(month);

  function shift(delta: number) {
    const next = MONTHS[monthIndex + delta];
    if (next) setMonth(next);
  }

  return (
    <div className="stack competitions-page" data-testid="competitions-page">
      <section className="card">
        <h2>Competitions, Essays & Internships Calendar</h2>
        <div className="tab-bar" data-testid="cost-toggle">
          <button className={`btn ${costView === "free" ? "" : "secondary"}`} data-testid="cost-free" onClick={() => setCostView("free")}>Free Only</button>
          <button className={`btn ${costView === "all" ? "" : "secondary"}`} data-testid="cost-all" onClick={() => setCostView("all")}>Free & Paid</button>
        </div>
        <div className="filter-bar" data-testid="category-filters">
          {([
            ["all", "All"],
            ["Competition", "Competition"],
            ["Essay / Journal", "Essay / Journal"],
            ["Internship / Fellowship", "Internship / Fellowship"],
          ] as [CategoryFilter, string][]).map(([id, label]) => (
            <button key={id} className={`btn ${category === id ? "" : "secondary"}`} data-testid={`cat-${id}`} onClick={() => setCategory(id)}>{label}</button>
          ))}
        </div>
        <p className="small muted" data-testid="protect-note">Pick at most 2–3 new items so Math AA HL and March SAT stay protected.</p>
      </section>

      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button className="btn secondary" data-testid="opp-prev" disabled={monthIndex <= 0} onClick={() => shift(-1)}>Previous</button>
          <strong data-testid="opp-month">{monthLabel(month)}</strong>
          <button className="btn secondary" data-testid="opp-next" disabled={monthIndex >= MONTHS.length - 1} onClick={() => shift(1)}>Next</button>
        </div>
        <div className="filter-bar" style={{ marginTop: 10 }}>
          {JUMPS.map((jump) => (
            <button
              key={jump.id}
              className={`btn ${jump.id === month || (jump.id === "tba" && false) ? "" : "secondary"}`}
              data-testid={`jump-${jump.id}`}
              onClick={() => {
                if (jump.id === "tba") document.getElementById("rolling-windows")?.scrollIntoView({ behavior: "smooth", block: "start" });
                else setMonth(jump.id);
              }}
            >
              {jump.label}
            </button>
          ))}
        </div>
        <div className="opp-month-scroll">
        <div className="opp-month-grid" data-testid="opp-month-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => <div className="month-dow" key={label}>{label}</div>)}
          {days.map((day) => {
            const inMonth = day.slice(0, 7) === month;
            const pills = visible.filter((item) => competitionDates(item).includes(day));
            return (
              <div key={day} className={`opp-day ${day === today ? "is-today" : ""} ${inMonth ? "" : "is-outside"}`} data-testid={`opp-day-${day}`}>
                <span className={day === today ? "today-pill" : "opp-daynum"} data-testid={day === today ? "opp-today" : undefined}>{Number(day.slice(8, 10))}</span>
                <div className="opp-pills">
                  {pills.map((item) => (
                    <button
                      key={`${item.id}-${day}`}
                      className={`opp-pill ${categoryClass(item.category)}`}
                      data-testid={`opp-pill-${item.id}`}
                      title={item.title}
                      onClick={() => setOpenId(item.id)}
                    >
                      <span className={`cost-dot ${item.cost === "paid" ? "is-paid" : ""}`}>{item.cost === "paid" ? "Paid" : "Free"}</span>
                      <span>{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </section>

      <section className="card" data-testid="opp-month-list">
        <h2>This month</h2>
        <div className="stack">
          {monthItems.length === 0 && <p className="muted">No dated deadlines in this month for the current filters.</p>}
          {monthItems.map((item) => (
            <OpportunityRow key={item.id} item={item} status={statusOf(item, saved)} onOpen={() => setOpenId(item.id)} />
          ))}
        </div>
      </section>

      <section className="card" id="rolling-windows" data-testid="rolling-windows">
        <h2>Rolling & 2027 Windows (TBA)</h2>
        <div className="stack">
          {rolling.map((item) => (
            <OpportunityRow key={item.id} item={item} status={statusOf(item, saved)} onOpen={() => setOpenId(item.id)} />
          ))}
        </div>
      </section>

      {selected && (
        <aside className="opp-drawer" data-testid="opp-drawer">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2>{selected.title}</h2>
            <button className="btn ghost" data-testid="opp-close" onClick={() => setOpenId(null)}>Close</button>
          </div>
          <p><span className={`opp-pill ${categoryClass(selected.category)}`}>{selected.category}</span> {selected.topPick ? <span className="pill">Top Pick</span> : null}</p>
          <p><strong>Last day of application:</strong> {selected.dueOn ? selected.windowLabel : selected.windowLabel}</p>
          <p><strong>Cost:</strong> {selected.costNote}</p>
          <p>{selected.brief}</p>
          {selected.href ? (
            <a className="btn" href={selected.href} target="_blank" rel="noreferrer" data-testid="opp-link">Official Link</a>
          ) : (
            <p className="small muted" data-testid="opp-no-link">No verified official link yet.</p>
          )}
          <label className="small">Status</label>
          <select
            value={statusOf(selected, saved)}
            data-testid="opp-status"
            onChange={(event) => run(() => api("/api/competitions", "PATCH", { id: selected.id, status: event.target.value }).then(() => undefined))}
          >
            {COMPETITION_STATUSES.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
          <div className="row">
            <button
              className="btn"
              data-testid="opp-add-task"
              onClick={() => run(async () => {
                await api("/api/assignments", "POST", {
                  title: selected.title,
                  subject: selected.category,
                  dueOn: selected.dueOn,
                  priority: selected.topPick ? "high" : "medium",
                  durationTag: "1h",
                });
                setAdded(selected.id);
              })}
            >
              + Add to Tasks
            </button>
            <button
              className="btn secondary"
              data-testid="opp-schedule"
              onClick={() => openPreview("slot", {
                title: `Prep: ${selected.title}`,
                duration: 45,
                description: selected.brief,
                colorId: "8",
              })}
            >
              + Schedule Prep
            </button>
          </div>
          {added === selected.id && <p className="small" data-testid="opp-added">Added to Tasks.</p>}
        </aside>
      )}
    </div>
  );
}

function OpportunityRow({ item, status, onOpen }: { item: Competition; status: CompetitionStatus; onOpen: () => void }) {
  const label = COMPETITION_STATUSES.find((row) => row.id === status)?.label ?? status;
  return (
    <button className="opp-row" data-testid={`opp-row-${item.id}`} onClick={onOpen}>
      <span className={`cost-dot ${item.cost === "paid" ? "is-paid" : ""}`}>{item.cost === "paid" ? "Paid" : "Free"}</span>
      <span className="opp-row-title">{item.title}{item.topPick ? " · Top Pick" : ""}</span>
      <span className="small muted">{item.category} · {item.windowLabel} · {label}</span>
    </button>
  );
}
