import "server-only";
import type {
  Asset,
  Audience,
  AudienceDetail,
  Card,
  ChatMessage,
  ChatReply,
  ImportResult,
  LaunchInput,
  LaunchResult,
  NewAudience,
  Prospect,
  ProspectDetail,
  ProspectOp,
  Tenant,
  TenantData,
} from "./types";
import { DemoBackend } from "./demo";
import { AudienceBook, DEFAULT_OBJECTIVE, toCsv, type StoredAudience } from "./audiences";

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
  uploadAsset(tid: string, file: File, requestId: string | null): Promise<Asset>;
  /** Standing outreach instructions, where the backend exposes them (the live API does not). */
  instructions(tid: string): Promise<string | null>;
  /** Named uploads of people. Saving one contacts nobody; `launch` turns its people into prospects. */
  audiences(tid: string): Promise<Audience[]>;
  audience(tid: string, aid: string): Promise<AudienceDetail>;
  createAudience(tid: string, input: NewAudience): Promise<Audience>;
  renameAudience(tid: string, aid: string, name: string): Promise<Audience>;
  deleteAudience(tid: string, aid: string): Promise<{ ok: true }>;
  /** With `dryRun`, only counts who would enter outreach. */
  launch(tid: string, input: LaunchInput, dryRun?: boolean): Promise<LaunchResult>;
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
  private rawProspects(tid: string) {
    return this.call<Prospect[]>(`/api/tenants/${tid}/prospects`);
  }
  async prospects(tid: string) {
    return liveBook().tag(tid, await this.rawProspects(tid));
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
  private importProspects(tid: string, file: File, objective: string) {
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

  /*
   * Audiences in live mode. gtm-agent has no audiences table yet, so the console keeps them in
   * this server's memory and hands the people to the agent on launch, as a CSV to its prospect
   * import (where they persist). Until gtm-agent stores audiences, a restart forgets the lists —
   * never the people already launched. The Audiences tab says so.
   */
  async audiences(tid: string) {
    const ps = await this.rawProspects(tid);
    return liveBook()
      .all(tid)
      .map((a) => liveBook().summary(a, ps))
      .reverse();
  }
  async audience(tid: string, aid: string) {
    return liveBook().detail(liveBook().find(tid, aid), await this.rawProspects(tid));
  }
  async createAudience(tid: string, input: NewAudience) {
    const a: StoredAudience = { id: `au_${crypto.randomUUID().slice(0, 12)}`, name: input.name, filename: input.filename, created_at: new Date().toISOString(), columns: input.columns, people: input.people, launches: [] };
    liveBook().add(tid, a);
    return liveBook().summary(a, await this.rawProspects(tid));
  }
  async renameAudience(tid: string, aid: string, name: string) {
    return liveBook().summary(liveBook().rename(tid, aid, name), await this.rawProspects(tid));
  }
  async deleteAudience(tid: string, aid: string) {
    liveBook().remove(tid, aid);
    return { ok: true as const };
  }
  async launch(tid: string, input: LaunchInput, dryRun = false): Promise<LaunchResult> {
    const [data, ps] = await Promise.all([this.data(tid), this.rawProspects(tid)]);
    const strat = data.strategies.find((s) => s.id === input.strategy_id);
    if (!strat) throw new BackendError(422, "Choose a strategy to launch.");
    if (!input.audience_ids.length) throw new BackendError(422, "Choose at least one audience.");
    const plan = liveBook().plan(tid, input.audience_ids, ps);
    const objective = input.objective.trim() || DEFAULT_OBJECTIVE;
    let enrolled = plan.fresh.length;
    let already = plan.already;
    if (!dryRun) {
      if (plan.fresh.length) {
        const csv = toCsv(plan.fresh.map((f) => f.person));
        // the strategy rides in the objective: the agent works each prospect toward it
        const r = await this.importProspects(tid, new File([csv], "audience.csv", { type: "text/csv" }), `${objective} (strategy: ${strat.name})`);
        enrolled = r.added;
        already += r.duplicates;
      }
      liveBook().record(tid, plan, { strategy_id: strat.id, strategy_name: strat.name, objective, at: new Date().toISOString() }, () => `ln_${crypto.randomUUID().slice(0, 12)}`);
    }
    return { strategy_name: strat.name, enrolled, already, people: plan.people };
  }
}

// Survives hot reloads in dev; one per server instance in production (see the note above).
const g = globalThis as { __fpAudienceBook?: AudienceBook };
const liveBook = () => (g.__fpAudienceBook ??= new AudienceBook());

let cached: AgentBackend | null = null;
export function getBackend(): AgentBackend {
  const url = process.env.GTM_AGENT_URL?.trim();
  if (url) return (cached && cached.mode === "live" ? cached : (cached = new HttpBackend(url, process.env.GTM_AGENT_PASSWORD)));
  return (cached && cached.mode === "demo" ? cached : (cached = DemoBackend.shared()));
}
