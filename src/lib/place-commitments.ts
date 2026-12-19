import { newId } from "./ids";
import { insertBlock, listBlocks, listCommitments } from "./repo";
import { addDays, atIst, istDate, istParts, mondayOf } from "./time";
import type { Commitment, Scope } from "./types";

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export async function placeCommitment(scope: Scope, commitment: Commitment, around = istDate()) {
  if (!commitment.active || !commitment.placeOnCalendar || !commitment.startTime || !commitment.endTime) return;
  const blocks = await listBlocks(scope);
  const dates: string[] = [];
  if (commitment.kind === "recurring" && commitment.weekday !== null) {
    const start = mondayOf(around);
    for (let i = 0; i < 21; i++) {
      const date = addDays(start, i);
      if (istParts(`${date}T12:00:00+05:30`).weekday === commitment.weekday) dates.push(date);
    }
  } else if (commitment.onDate) {
    dates.push(commitment.onDate);
  }
  for (const date of dates) {
    const start = atIst(date, minutesOf(commitment.startTime));
    const endMin = minutesOf(commitment.endTime);
    const startMin = minutesOf(commitment.startTime);
    const end = atIst(date, endMin <= startMin ? endMin + 24 * 60 : endMin);
    const exists = blocks.some(
      (b) => b.commitmentId === commitment.id && b.start === start,
    );
    if (exists) continue;
    const clash = blocks.some((b) => new Date(b.start) < new Date(end) && new Date(start) < new Date(b.end));
    if (clash) continue;
    await insertBlock(scope, {
      id: newId("cmt"),
      googleEventId: null,
      summary: commitment.kind === "test" ? `EXAM: ${commitment.title}` : commitment.title,
      description: commitment.notes || "Placed from Commitments.",
      start,
      end,
      colorId: commitment.kind === "test" ? "11" : "8",
      pinned: true,
      completed: false,
      source: "commitment",
      commitmentId: commitment.id,
    });
  }
}

export async function replaceCommitmentBlocks(scope: Scope, commitment: Commitment) {
  const { sql } = await import("./db");
  await sql("delete from schedule_blocks where owner_sub=$1 and stage=$2 and commitment_id=$3", [
    scope.sub,
    scope.stage,
    commitment.id,
  ]);
  await placeCommitment(scope, commitment);
}

export async function syncActiveCommitments(scope: Scope) {
  const commitments = await listCommitments(scope);
  for (const commitment of commitments) await placeCommitment(scope, commitment);
}
