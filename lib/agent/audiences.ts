/**
 * Audiences: named batches of people from a spreadsheet, and the rules for turning them into
 * outreach. Pure and import-free (only types), so both backends, the route handlers and
 * `tests/agentAudiences.test.mjs` share one implementation.
 *
 * - A sheet is read on the server (`lib/audiences/parseFile.ts`) into headers + rows; here a
 *   mapping (field → column index) turns rows into people.
 * - A person is reachable with a valid email or a LinkedIn `/in/` profile URL — the same test the
 *   gtm-agent import applies, so counts shown here are what the agent will accept.
 * - People are matched across audiences and prospects on email and on LinkedIn handle.
 * - Launching never contacts anyone twice: a person who is already a prospect is left alone.
 */

import type {
  Audience,
  AudienceDetail,
  AudienceField,
  AudienceLaunch,
  AudienceMapping,
  AudiencePerson,
  AudiencePreview,
  Prospect,
} from "./types.ts";

/** What outreach aims for when a launch does not say. */
export const DEFAULT_OBJECTIVE = "Book a 20-minute intro call";

export const FIELDS: { key: AudienceField; label: string }[] = [
  { key: "name", label: "Full name" },
  { key: "first_name", label: "First name" },
  { key: "last_name", label: "Last name" },
  { key: "company", label: "Company" },
  { key: "title", label: "Job title" },
  { key: "email", label: "Email" },
  { key: "linkedin_url", label: "LinkedIn URL" },
];

/** Header spellings per field, after lower-casing and collapsing punctuation to spaces. */
const ALIASES: Record<AudienceField, string[]> = {
  name: ["name", "full name", "contact name", "contact", "prospect", "person"],
  first_name: ["first name", "firstname", "first", "given name"],
  last_name: ["last name", "lastname", "surname", "last", "family name"],
  company: ["company", "company name", "organization", "organisation", "account", "account name", "employer"],
  title: ["title", "job title", "designation", "position", "role", "headline"],
  email: ["email", "email address", "work email", "e mail", "mail", "business email"],
  linkedin_url: ["linkedin", "linkedin url", "linkedin profile", "linkedin profile url", "profile url", "li url", "linkedin link"],
};

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A first guess from header text. Exact alias first, then "contains" (e.g. "Work Email (primary)"). */
export function suggestMapping(headers: string[]): AudienceMapping {
  const m: AudienceMapping = {};
  const taken = new Set<number>();
  const keys = Object.keys(ALIASES) as AudienceField[];
  for (const pass of ["exact", "contains"] as const) {
    for (const key of keys) {
      if (m[key] !== undefined) continue;
      const i = headers.findIndex((h, idx) => {
        if (taken.has(idx)) return false;
        const n = norm(h);
        if (!n) return false;
        return pass === "exact" ? ALIASES[key].includes(n) : ALIASES[key].some((a) => a.length > 3 && n.includes(a));
      });
      if (i >= 0) {
        m[key] = i;
        taken.add(i);
      }
    }
  }
  return m;
}

export function cleanEmail(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().toLowerCase().replace(/^mailto:/, "");
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? v : null;
}

/** The `/in/` handle of a LinkedIn profile URL, lower-cased, or null if it is not one. */
export function linkedInHandle(raw: string | null | undefined): string | null {
  const m = /linkedin\.[a-z.]+\/in\/([^/?#\s]+)/i.exec(raw ?? "");
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return m[1].toLowerCase();
  }
}

/** A LinkedIn profile URL in canonical form, keeping the host (the demo uses linkedin.example). */
export function cleanLinkedIn(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  const handle = linkedInHandle(v);
  if (!handle) return null;
  const host = /linkedin\.[a-z.]+/i.exec(v)![0].toLowerCase();
  return `https://${host === "linkedin.com" ? "www.linkedin.com" : host}/in/${handle}`;
}

/** The keys a person is matched on: email and LinkedIn handle. */
export function keysOf(p: { email: string | null; linkedin_url: string | null }): string[] {
  const k: string[] = [];
  const e = cleanEmail(p.email);
  if (e) k.push(`e:${e}`);
  const l = linkedInHandle(p.linkedin_url);
  if (l) k.push(`l:${l}`);
  return k;
}

const cell = (row: string[], i: number | undefined) => (i === undefined || i < 0 ? "" : (row[i] ?? "").trim());

/** Rows → people. Only reachable people are kept; within-file repeats are merged into the first. */
export function toPeople(headers: string[], rows: string[][], mapping: AudienceMapping) {
  const people: AudiencePerson[] = [];
  const seen = new Map<string, number>();
  let noRoute = 0;
  let dupes = 0;
  const mapped = new Set(Object.values(mapping).filter((v): v is number => typeof v === "number"));
  for (const row of rows) {
    if (!row.some((c) => c && c.trim())) continue;
    const email = cleanEmail(cell(row, mapping.email));
    const linkedin_url = cleanLinkedIn(cell(row, mapping.linkedin_url));
    if (!email && !linkedin_url) {
      noRoute++;
      continue;
    }
    const full = cell(row, mapping.name) || [cell(row, mapping.first_name), cell(row, mapping.last_name)].filter(Boolean).join(" ");
    const extra: Record<string, string> = {};
    headers.forEach((h, i) => {
      const v = cell(row, i);
      if (!mapped.has(i) && v && h.trim()) extra[h.trim()] = v;
    });
    const p: AudiencePerson = {
      name: full || null,
      company: cell(row, mapping.company) || null,
      title: cell(row, mapping.title) || null,
      email,
      linkedin_url,
      ...(Object.keys(extra).length ? { extra } : {}),
    };
    const keys = keysOf(p);
    const hit = keys.map((k) => seen.get(k)).find((x) => x !== undefined);
    if (hit !== undefined) {
      dupes++;
      const first = people[hit];
      // the first row wins; it only gains what it lacked
      for (const f of ["name", "company", "title", "email", "linkedin_url"] as const) if (!first[f] && p[f]) first[f] = p[f];
      for (const k of keysOf(first)) seen.set(k, hit);
      continue;
    }
    people.push(p);
    for (const k of keys) seen.set(k, people.length - 1);
  }
  return { people, noRoute, dupes };
}

/** "q1-cfo_list (final).xlsx" → "Q1 cfo list (final)". */
export function suggestName(filename: string): string {
  const base = filename.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base[0].toUpperCase() + base.slice(1) : "New audience";
}

export function preview(filename: string, headers: string[], rows: string[][], mapping: AudienceMapping, prospects: Prospect[]): AudiencePreview {
  const { people, noRoute, dupes } = toPeople(headers, rows, mapping);
  const known = keySet(prospects);
  return {
    filename,
    headers,
    mapping,
    rows: rows.filter((r) => r.some((c) => c && c.trim())).length,
    reachable: people.length,
    noRoute,
    dupes,
    inOutreach: people.filter((p) => keysOf(p).some((k) => known.has(k))).length,
    sample: people.slice(0, 5),
    suggestedName: suggestName(filename),
  };
}

function keySet(ps: { email: string | null; linkedin_url: string | null }[]): Set<string> {
  const s = new Set<string>();
  for (const p of ps) for (const k of keysOf(p)) s.add(k);
  return s;
}

/** Validates a mapping from the browser against the sheet width. */
export function readMapping(raw: unknown, width: number): AudienceMapping | null {
  if (!raw || typeof raw !== "object") return null;
  const out: AudienceMapping = {};
  for (const f of FIELDS) {
    const v = (raw as Record<string, unknown>)[f.key];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < width) out[f.key] = v;
  }
  return out;
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** People → the CSV the gtm-agent import reads (its header aliases), extra columns kept as data. */
export function toCsv(people: AudiencePerson[]): string {
  const extras = [...new Set(people.flatMap((p) => Object.keys(p.extra ?? {})))].filter(
    (h) => !["name", "company", "title", "email", "linkedin url", "linkedin_url", "objective", "goal"].includes(norm(h)),
  );
  const head = ["name", "company", "title", "email", "linkedin_url", ...extras];
  const lines = people.map((p) => [p.name ?? "", p.company ?? "", p.title ?? "", p.email ?? "", p.linkedin_url ?? "", ...extras.map((h) => p.extra?.[h] ?? "")].map(csvCell).join(","));
  return [head.map(csvCell).join(","), ...lines].join("\n");
}

/** The objective last launched with this strategy, on any audience: launches of one plan share a goal. */
export function objectiveFor(audiences: { launches: AudienceLaunch[] }[], strategyId: string | null): string {
  const ls = audiences.flatMap((a) => a.launches).filter((l) => l.strategy_id === strategyId);
  ls.sort((a, b) => a.at.localeCompare(b.at));
  return ls[ls.length - 1]?.objective ?? DEFAULT_OBJECTIVE;
}

/* ------------------------------------------------------------------ the book */

export type StoredAudience = {
  id: string;
  name: string;
  filename: string | null;
  created_at: string;
  columns: string[];
  people: AudiencePerson[];
  launches: AudienceLaunch[];
  sample?: boolean;
};

export type LaunchPlan = {
  /** People to enrol, each once, with the audience they were taken from. */
  fresh: { person: AudiencePerson; audienceId: string }[];
  /** Per audience: how many of its people enter now, and how many are already prospects. */
  per: Map<string, { enrolled: number; already: number }>;
  already: number;
  people: number;
};

const ACTIVE_STATUSES = new Set(["new", "active", "engaged", "meeting"]);

/** A tenant's audiences, held by whichever backend owns them. */
export class AudienceBook {
  private by = new Map<string, StoredAudience[]>();

  all(tid: string): StoredAudience[] {
    return this.by.get(tid) ?? [];
  }

  find(tid: string, aid: string): StoredAudience {
    const a = this.all(tid).find((x) => x.id === aid);
    if (!a) throw Object.assign(new Error("That audience no longer exists."), { status: 404 });
    return a;
  }

  add(tid: string, a: StoredAudience): StoredAudience {
    const taken = this.all(tid).find((x) => x.name.trim().toLowerCase() === a.name.trim().toLowerCase());
    if (taken) throw Object.assign(new Error(`You already have an audience called “${taken.name}”. Choose another name.`), { status: 422 });
    this.by.set(tid, [...this.all(tid), a]);
    return a;
  }

  rename(tid: string, aid: string, name: string): StoredAudience {
    const a = this.find(tid, aid);
    const taken = this.all(tid).find((x) => x.id !== aid && x.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (taken) throw Object.assign(new Error(`You already have an audience called “${taken.name}”. Choose another name.`), { status: 422 });
    a.name = name;
    return a;
  }

  remove(tid: string, aid: string): void {
    this.find(tid, aid);
    this.by.set(
      tid,
      this.all(tid).filter((x) => x.id !== aid),
    );
  }

  /** Prospects matched to the audiences they came from. */
  tag(tid: string, prospects: Prospect[]): Prospect[] {
    const index = new Map<string, string[]>();
    for (const a of this.all(tid))
      for (const p of a.people)
        for (const k of keysOf(p)) {
          const ids = index.get(k) ?? [];
          if (!ids.includes(a.id)) ids.push(a.id);
          index.set(k, ids);
        }
    return prospects.map((p) => {
      const ids = new Set(p.audience_ids ?? []);
      for (const k of keysOf(p)) for (const id of index.get(k) ?? []) ids.add(id);
      return { ...p, audience_ids: [...ids] };
    });
  }

  summary(a: StoredAudience, prospects: Prospect[]): Audience {
    const byKey = new Map<string, Prospect>();
    for (const p of prospects) for (const k of keysOf(p)) byKey.set(k, p);
    const mine = new Set<Prospect>();
    for (const person of a.people) {
      const hit = keysOf(person).map((k) => byKey.get(k)).find(Boolean);
      if (hit) mine.add(hit);
    }
    const ps = [...mine];
    return {
      id: a.id,
      name: a.name,
      filename: a.filename,
      created_at: a.created_at,
      size: a.people.length,
      columns: a.columns,
      launches: a.launches,
      stats: {
        enrolled: ps.length,
        contacted: ps.filter((p) => p.sent > 0).length,
        replied: ps.filter((p) => p.replies > 0).length,
        meetings: ps.filter((p) => p.status === "meeting").length,
      },
      ...(a.sample ? { sample: true } : {}),
    };
  }

  detail(a: StoredAudience, prospects: Prospect[]): AudienceDetail {
    const byKey = new Map<string, Prospect>();
    for (const p of prospects) for (const k of keysOf(p)) byKey.set(k, p);
    return {
      ...this.summary(a, prospects),
      people: a.people.map((person) => {
        const hit = keysOf(person).map((k) => byKey.get(k)).find(Boolean);
        return { ...person, prospect_id: hit?.id ?? null, status: hit?.status ?? null };
      }),
    };
  }

  /** Who a launch would enrol. Anyone already a prospect — in any state — is left alone. */
  plan(tid: string, audienceIds: string[], prospects: Prospect[]): LaunchPlan {
    const known = keySet(prospects);
    const taken = new Set<string>();
    const fresh: LaunchPlan["fresh"] = [];
    const per = new Map<string, { enrolled: number; already: number }>();
    let already = 0;
    let people = 0;
    for (const aid of [...new Set(audienceIds)]) {
      const a = this.find(tid, aid);
      const c = { enrolled: 0, already: 0 };
      for (const person of a.people) {
        const keys = keysOf(person);
        if (keys.some((k) => taken.has(k))) continue; // in an earlier selected audience: counted there
        people++;
        keys.forEach((k) => taken.add(k));
        if (keys.some((k) => known.has(k))) {
          c.already++;
          already++;
        } else {
          c.enrolled++;
          fresh.push({ person, audienceId: aid });
        }
      }
      per.set(aid, c);
    }
    return { fresh, per, already, people };
  }

  record(tid: string, plan: LaunchPlan, base: Omit<AudienceLaunch, "id" | "enrolled" | "already">, id: () => string): void {
    for (const [aid, c] of plan.per) this.find(tid, aid).launches.push({ ...base, id: id(), enrolled: c.enrolled, already: c.already });
  }
}

/** Whether a prospect is still being worked (used for the "in outreach" wording). */
export const isActive = (p: Prospect) => ACTIVE_STATUSES.has(p.status) && !p.paused;

const FILLER = new Set(["the", "and", "for", "list", "lists", "audience", "people", "leads", "group", "batch", "sheet", "from", "with"]);

/** The best audience match for free text: every word of the audience's name appears, or most do. */
export function matchAudience<T extends { name: string }>(list: T[], text: string): T | null {
  const t = ` ${norm(text)} `;
  let best: T | null = null;
  let score = 0;
  for (const a of list) {
    const words = norm(a.name)
      .split(" ")
      .filter((w) => (w.length > 2 || /\d/.test(w)) && !FILLER.has(w));
    if (!words.length) continue;
    const hit = words.filter((w) => t.includes(` ${w} `) || t.includes(` ${w}s `)).length / words.length;
    if (hit > score) {
      score = hit;
      best = a;
    }
  }
  return score >= 0.5 ? best : null;
}
