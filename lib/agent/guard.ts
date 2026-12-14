import "server-only";
import { NextResponse } from "next/server";
import { consoleUser } from "./session";
import { getBackend, type AgentBackend } from "./backend";

/** 4 MB: Vercel rejects larger request bodies before our code runs. */
export const MAX_UPLOAD = 4 * 1024 * 1024;

export const fail = (status: number, message: string) => NextResponse.json({ error: { message } }, { status, headers: { "cache-control": "no-store" } });
export const ok = (body: unknown) => NextResponse.json(body, { headers: { "cache-control": "no-store" } });

/**
 * Every `/api/agent/*` handler runs through this: no console session → 401, otherwise the backend
 * (live proxy or demo) is handed over and any error becomes `{ error: { message } }` with the
 * backend's status (404 for an unknown company, 502 when the agent server is unreachable).
 */
export async function withConsole(fn: (b: AgentBackend) => Promise<Response>): Promise<Response> {
  if (!(await consoleUser())) return fail(401, "Your session has ended. Sign in again.");
  try {
    return await fn(getBackend());
  } catch (e) {
    const status = typeof (e as { status?: unknown }).status === "number" ? (e as { status: number }).status : 500;
    const message = e instanceof Error && e.message ? e.message : "Something went wrong.";
    if (status >= 500) console.error("[agent]", e);
    return fail(status, message);
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const j = await req.json();
    return j && typeof j === "object" ? (j as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function uploadedFile(fd: FormData): File | string {
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return "Choose a file to upload.";
  if (f.size > MAX_UPLOAD) return "That file is over 4 MB.";
  return f;
}
