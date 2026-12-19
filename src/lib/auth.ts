import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";
import type { Scope } from "./types";

export async function requireViewer(request: Request): Promise<VerifiedIdentity | Response> {
  return requireIdentity(request);
}

export function scopeOf(identity: VerifiedIdentity): Scope {
  return { sub: identity.sub, stage: identity.stage };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function bad(message: string, status = 400): Response {
  return json({ error: message }, status);
}
