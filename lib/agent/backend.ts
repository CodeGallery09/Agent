import "server-only";
import type {
  Asset,
  Card,
  ChatMessage,
  ChatReply,
  ImportResult,
  Prospect,
  ProspectDetail,
  ProspectOp,
  Tenant,
  TenantData,
} from "./types";
import { DemoBackend } from "./demo";

/**
 * The console's one seam to the agent. Route handlers under `/api/agent/*` only talk to this.
 *
 * - **Live** when `GTM_AGENT_URL` is set: every call is proxied to the gtm-agent FastAPI server
 *   (github.com/hatimanees/gtm-agent), with `GTM_AGENT_PASSWORD` sent as HTTP Basic auth (that
 *   server's `APP_PASSWORD`; any username).
 * - **Demo** otherwise: an in-memory sample workspace with a scripted agent (`demo.ts`), so the
 *   console runs anywhere. The UI says "Demo mode" whenever this is the one answering.
 */
export interface AgentBackend {
  readonly mode: "live" | "demo";
  readonly host: string | null;
  tenants(): Promise<Tenant[]>;
  createTenant(name: string, website: string | null): Promise<Tenant>;
  history(tid: string): Promise<ChatMessage[]>;
  chat(tid: string, message: string): Promise<ChatReply>;
  data(tid: string): Promise<TenantData>;
  prospects(tid: string): Promise<Prospect[]>;
  cards(tid: string): Promise<Card[]>;
  prospect(pid: string): Promise<ProspectDetail>;
  op(pid: string, op: ProspectOp): Promise<{ ok: true }>;
  importProspects(tid: string, file: File, objective: string): Promise<ImportResult>;
  uploadAsset(tid: string, file: File, requestId: string | null): Promise<Asset>;
  /** Standing outreach instructions, where the backend exposes them (the live API does not). */
  instructions(tid: string): Promise<string | null>;
}

export class BackendError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

class HttpBackend implements AgentBackend {
  readonly mode = "live" as const;
  readonly host: string;
  private base: string;
  private auth: string | null;

  constructor(url: string, password: string | undefined) {
    this.base = url.replace(/\/+$/, "");
    this.host = new URL(this.base).host;
    this.auth = password ? `Basic ${Buffer.from(`console:${password}`).toString("base64")}` : null;
  }

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (this.auth) headers.set("authorization", this.auth);
    if (init.body && typeof init.body === "string") headers.set("content-type", "application/json");
    let res: Response;
    try {
      res = await fetch(`${this.base}${path}`, { ...init, headers, cache: "no-store" });
    } catch {
      throw new BackendError(502, `The agent at ${this.host} could not be reached.`);
    }
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const j = (await res.json()) as { detail?: unknown };
        if (typeof j.detail === "string") detail = j.detail;
      } catch {
        /* not JSON */
      }
      throw new BackendError(res.status === 401 ? 502 : res.status, res.status === 401 ? "The agent refused the password (GTM_AGENT_PASSWORD)." : detail);
    }
    return (await res.json()) as T;
  }

  tenants() {
    return this.call<Tenant[]>("/api/tenants");
  }
  createTenant(name: string, website: string | null) {
    return this.call<Tenant>("/api/tenants", { method: "POST", body: JSON.stringify({ name, website }) });
  }
  history(tid: string) {
    return this.call<ChatMessage[]>(`/api/tenants/${tid}/chat`);
  }
  chat(tid: string, message: string) {
    return this.call<ChatReply>(`/api/tenants/${tid}/chat`, { method: "POST", body: JSON.stringify({ message }) });
  }
  data(tid: string) {
    return this.call<TenantData>(`/api/tenants/${tid}/data`);
  }
  prospects(tid: string) {
    return this.call<Prospect[]>(`/api/tenants/${tid}/prospects`);
  }
  cards(tid: string) {
    return this.call<Card[]>(`/api/tenants/${tid}/cards`);
  }
  prospect(pid: string) {
    return this.call<ProspectDetail>(`/api/prospects/${pid}`);
  }
  op(pid: string, op: ProspectOp) {
    return this.call<{ ok: true }>(`/api/prospects/${pid}/op`, { method: "POST", body: JSON.stringify({ op }) });
  }
  importProspects(tid: string, file: File, objective: string) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("objective", objective);
    return this.call<ImportResult>(`/api/tenants/${tid}/prospects`, { method: "POST", body: fd });
  }
  uploadAsset(tid: string, file: File, requestId: string | null) {
    const fd = new FormData();
    fd.append("file", file);
    if (requestId) fd.append("request_id", requestId);
    return this.call<Asset>(`/api/tenants/${tid}/assets`, { method: "POST", body: fd });
  }
  async instructions() {
    return null;
  }
}

let cached: AgentBackend | null = null;
export function getBackend(): AgentBackend {
  const url = process.env.GTM_AGENT_URL?.trim();
  if (url) return (cached && cached.mode === "live" ? cached : (cached = new HttpBackend(url, process.env.GTM_AGENT_PASSWORD)));
  return (cached && cached.mode === "demo" ? cached : (cached = DemoBackend.shared()));
}
