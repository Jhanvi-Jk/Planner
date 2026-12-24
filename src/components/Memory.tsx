"use client";

import { useState } from "react";
import { CHECK_SIZE, dueReviews, type MemoryReview } from "@/lib/memory";
import { formatDayLabel } from "@/lib/time";

export type NewQuestion = { subject: string; topic: string; question: string; answer: string };
/** Each action resolves to false when the save failed, so typed text is never lost. */
export type MemoryActions = {
  add: (question: NewQuestion) => Promise<boolean>;
  grade: (id: string, remembered: boolean) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

export function QuestionForm({ subject, topic, onAdd }: { subject: string; topic: string; onAdd: MemoryActions["add"] }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [saved, setSaved] = useState(0);
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="stack"
      data-testid="memory-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!question.trim() || saving) return;
        setSaving(true);
        const ok = await onAdd({ subject, topic, question, answer });
        setSaving(false);
        if (!ok) return;
        setQuestion("");
        setAnswer("");
        setSaved(saved + 1);
      }}
    >
      <label className="small">Question
        <input type="text" maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What do you want to remember?" data-testid="memory-question" />
      </label>
      <label className="small">Short answer (optional)
        <input type="text" maxLength={600} value={answer} onChange={(e) => setAnswer(e.target.value)} data-testid="memory-answer" />
      </label>
      <div className="row">
        <button className="btn" disabled={saving || !question.trim()} data-testid="memory-save">Save question</button>
        {saved > 0 && <span className="small muted" role="status" data-testid="memory-saved">Saved {saved}. The first review is tomorrow.</span>}
      </div>
    </form>
  );
}

/** Shown after a study task is done. One question is enough, and skipping is always allowed. */
export function RememberPrompt({ subject, topic, onAdd, onClose }: { subject: string; topic: string; onAdd: MemoryActions["add"]; onClose: () => void }) {
  return (
    <section className="card start-now" data-testid="remember-prompt">
      <p className="muted">Done: {topic}</p>
      <h2>What is one thing to remember?</h2>
      <p>Write one question. One is enough, and it does not need to be perfect.</p>
      <QuestionForm subject={subject} topic={topic} onAdd={onAdd} />
      <button className="btn ghost remember-close" data-testid="remember-close" onClick={onClose}>Back to Today</button>
    </section>
  );
}

export function MemoryCheck({ reviews, today, onGrade }: { reviews: MemoryReview[]; today: string; onGrade: MemoryActions["grade"] }) {
  // The batch is fixed at the start, so a reload of the planner data cannot change the current question.
  const [batch, setBatch] = useState<MemoryReview[] | null>(null);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const due = dueReviews(reviews, today);

  if (!batch) {
    if (due.length === 0) return null;
    const count = Math.min(due.length, CHECK_SIZE);
    return (
      <section className="card start-now memory-check" data-testid="memory-check">
        <div className="row memory-line">
          <span><strong>Memory check</strong> · {count} short {count === 1 ? "question" : "questions"}</span>
          <button className="btn secondary" data-testid="memory-start" onClick={() => { setBatch(due.slice(0, CHECK_SIZE)); setIndex(0); setShown(false); }}>Check my memory</button>
        </div>
      </section>
    );
  }

  const review = batch[index];
  if (!review) {
    return (
      <section className="card start-now memory-check" data-testid="memory-finished">
        <h2>Memory check finished</h2>
        <p>{due.length > 0 ? "That is enough for now. The other questions can wait." : "You have no more questions today."}</p>
        <button className="btn secondary" data-testid="memory-close" onClick={() => setBatch(null)}>Close</button>
      </section>
    );
  }

  async function grade(remembered: boolean) {
    setSaving(true);
    const ok = await onGrade(review.id, remembered);
    setSaving(false);
    if (!ok) return;
    setIndex(index + 1);
    setShown(false);
  }

  return (
    <section className="card start-now memory-check" data-testid="memory-card">
      <p className="small muted">{index + 1} of {batch.length} · {review.subject}{review.topic ? ` · ${review.topic}` : ""}</p>
      <h2>{review.question}</h2>
      {!shown ? (
        <>
          <p className="muted">Say or write your answer first. A guess is fine.</p>
          <div className="row">
            <button className="btn" data-testid="memory-show" onClick={() => setShown(true)}>Show answer</button>
            <button className="btn ghost" data-testid="memory-stop" onClick={() => setBatch(null)}>Stop</button>
          </div>
        </>
      ) : (
        <>
          <p className="start-step" data-testid="memory-shown">{review.answer || "Check your notes for the answer."}</p>
          <div className="row">
            <button className="btn" disabled={saving} data-testid="memory-yes" onClick={() => grade(true)}>I remembered</button>
            <button className="btn secondary" disabled={saving} data-testid="memory-no" onClick={() => grade(false)}>Not yet, ask me tomorrow</button>
          </div>
        </>
      )}
    </section>
  );
}

export function MemoryPanel({ subject, reviews, today, actions }: { subject: string; reviews: MemoryReview[]; today: string; actions: MemoryActions }) {
  const rows = reviews.filter((review) => review.subject === subject);
  return (
    <section className="card" data-testid="memory-panel">
      <h2>Memory questions</h2>
      <p className="small muted">Today asks you each question 1, 3, 7 and 21 days after you study it.</p>
      <QuestionForm key={subject} subject={subject} topic="" onAdd={actions.add} />
      {rows.length > 0 && (
        <div className="stack" style={{ marginTop: 14 }}>
          {rows.map((review) => (
            <div className="row memory-line" key={review.id} data-testid={`memory-${review.id}`}>
              <span>
                {review.question}
                <span className="small muted"> · {review.dueOn === null ? "finished" : review.dueOn <= today ? "ready on Today" : `next ${formatDayLabel(review.dueOn)}`}</span>
              </span>
              <button className="btn ghost" aria-label={`Remove question: ${review.question}`} onClick={() => actions.remove(review.id)}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
