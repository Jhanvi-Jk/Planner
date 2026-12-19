import { clearGoogle, getGoogle, insertBlock, listBlocks, saveGoogle, updateBlock } from "./repo";
import type { Block, Scope } from "./types";

const CAL_SCOPE = "https://www.googleapis.com/auth/calendar";

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function callbackFromOrigin(origin: string): string {
  return `${origin.replace(/\/$/, "")}/api/google/callback`;
}

export async function googleStatus(scope: Scope) {
  const row = await getGoogle(scope);
  const connected = Boolean(row?.refresh_token || row?.access_token);
  return {
    configured: googleConfigured(),
    connected,
    email: row?.calendar_email ? String(row.calendar_email) : null,
    mode: connected ? "google" : "local",
  };
}

export async function beginGoogleAuth(scope: Scope, origin: string): Promise<string> {
  if (!googleConfigured()) throw new Error("Google Calendar credentials are not configured yet.");
  const state = crypto.randomUUID();
  const redirect = callbackFromOrigin(origin);
  await saveGoogle(scope, { oauthState: state, oauthRedirect: redirect });
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirect,
    response_type: "code",
    scope: CAL_SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function finishGoogleAuth(scope: Scope, code: string, state: string) {
  const row = await getGoogle(scope);
  if (!row || row.oauth_state !== state) throw new Error("Google sign-in state did not match. Try connecting again.");
  const redirect = String(row.oauth_redirect ?? "");
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
    redirect_uri: redirect,
    grant_type: "authorization_code",
  });
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) throw new Error("Google did not accept the calendar connection.");
  const token = (await tokenRes.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
  const expiry = new Date(Date.now() + (token.expires_in ?? 3500) * 1000).toISOString();
  await saveGoogle(scope, {
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? (row.refresh_token ? String(row.refresh_token) : null),
    expiry,
    oauthState: null,
  });
  await pullGoogle(scope);
}

async function accessToken(scope: Scope): Promise<string | null> {
  const row = await getGoogle(scope);
  if (!row?.access_token && !row?.refresh_token) return null;
  const expiry = row.expiry ? new Date(String(row.expiry)).getTime() : 0;
  if (row.access_token && expiry > Date.now() + 60_000) return String(row.access_token);
  if (!row.refresh_token || !googleConfigured()) return row.access_token ? String(row.access_token) : null;
  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
    refresh_token: String(row.refresh_token),
    grant_type: "refresh_token",
  });
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) return null;
  const token = (await tokenRes.json()) as { access_token: string; expires_in?: number };
  await saveGoogle(scope, {
    accessToken: token.access_token,
    expiry: new Date(Date.now() + (token.expires_in ?? 3500) * 1000).toISOString(),
  });
  return token.access_token;
}

function eventBody(block: Block) {
  return {
    summary: block.summary,
    description: block.description,
    colorId: block.colorId ?? undefined,
    start: { dateTime: block.start, timeZone: "Asia/Kolkata" },
    end: { dateTime: block.end, timeZone: "Asia/Kolkata" },
  };
}

export async function pushBlock(scope: Scope, block: Block): Promise<Block> {
  const token = await accessToken(scope);
  if (!token) return block;
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  if (block.googleEventId) {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(block.googleEventId)}`,
      { method: "PATCH", headers, body: JSON.stringify(eventBody(block)) },
    );
    if (!res.ok) throw new Error("Google Calendar rejected the update.");
    return block;
  }
  const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
    method: "POST",
    headers,
    body: JSON.stringify(eventBody(block)),
  });
  if (!res.ok) throw new Error("Google Calendar rejected the new event.");
  const created = (await res.json()) as { id: string };
  const next = { ...block, googleEventId: created.id };
  await updateBlock(scope, next);
  return next;
}

export async function deleteGoogleEvent(scope: Scope, block: Block) {
  const token = await accessToken(scope);
  if (!token || !block.googleEventId) return;
  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(block.googleEventId)}`,
    { method: "DELETE", headers: { authorization: `Bearer ${token}` } },
  );
}

export async function pushAll(scope: Scope) {
  const token = await accessToken(scope);
  if (!token) return { pushed: 0 };
  const blocks = await listBlocks(scope);
  let pushed = 0;
  for (const block of blocks) {
    await pushBlock(scope, block);
    pushed += 1;
  }
  return { pushed };
}

export async function pullGoogle(scope: Scope) {
  const token = await accessToken(scope);
  if (!token) return { pulled: 0 };
  const timeMin = new Date("2026-12-01T00:00:00+05:30").toISOString();
  const timeMax = new Date("2027-04-01T00:00:00+05:30").toISOString();
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("timeMin", timeMin);
  url.searchParams.set("timeMax", timeMax);
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("orderBy", "startTime");
  url.searchParams.set("timeZone", "Asia/Kolkata");
  url.searchParams.set("maxResults", "2500");
  const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Could not read Google Calendar.");
  const data = (await res.json()) as {
    items?: {
      id: string;
      summary?: string;
      description?: string;
      colorId?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }[];
  };
  const local = await listBlocks(scope);
  const byGoogle = new Map(local.filter((b) => b.googleEventId).map((b) => [b.googleEventId, b]));
  let pulled = 0;
  for (const item of data.items ?? []) {
    const start = item.start?.dateTime ?? (item.start?.date ? `${item.start.date}T07:00:00+05:30` : null);
    const end = item.end?.dateTime ?? (item.end?.date ? `${item.end.date}T08:00:00+05:30` : null);
    if (!start || !end) continue;
    const existing = byGoogle.get(item.id);
    const summary = item.summary ?? "(untitled)";
    if (existing) {
      await updateBlock(scope, {
        ...existing,
        summary,
        description: item.description ?? "",
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        colorId: item.colorId ?? null,
      });
    } else {
      await insertBlock(scope, {
        id: `g_${item.id.slice(0, 24)}`,
        googleEventId: item.id,
        summary,
        description: item.description ?? "",
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        colorId: item.colorId ?? null,
        pinned: summary.toUpperCase().startsWith("EXAM:") || /tuition/i.test(summary) || summary === "Jhanvi",
        completed: false,
        source: "google",
        commitmentId: null,
      });
    }
    pulled += 1;
  }
  const profile = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary", {
    headers: { authorization: `Bearer ${token}` },
  });
  if (profile.ok) {
    const cal = (await profile.json()) as { id?: string };
    await saveGoogle(scope, { calendarEmail: cal.id ?? "primary" });
  }
  return { pulled };
}

export async function disconnectGoogle(scope: Scope) {
  await clearGoogle(scope);
}
