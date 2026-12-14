"use client";

import type { Asset, Card, ChatMessage, ChatReply, ImportResult, Prospect, ProspectDetail, ProspectOp, Tenant, TenantData } from "./types";

/** The console's browser client. Every call goes to `/api/agent/*`, which checks the session. */

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function req<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(`/api/agent${path}`, {
      ...rest,
      headers: json !== undefined ? { "content-type": "application/json" } : undefined,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "You seem to be offline. Check your connection and try again.");
  }
  if (res.status === 401 && path !== "/session") {
    window.location.assign("/signin");
    throw new ApiError(401, "Your session has ended.");
  }
  const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? "Something went wrong. Try again.");
  return body as T;
}

export type TenantState = { data: TenantData; prospects: Prospect[]; cards: Card[]; instructions: string | null };

export const agentApi = {
  signIn: (email: string, password: string) => req<{ ok: true }>("/session", { method: "POST", json: { email, password } }),
  signOut: () => req<{ ok: true }>("/session", { method: "DELETE" }),
  tenants: () => req<Tenant[]>("/tenants"),
  createTenant: (name: string, website: string) => req<Tenant>("/tenants", { method: "POST", json: { name, website } }),
  history: (tid: string) => req<ChatMessage[]>(`/tenants/${tid}/chat`),
  chat: (tid: string, message: string) => req<ChatReply>(`/tenants/${tid}/chat`, { method: "POST", json: { message } }),
  state: (tid: string) => req<TenantState>(`/tenants/${tid}/state`),
  prospect: (pid: string) => req<ProspectDetail>(`/prospects/${pid}`),
  op: (pid: string, op: ProspectOp) => req<{ ok: true }>(`/prospects/${pid}/op`, { method: "POST", json: { op } }),
  importProspects: (tid: string, file: File, objective: string) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("objective", objective);
    return req<ImportResult>(`/tenants/${tid}/prospects`, { method: "POST", body: fd });
  },
  uploadAsset: (tid: string, file: File, requestId: string | null) => {
    const fd = new FormData();
    fd.append("file", file);
    if (requestId) fd.append("request_id", requestId);
    return req<Asset>(`/tenants/${tid}/assets`, { method: "POST", body: fd });
  },
};
