/**
 * Turns the agent's raw tool trace (`{tool, args, result}` from gtm-agent's agent.run) into what a
 * person reads: "Read 11 pages on ledgerline.example", "Saved 2 ICPs". Also derives the artifacts a
 * turn produced, so the chat can link straight to them. Pure and import-free (tests/agentSteps).
 */

import type { ToolCall } from "./types.ts";

export type StepKind = "search" | "web" | "enrich" | "read" | "save" | "remove" | "outreach" | "metric" | "other";
export type Step = { kind: StepKind; label: string; detail: string | null; error: boolean };
export type View = "plan" | "strategy" | "audiences" | "outreach" | "assets";
/** `section` names the block in that view to scroll to and highlight (`data-sec` in the panel). */
export type Artifact = { view: View; label: string; section: string };

const TABLES: Record<string, [string, string, View, string]> = {
  company_profiles: ["company profile", "company profiles", "strategy", "company"],
  competitors: ["competitor", "competitors", "strategy", "competitors"],
  knowledge: ["note", "notes", "strategy", "knowledge"],
  icps: ["ICP", "ICPs", "strategy", "icp"],
  personas: ["persona", "personas", "strategy", "icp"],
  strategies: ["strategy", "strategies", "strategy", "strategy"],
  asset_requests: ["asset request", "asset requests", "assets", "requests"],
  assets: ["asset", "assets", "assets", "uploaded"],
};

const table = (t: unknown) => (typeof t === "string" ? TABLES[t] : undefined);
const plural = (n: number, t: [string, string, View, string] | undefined, raw: unknown) =>
  t ? (n === 1 ? t[0] : t[1]) : String(raw ?? "rows");

function host(url: unknown): string | null {
  if (typeof url !== "string") return null;
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function clip(s: unknown, n = 80): string | null {
  if (typeof s !== "string" || !s.trim()) return null;
  const t = s.trim().replace(/\s+/g, " ");
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

function failed(result: unknown): boolean {
  if (typeof result !== "string") return false;
  const r = result.trimStart();
  if (!r.startsWith("{")) return false;
  try {
    const o = JSON.parse(r) as Record<string, unknown>;
    return typeof o === "object" && o !== null && "error" in o && Object.keys(o).length <= 2;
  } catch {
    return r.startsWith('{"error"');
  }
}

function firstName(rows: unknown): string | null {
  if (!Array.isArray(rows) || !rows.length) return null;
  const r = rows[0] as Record<string, unknown>;
  return clip(r?.name ?? r?.topic ?? r?.title, 60);
}

export function describeStep(call: ToolCall): Step {
  const a = call.args ?? {};
  const error = failed(call.result);
  const s = (kind: StepKind, label: string, detail: string | null = null): Step => ({ kind, label, detail, error });
  switch (call.tool) {
    case "web_search":
      return s("search", "Searched the web", clip(a.query));
    case "read_webpages": {
      const urls = Array.isArray(a.urls) ? a.urls : [];
      const sub = typeof a.subpages === "number" && a.subpages > 0 ? a.subpages : 0;
      const where = host(urls[0]);
      const n = urls.length + sub;
      return s("web", `Read ${n} ${n === 1 ? "page" : "pages"}${where ? ` on ${where}` : ""}`, sub ? `including ${sub} linked pages` : null);
    }
    case "apollo_enrich_company":
      return s("enrich", `Looked up ${host(a.domain) ?? "the company"}`, "firmographics and tech stack");
    case "db_select":
      return s("read", `Checked ${plural(2, table(a.table), a.table)}`);
    case "db_insert": {
      const rows = Array.isArray(a.rows) ? a.rows : [];
      const t = table(a.table);
      return s("save", `Saved ${rows.length > 1 ? `${rows.length} ` : ""}${plural(rows.length || 1, t, a.table)}`, firstName(rows));
    }
    case "db_update": {
      const v = (a.values ?? {}) as Record<string, unknown>;
      return s("save", `Updated the ${plural(1, table(a.table), a.table)}`, clip(v.name ?? Object.keys(v).map((k) => k.replace(/_/g, " ")).join(", "), 60));
    }
    case "db_delete":
      return s("remove", `Removed a ${plural(1, table(a.table), a.table)}`);
    case "list_outreach":
      return s("outreach", "Reviewed live outreach");
    case "set_outreach_instructions":
      return s("outreach", "Updated the standing instructions", clip(a.instructions));
    case "update_outreach": {
      const ids = Array.isArray(a.prospect_ids) ? a.prospect_ids.length : 0;
      return s("outreach", `Updated ${ids} ${ids === 1 ? "prospect" : "prospects"}`, clip(a.instruction ?? a.status ?? (a.paused ? "paused" : null)));
    }
    case "list_audiences":
      return s("read", "Checked the audiences");
    case "launch_audience": {
      const n = typeof a.enrolled === "number" ? a.enrolled : 0;
      return s("outreach", `Launched “${clip(a.strategy, 40) ?? "the strategy"}” on ${clip(a.audience, 40) ?? "an audience"}`, `${n} ${n === 1 ? "person" : "people"} entered outreach${typeof a.already === "number" && a.already ? `, ${a.already} already in it` : ""}`);
    }
    case "add_dashboard_card":
      return s("metric", `Added the metric “${clip(a.title, 40) ?? "card"}”`, clip(a.explanation));
    case "list_dashboard_cards":
      return s("metric", "Checked the dashboard metrics");
    case "remove_dashboard_card":
      return s("metric", "Removed a dashboard metric");
    default:
      return s("other", call.tool.replace(/_/g, " "));
  }
}

/** What a turn created or changed, grouped for the links under a reply ("2 ICPs", "Strategy updated"). */
export function artifactsOf(tools: ToolCall[] | null | undefined): Artifact[] {
  type Acc = { view: View; section: string; added: number; label: (added: number) => string };
  const acc = new Map<string, Acc>();
  const bump = (key: string, view: View, section: string, label: Acc["label"], added: number) => {
    const cur = acc.get(key) ?? { view, section, added: 0, label };
    cur.added += added;
    acc.set(key, cur);
  };
  for (const c of tools ?? []) {
    if (failed(c.result)) continue;
    const a = c.args ?? {};
    if (c.tool === "db_insert" || c.tool === "db_update") {
      const t = table(a.table);
      if (!t) continue;
      const added = c.tool === "db_insert" ? (Array.isArray(a.rows) ? a.rows.length : 1) : 0;
      bump(String(a.table), t[2], t[3], (n) => (n > 0 ? `${n} ${n === 1 ? t[0] : t[1]}` : `${t[0][0].toUpperCase()}${t[0].slice(1)} updated`), added);
    } else if (c.tool === "set_outreach_instructions") {
      bump("rules", "outreach", "rules", () => "Rules updated", 0);
    } else if (c.tool === "update_outreach") {
      bump("outreach", "outreach", "prospects", () => "Outreach updated", 0);
    } else if (c.tool === "launch_audience") {
      const n = typeof a.enrolled === "number" ? a.enrolled : 0;
      bump("launch", "outreach", "prospects", () => (n ? `${n} new in outreach` : "Outreach checked"), 0);
    } else if (c.tool === "add_dashboard_card") {
      bump("cards", "plan", "metrics", (n) => `${n} new ${n === 1 ? "metric" : "metrics"}`, 1);
    }
  }
  return [...acc.values()].map((x) => ({ view: x.view, label: x.label(x.added), section: x.section }));
}

/** Plain-text reply → blocks. The agent replies without markdown, but often in lines and "- " lists. */
export type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };
export function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r/g, "").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let list: string[] | null = null;
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ type: "p", text: para.join(" ") });
      para = [];
    };
    for (const l of lines) {
      const m = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(l);
      if (m) {
        flush();
        (list ??= []).push(m[1]);
      } else {
        if (list) {
          blocks.push({ type: "ul", items: list });
          list = null;
        }
        para.push(l);
      }
    }
    if (list) blocks.push({ type: "ul", items: list });
    flush();
  }
  return blocks;
}
