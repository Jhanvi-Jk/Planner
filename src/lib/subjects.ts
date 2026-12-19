export const HEAVY_SUBJECTS = ["math", "physics", "cs"] as const;

export const SCORE_TARGETS: Record<string, { label: string; target: number; max: number }> = {
  "Math AA HL": { label: "Math AA HL", target: 35, max: 50 },
  "Physics HL": { label: "Physics HL", target: 70, max: 100 },
  "Econ HL": { label: "Econ HL", target: 70, max: 100 },
  "CS SL": { label: "CS SL", target: 70, max: 100 },
  "English SL": { label: "English SL", target: 70, max: 100 },
  "French ab initio": { label: "French ab initio", target: 70, max: 100 },
  SAT: { label: "SAT", target: 1500, max: 1600 },
  IEO: { label: "IEO", target: 70, max: 100 },
  TOPIK: { label: "TOPIK", target: 4, max: 6 },
};

export function subjectKey(text: string): string | null {
  const s = text.toLowerCase();
  if (s.includes("math")) return "math";
  if (s.includes("physics")) return "physics";
  if (/\bcs\b/.test(s) || s.includes("computer science")) return "cs";
  if (s.includes("econ") || s.includes("ieo")) return s.includes("ieo") ? "ieo" : "econ";
  if (s.includes("english")) return "english";
  if (s.includes("french")) return "french";
  if (s.includes("sat")) return "sat";
  if (s.includes("korean") || s.includes("topik")) return "topik";
  if (s.includes("schoolfind")) return "schoolfind";
  if (s.startsWith("paper:") || s.includes("fiscal")) return "paper";
  return null;
}

export function isHeavySubject(text: string): boolean {
  const key = subjectKey(text);
  return key === "math" || key === "physics" || key === "cs";
}

export function isExam(summary: string): boolean {
  return summary.trim().toUpperCase().startsWith("EXAM:");
}

export function isTuition(summary: string): boolean {
  return /:\s*Tuition\b/i.test(summary) || /^Tuition\b/i.test(summary.trim());
}

export function isJhanvi(summary: string): boolean {
  return summary.trim().toLowerCase() === "jhanvi";
}

export function isRest(summary: string): boolean {
  return /^rest:/i.test(summary.trim());
}

export function isCasTeaching(summary: string): boolean {
  return /cas teaching/i.test(summary);
}

export function isFellowship(summary: string): boolean {
  return /fellowship/i.test(summary);
}

export function isProtectedCommitment(summary: string): boolean {
  return isExam(summary) || isTuition(summary) || isJhanvi(summary) || isRest(summary) || isCasTeaching(summary) || isFellowship(summary);
}

export function shouldAutoPin(summary: string): boolean {
  return isExam(summary) || isTuition(summary) || isJhanvi(summary) || isCasTeaching(summary) || isFellowship(summary);
}

export function categoryLabel(colorId: string | null, summary: string): string {
  if (isExam(summary) || colorId === "11") return "Exam";
  if (isRest(summary) || !colorId) return "Rest";
  if (colorId === "4") return "Math · IEO · French";
  if (colorId === "6") return "Physics · CS · SAT · Papers";
  if (colorId === "8") return "Econ · Languages · Projects";
  return "Study";
}

export type BlockSource = "Schedulina" | "Inboxia" | "TOPIK" | "College" | "IEO";

export function blockSource(block: { source: string; summary: string }): BlockSource {
  if (block.source === "inboxia" || /fellowship/i.test(block.summary)) return "Inboxia";
  if (block.source === "topik" || /korean|topik/i.test(block.summary)) return "TOPIK";
  if (/\bIEO\b/i.test(block.summary) || block.source === "ieo") return "IEO";
  if (block.source === "college" || /college suggestion|cas teaching|math|sat|paper:|schoolfind|substack|econ|abstract:/i.test(block.summary)) return "College";
  return "Schedulina";
}

export function sourceLetter(source: BlockSource): "S" | "I" | "T" | "C" | "E" {
  if (source === "Schedulina") return "S";
  if (source === "Inboxia") return "I";
  if (source === "TOPIK") return "T";
  if (source === "IEO") return "E";
  return "C";
}

export function toneClass(colorId: string | null, summary: string): string {
  if (isExam(summary) || colorId === "11") return "tone-exam";
  if (isRest(summary) || !colorId) return "tone-rest";
  if (colorId === "4") return "tone-flamingo";
  if (colorId === "6") return "tone-tangerine";
  if (colorId === "8") return "tone-graphite";
  return "tone-rest";
}

export function lighterReplacement(subject: string | null): { summary: string; description: string; colorId: string } {
  if (subject === "math" || subject === "physics" || subject === "cs") {
    return {
      summary: "Korean: TOPIK vocab and grammar",
      description: "Lighter swap while energy is low. Keep the heavy subject for a fresher slot if a test is not inside the next 7 days.",
      colorId: "8",
    };
  }
  return {
    summary: "Rest: Breather",
    description: "Short rest. No new study in this slot.",
    colorId: "",
  };
}
