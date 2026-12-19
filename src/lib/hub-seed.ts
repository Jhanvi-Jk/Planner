import { ASSIGNMENT_SEED, ERROR_SEED, RESOURCE_SEED, SYLLABUS_SEED } from "./hub-content";
import {
  insertResource,
  insertTopic,
  listAssignments,
  listErrors,
  listResources,
  listTopics,
  upsertAssignment,
  upsertError,
} from "./hub-repo";
import type { Scope } from "./types";

export async function ensureHubRecords(scope: Scope) {
  const errors = await listErrors(scope);
  if (errors.length === 0) {
    for (const entry of ERROR_SEED) {
      await upsertError(scope, {
        id: entry.id,
        title: entry.title,
        subject: entry.subject,
        gap: entry.gap,
        why: entry.why,
        steps: entry.steps.map((text, index) => ({ id: `${entry.id}_step_${index + 1}`, text, done: false })),
        links: entry.links,
        durationMin: entry.durationMin,
        status: "open",
        source: "seed",
      });
    }
  }

  const assignments = await listAssignments(scope);
  if (assignments.length === 0) {
    for (const item of ASSIGNMENT_SEED) {
      await upsertAssignment(scope, {
        id: item.id,
        title: item.title,
        subject: item.subject,
        dueOn: item.dueOn,
        priority: item.priority,
        status: "not_started",
        subtasks: [],
        submissionLink: "",
        durationTag: item.durationTag,
        completedAt: null,
      });
    }
  }

  const topics = await listTopics(scope);
  const topicKeys = new Set(topics.map((item) => `${item.subject}::${item.topic}`));
  for (const [subject, names] of Object.entries(SYLLABUS_SEED)) {
    for (const [index, topic] of names.entries()) {
      if (topicKeys.has(`${subject}::${topic}`)) continue;
      await insertTopic(scope, {
        id: `topic_${subject}_${index + 1}`.replace(/\W+/g, "_"),
        subject,
        topic,
        done: subject === "TOPIK" && topic === "Hangul",
        weak: subject === "Math AA HL" && topic === "Functions",
        sortOrder: index + 1,
      });
    }
  }

  const resources = await listResources(scope);
  const resourceIds = new Set(resources.map((item) => item.id));
  for (const resource of RESOURCE_SEED) {
    if (!resourceIds.has(resource.id)) await insertResource(scope, resource);
  }
}
