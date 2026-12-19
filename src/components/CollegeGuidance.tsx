"use client";

import { useState } from "react";

type Nudge = {
  id: string;
  level: "emergency" | "warning" | "guard";
  title: string;
  detail: string;
  action?: "math-repair" | "college" | "proof";
  pillarId?: string;
};

type Boost = { pillarId: string; title: string; framing: string; nextAction: string } | null;

type CollegeBoot = {
  narrative: string;
  whyKorea: string;
  scales: { scale: string; proof: string }[];
  divisionLock: string;
  paused: { title: string; detail: string }[];
  sleep: { hours: string; wrapUp: string; wake: string; studyStart: string };
  pillars: { id: string; title: string; framing: string }[];
  steps: { id: string; pillarId: string; text: string; done: boolean }[];
  proofs: { id: string; pillarId: string; label: string; value: string; done: boolean; kind: "text" | "check" }[];
  nudges: Nudge[];
  boosts: Record<string, Boost>;
};

export function PriorityCheckin({
  nudges,
  onRepair,
  onJump,
}: {
  nudges: Nudge[];
  onRepair: () => void;
  onJump: (pillarId?: string) => void;
}) {
  if (nudges.length === 0) return null;
  return (
    <details className="card priority-drawer" data-testid="priority-checkin">
      <summary data-testid="priority-checkin-toggle">
        Priority Check-in ({nudges.length})
        <span className="pill">Open when you have bandwidth</span>
      </summary>
      <div className="stack" style={{ marginTop: 10 }} data-testid="priority-nudges">
        {nudges.map((nudge) => (
          <article key={nudge.id} className={`nudge nudge-${nudge.level}`} data-testid={`nudge-${nudge.id}`}>
            <strong>{nudge.title}</strong>
            <p className="small">{nudge.detail}</p>
            {nudge.action === "math-repair" && (
              <button className="btn" data-testid="open-math-repair" onClick={onRepair}>
                Preview Math HL repair
              </button>
            )}
            {nudge.action === "proof" && (
              <button className="btn secondary" data-testid={`jump-${nudge.pillarId}`} onClick={() => onJump(nudge.pillarId)}>
                Log proof
              </button>
            )}
          </article>
        ))}
      </div>
    </details>
  );
}

export function CollegeBoost({ boost }: { boost: Boost }) {
  if (!boost) return null;
  return (
    <div className="college-boost" data-testid="college-boost">
      <span className="pill">College Boost · {boost.title}</span>
      <p className="small">{boost.framing}</p>
      <p className="small"><strong>Next:</strong> {boost.nextAction}</p>
      {boost.pillarId === "cas" && (
        <p className="small">Log sessions, student count, the 10-question pre/post lift, and stamped letters on the CAS pillar.</p>
      )}
      <a className="small" href={`/college?tab=pillars#pillar-${boost.pillarId}`}>{boost.pillarId === "cas" ? "Log sessions, students, quiz lift, and letters" : "Open this pillar"}</a>
    </div>
  );
}

export function CollegeGuidance({
  college,
  profile,
  run,
  onRepair,
  section,
}: {
  college: CollegeBoot;
  profile: { area: string; score: number; target: number; note: string }[];
  run: (action: () => Promise<void>) => Promise<void>;
  onRepair: () => void;
  section: "overview" | "pillars" | "profile";
}) {
  const average = profile.length ? profile.reduce((sum, row) => sum + row.score, 0) / profile.length : 0;
  const [openPillar, setOpenPillar] = useState(college.pillars[0]?.id ?? "");

  if (section === "profile") {
    return (
      <section className="card" data-testid="profile-areas">
        <h2>11 profile areas</h2>
        <p className="muted">Overall Developing · average {average.toFixed(1)}/10. Move a slider when a score actually changes.</p>
        <div className="stack">
          {profile.map((row, index) => (
            <label key={row.area} className="profile-row">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span>{index + 1}. {row.area}</span>
                <span data-testid={`profile-score-${index + 1}`}>{row.score} → {row.target}</span>
              </div>
              <p className="small muted">{row.note}</p>
              <input
                type="range"
                min={1}
                max={10}
                value={row.score}
                data-testid={`profile-${row.area}`}
                onChange={(e) => run(() => fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ area: row.area, score: Number(e.target.value) }) }).then(() => undefined))}
              />
              <div className="score-bar"><span style={{ width: `${((row.score - 1) / 9) * 100}%` }} /></div>
            </label>
          ))}
        </div>
      </section>
    );
  }

  if (section === "pillars") {
    return (
      <div className="stack" data-testid="pillars-panel">
        {college.pillars.map((pillar) => (
          <details
            className="card accordion"
            key={pillar.id}
            id={`pillar-${pillar.id}`}
            data-testid={`pillar-${pillar.id}`}
            open={openPillar === pillar.id}
            onToggle={(event) => {
              if ((event.currentTarget as HTMLDetailsElement).open) setOpenPillar(pillar.id);
            }}
          >
            <summary>{pillar.title}</summary>
            <p className="boost-badge" data-testid={`framing-${pillar.id}`}>{pillar.framing}</p>
            <h3>Next steps</h3>
            <div className="stack">
              {college.steps.filter((step) => step.pillarId === pillar.id).map((step) => (
                <label className="checkline" key={step.id}>
                  <input
                    type="checkbox"
                    checked={step.done}
                    data-testid={`step-${step.id}`}
                    onChange={(e) => run(() => fetch("/api/pillars/step", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: step.id, done: e.target.checked }) }).then(() => undefined))}
                  />
                  <span>{step.text}</span>
                </label>
              ))}
            </div>
            <h3>Proof artifacts</h3>
            <div className="stack">
              {college.proofs.filter((proof) => proof.pillarId === pillar.id).map((proof) => (
                <label key={proof.id} className="proof-row">
                  <span className="small">{proof.label}</span>
                  {proof.kind === "check" ? (
                    <input
                      type="checkbox"
                      checked={proof.done}
                      data-testid={`proof-${proof.id}`}
                      onChange={(e) => run(() => fetch("/api/proofs", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: proof.id, value: proof.value, done: e.target.checked }) }).then(() => undefined))}
                    />
                  ) : (
                    <input
                      type="text"
                      defaultValue={proof.value}
                      data-testid={`proof-${proof.id}`}
                      onBlur={(e) => run(() => fetch("/api/proofs", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: proof.id, value: e.target.value, done: e.target.value.trim() !== "" }) }).then(() => undefined))}
                    />
                  )}
                </label>
              ))}
            </div>
          </details>
        ))}
      </div>
    );
  }

  return (
    <div className="stack">
      <section className="card" data-testid="core-narrative">
        <h2>Core narrative</h2>
        <p className="narrative">{college.narrative}</p>
        <div className="scale-row">
          {college.scales.map((item) => (
            <div key={item.scale} className="scale-card">
              <span className="scale-label">{item.scale}</span>
              <strong>{item.proof}</strong>
            </div>
          ))}
        </div>
        <p data-testid="why-korea"><strong>Why Korea / Yonsei UIC. </strong>{college.whyKorea}</p>
      </section>

      <PriorityCheckin
        nudges={college.nudges}
        onRepair={onRepair}
        onJump={(pillarId) => {
          window.location.href = pillarId ? `/college?tab=pillars#pillar-${pillarId}` : "/college";
        }}
      />

      <section className="card" data-testid="division-lock">
        <h2>Division lock-in</h2>
        <p>{college.divisionLock}</p>
      </section>

      <section className="card" data-testid="guardrails">
        <h2>Paused / 0 new hours</h2>
        <div className="stack">
          {college.paused.map((item) => (
            <div key={item.title} className="guard-line">
              <strong>{item.title}</strong>
              <span className="small muted">{item.detail}</span>
            </div>
          ))}
        </div>
        <div className="sleep-card" data-testid="sleep-guardrail">
          <strong>Sleep guardrail · {college.sleep.hours}</strong>
          <p className="small">Wrap up by {college.sleep.wrapUp} IST and wake at {college.sleep.wake} IST. Study still never auto-schedules before {college.sleep.studyStart} IST. If a block runs late, Fix my week can offer a daytime move.</p>
        </div>
      </section>
    </div>
  );
}

export type { CollegeBoot, Boost };
