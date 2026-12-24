"use client";

import { useEffect, useState, type ReactNode } from "react";
import { RememberPrompt, type MemoryActions } from "@/components/Memory";
import { firstStep, focusQueue, type DueTask, type FocusPick } from "@/lib/focus";
import { studySubject } from "@/lib/memory";
import { formatTime } from "@/lib/time";
import type { Block } from "@/lib/types";

type Target = Pick<FocusPick, "id" | "kind" | "title" | "subject">;
type Session = Target & { minutes: number; endsAt: number };

const SESSION_KEY = "jhanvi-start-session";
const STARTS_KEY = "jhanvi-starts";
const MORE_MIN = 15;

function readSession(): Session | null {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
    return value && typeof value.endsAt === "number" ? value : null;
  } catch {
    return null;
  }
}

function readStarts(today: string): number {
  try {
    const value = JSON.parse(localStorage.getItem(STARTS_KEY) ?? "null") as { day: string; count: number } | null;
    return value?.day === today ? value.count : 0;
  } catch {
    return 0;
  }
}

function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage is optional */ }
}

function timing({ state, start }: FocusPick): string {
  const time = start ? formatTime(start) : "";
  if (state === "due") return "This is due today.";
  if (state === "late") return `This began at ${time}. You can still start now.`;
  if (state === "missed") return "The planned time passed. That is okay. A small version still counts.";
  if (state === "next") return `Planned for ${time}. You can start early.`;
  return "This is the right time to start.";
}

export function StartNow({ blocks, due, today, onDone, onRemember, idleExtra }: {
  blocks: Block[];
  due: DueTask[];
  today: string;
  /** Resolves to false when the save failed. */
  onDone: (target: Target) => Promise<boolean>;
  onRemember: MemoryActions["add"];
  /** Shown under the task only when no timer is running. */
  idleExtra: ReactNode;
}) {
  const [remember, setRemember] = useState<{ subject: string; topic: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [session, setSession] = useState<Session | null>(readSession);
  const [starts, setStarts] = useState(() => readStarts(today));
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // The end time is stored, so the timer stays correct after a reload or in a background tab.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), session ? 500 : 15000);
    return () => window.clearInterval(id);
  }, [session]);

  function begin({ id, kind, title, subject }: Target, minutes: number, isNewStart: boolean) {
    const next = { id, kind, title, subject, minutes, endsAt: Date.now() + minutes * 60000 };
    setNow(Date.now());
    setSession(next);
    store(SESSION_KEY, next);
    if (isNewStart) {
      const count = readStarts(today) + 1;
      setStarts(count);
      store(STARTS_KEY, { day: today, count });
    }
  }

  function stop() {
    setSession(null);
    store(SESSION_KEY, null);
  }

  async function finish(target: Target) {
    setSaving(true);
    const ok = await onDone(target);
    setSaving(false);
    if (!ok) return;
    setChosenId(null);
    stop();
    const subject = studySubject(target.subject);
    setRemember(subject ? { subject, topic: target.title } : null);
  }

  const queue = focusQueue(blocks, due, now);
  const startsLine = starts > 0 && (
    <p className="small muted" data-testid="starts-today">
      You started {starts} {starts === 1 ? "time" : "times"} today. Starting is the win.
    </p>
  );

  if (remember) {
    return <RememberPrompt {...remember} onAdd={onRemember} onClose={() => setRemember(null)} />;
  }

  if (session) {
    const left = Math.max(0, Math.ceil((session.endsAt - now) / 1000));
    const canFinish = queue.some((pick) => pick.id === session.id);
    const doneButton = canFinish && (
      <button className="btn secondary" disabled={saving} data-testid="focus-done" onClick={() => finish(session)}>Mark as done</button>
    );
    return (
      <section className="card start-now" data-testid="right-now">
        <h2>{session.title}</h2>
        {left > 0 ? (
          <>
            <p className="start-step">{session.minutes === MORE_MIN ? "Continue from where you are." : firstStep(session.subject)}</p>
            <div className="start-time" role="timer" data-testid="start-time">
              {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
            </div>
            <p className="muted">Put your phone in another room. It does not need to be good.</p>
            <div className="row">
              {doneButton}
              <button className="btn ghost" data-testid="start-stop" onClick={stop}>Stop</button>
            </div>
          </>
        ) : (
          <div data-testid="start-finished">
            <p className="start-step">You did {session.minutes} minutes. The hardest part is over.</p>
            <div className="row">
              <button className="btn" data-testid="start-more" onClick={() => begin(session, MORE_MIN, false)}>Do {MORE_MIN} more minutes</button>
              {doneButton}
              <button className="btn ghost" data-testid="start-stop" onClick={stop}>Stop here</button>
            </div>
          </div>
        )}
        {startsLine}
      </section>
    );
  }

  const index = Math.max(0, queue.findIndex((pick) => pick.id === chosenId));
  const pick = queue[index];
  if (!pick) {
    return (
      <>
        <section className="card start-now" data-testid="right-now">
          <h2>Nothing left to start today</h2>
          <p className="muted">You can rest now.</p>
          {startsLine}
        </section>
        {idleExtra}
      </>
    );
  }

  const behind = pick.state === "late" || pick.state === "missed";
  return (
    <>
      <section className="card start-now" data-testid="right-now">
        <p className="muted" data-testid="focus-timing">{timing(pick)}</p>
        <h2>{pick.title}</h2>
        <p className="start-step"><strong>First step:</strong> {firstStep(pick.subject)}</p>
        <button className="btn start-button" data-testid="focus-start" onClick={() => begin(pick, 5, true)}>Start 5 minutes</button>
        <div className="row">
          {behind && <button className="btn secondary" data-testid="focus-short" onClick={() => begin(pick, 10, true)}>Do a 10-minute version</button>}
          <button className="btn ghost" disabled={saving} data-testid="focus-done" onClick={() => finish(pick)}>Already done</button>
          {queue.length > 1 && <button className="btn ghost" data-testid="focus-other" onClick={() => setChosenId(queue[(index + 1) % queue.length].id)}>Show a different task</button>}
        </div>
        {startsLine}
      </section>
      {idleExtra}
    </>
  );
}
