export function safeHttpUrl(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function redactMeetingSecrets(text: string): string {
  return text
    .replace(/https?:\/\/\S*zoom\.us\S*/gi, "[Zoom link in email]")
    .replace(/\b(passcode|password|pwd)\s*[:\-]?\s*\S+/gi, "Zoom link & passcode in email");
}
