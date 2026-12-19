import { PILLARS, PROFILE_SEED, pillarIdForSummary } from "./college-content";
import { insertPillarStep, insertProof, listPillarSteps, listProofs, listProfile, upsertProfileArea } from "./repo";
import { columnDateFor, istMinutes } from "./time";
import type { Block, CollegeNudge, PillarStep, ProofArtifact, Scope, TestScore } from "./types";

export async function ensureCollegeGuidance(scope: Scope) {
  for (const [index, row] of PROFILE_SEED.entries()) {
    await upsertProfileArea(scope, { ...row, sortOrder: index + 1 });
  }
  const steps = await listPillarSteps(scope);
  if (steps.length === 0) {
    for (const pillar of PILLARS) {
      for (const [index, text] of pillar.steps.entries()) {
        await insertPillarStep(scope, {
          id: `${pillar.id}_step_${index + 1}`,
          pillarId: pillar.id,
          text,
          done: false,
          sortOrder: index + 1,
        });
      }
    }
  }
  const proofs = await listProofs(scope);
  if (proofs.length === 0) {
    for (const pillar of PILLARS) {
      for (const [index, proof] of pillar.proofs.entries()) {
        await insertProof(scope, {
          id: proof.id,
          pillarId: pillar.id,
          label: proof.label,
          value: "",
          done: false,
          kind: proof.kind,
          sortOrder: index + 1,
        });
      }
    }
  }
}

function emptyProof(proofs: ProofArtifact[], id: string): boolean {
  const proof = proofs.find((p) => p.id === id);
  if (!proof) return true;
  if (proof.kind === "check") return !proof.done;
  return proof.value.trim() === "";
}

export function latestMathUnderHalf(scores: TestScore[]): TestScore | null {
  const math = scores.filter((s) => s.subject === "Math AA HL").sort((a, b) => a.takenOn.localeCompare(b.takenOn));
  const latest = math.at(-1);
  if (!latest || latest.maxScore <= 0) return null;
  return latest.score / latest.maxScore < 0.5 ? latest : null;
}

export function buildNudges(input: {
  scores: TestScore[];
  proofs: ProofArtifact[];
  blocks: Block[];
  today: string;
}): CollegeNudge[] {
  const nudges: CollegeNudge[] = [];
  const weakMath = latestMathUnderHalf(input.scores);
  if (weakMath) {
    nudges.push({
      id: "math-gap",
      level: "emergency",
      title: "Math HL check-in — a gentle repair is ready",
      detail: `Latest Math AA HL score is ${weakMath.score}/${weakMath.maxScore}, under 50%. A repair preview can use unlocked Friday slots and Saturday afternoon or evening slots. Saturday teaching stays pinned.`,
      action: "math-repair",
    });
  }
  nudges.push({
    id: "awards-gap",
    level: "emergency",
    title: "Awards check-in — IEO, HSJAR, and John Locke",
    detail: "Must-hit external validation: IEO Round 1, HSJAR submission on 8 Jan 2027, and John Locke 2027.",
    action: "college",
  });
  const schoolfindEmpty =
    emptyProof(input.proofs, "sf-visitors") || emptyProof(input.proofs, "sf-schools");
  if (schoolfindEmpty) {
    nudges.push({
      id: "schoolfind-unmeasured",
      level: "warning",
      title: "SchoolFind360 proof is still open",
      detail: "When you have a quiet minute, log monthly visitors or verified Bengaluru schools so the local-market proof counts.",
      action: "proof",
      pillarId: "schoolfind",
    });
  }
  const casEmpty =
    emptyProof(input.proofs, "cas-students") || emptyProof(input.proofs, "cas-lift") || emptyProof(input.proofs, "cas-letters");
  if (casEmpty) {
    nudges.push({
      id: "cas-unmeasured",
      level: "warning",
      title: "CAS teaching proof is still open",
      detail: "After a session, you can log student count, the 10-question pre/post lift, and stamped letters.",
      action: "proof",
      pillarId: "cas",
    });
  }
  const late = input.blocks.filter((b) => {
    const endMin = istMinutes(b.end);
    const startMin = istMinutes(b.start);
    const endsLate = endMin > 22 * 60 + 45 || (endMin > 0 && endMin < 7 * 60);
    const startsEarly = startMin < 7 * 60 && startMin >= 0 && columnDateFor(b.start) === input.today;
    return columnDateFor(b.start) >= input.today && (endsLate || startsEarly);
  });
  if (late.length > 0) {
    nudges.push({
      id: "sleep",
      level: "guard",
      title: "Sleep guardrail — 7.5h",
      detail: `${late.length} upcoming block${late.length === 1 ? "" : "s"} run past the 22:45 wrap-up. Protect sleep, wake at 06:15, and do not auto-schedule before 07:00.`,
      action: "college",
    });
  }
  return nudges;
}

export function collegeBoost(summary: string, steps: PillarStep[]) {
  const pillarId = pillarIdForSummary(summary);
  if (!pillarId) return null;
  const pillar = PILLARS.find((p) => p.id === pillarId);
  if (!pillar) return null;
  const next = steps.find((s) => s.pillarId === pillarId && !s.done);
  return {
    pillarId,
    title: pillar.title,
    framing: pillar.framing,
    nextAction: next?.text ?? "All next steps for this pillar are checked. Log the proof artifact.",
  };
}

export async function collegeProfile(scope: Scope) {
  const rows = await listProfile(scope);
  const wanted = new Set(PROFILE_SEED.map((r) => r.area));
  return rows.filter((r) => wanted.has(r.area)).sort((a, b) => a.sortOrder - b.sortOrder);
}
