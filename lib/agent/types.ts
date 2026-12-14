/**
 * Shapes of the gtm-agent backend (github.com/hatimanees/gtm-agent, FastAPI + Postgres schema `gtm`),
 * as the console reads them. The agent writes most jsonb columns itself, so their contents are
 * `unknown` here and rendered defensively. Import-free so tests and both backends share it.
 */

/** `sample` is set by the demo backend only, on its built-in sample workspace. */
export type Tenant = { id: string; name: string; website: string | null; created_at: string; sample?: boolean };

export type ToolCall = { tool: string; args: Record<string, unknown>; result?: string };

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  tools: ToolCall[] | null;
  created_at: string;
};

export type ChatReply = { reply: string; tools: ToolCall[] };

type Row = { id: string; created_at?: string; updated_at?: string };

export type CompanyProfile = Row & {
  name?: string | null;
  website?: string | null;
  one_liner?: string | null;
  product?: string | null;
  pricing?: string | null;
  target_market?: string | null;
  value_props?: unknown;
  proof_points?: unknown;
  details?: unknown;
  sources?: unknown;
};

export type Competitor = Row & {
  name: string;
  website?: string | null;
  positioning?: string | null;
  pricing?: string | null;
  strengths?: unknown;
  weaknesses?: unknown;
};

export type Icp = Row & {
  name: string;
  status: "draft" | "active" | "archived";
  firmographics?: unknown;
  technographics?: unknown;
  buying_triggers?: unknown;
  negative_icp?: unknown;
  rationale?: string | null;
};

export type Persona = Row & {
  icp_id?: string | null;
  name: string;
  titles?: unknown;
  role?: "economic_buyer" | "champion" | "influencer" | "user" | "blocker" | null;
  pains?: unknown;
  goals?: unknown;
  objections?: unknown;
};

export type Strategy = Row & {
  icp_id?: string | null;
  name: string;
  status: "draft" | "active" | "archived";
  motion?: string | null;
  channels?: unknown;
  messaging_pillars?: unknown;
  funnel?: unknown;
  targets?: unknown;
  constraints?: unknown;
};

export type AssetRequest = Row & {
  name: string;
  asset_type?: string | null;
  why?: string | null;
  priority: number;
  status: "needed" | "uploaded" | "skipped";
};

export type Asset = Row & {
  request_id?: string | null;
  filename: string;
  mime_type?: string | null;
  size_bytes?: number | null;
  score?: number | null;
  evaluation?: {
    summary?: string;
    asset_type?: string;
    strengths?: unknown;
    gaps?: unknown;
    suggested_edits?: unknown;
    best_used_for?: unknown;
  } | null;
  extracted?: unknown;
};

export type Knowledge = Row & { topic: string; content: string; source_url?: string | null };

export type TenantData = {
  company_profiles: CompanyProfile[];
  competitors: Competitor[];
  icps: Icp[];
  personas: Persona[];
  strategies: Strategy[];
  asset_requests: AssetRequest[];
  assets: Asset[];
  knowledge: Knowledge[];
};

export type ProspectStatus = "new" | "active" | "engaged" | "meeting" | "not_interested" | "do_not_contact" | "completed" | "error";

export type Prospect = {
  id: string;
  name: string | null;
  company: string | null;
  title: string | null;
  email: string | null;
  linkedin_url: string | null;
  status: ProspectStatus;
  paused: boolean;
  plan: string | null;
  next_action_at: string | null;
  reply_pending_at: string | null;
  flag_level: "info" | "action" | "done" | null;
  flag_reason: string | null;
  li_state: string | null;
  objective: string;
  updated_at: string;
  sent: number;
  replies: number;
  last_touch: string | null;
  /** Console-side: the audiences this person was uploaded in, matched on email / LinkedIn. */
  audience_ids?: string[];
  /** Demo only: the strategy they were launched under (the live API keeps it in `objective`). */
  strategy_id?: string | null;
};

export type Touch = {
  id: number | string;
  channel: string;
  direction: "out" | "in" | "event";
  subject: string | null;
  body: string | null;
  created_at: string;
};

export type ProspectDetail = { prospect: Prospect & Record<string, unknown>; touches: Touch[] };

export type Card = { id: string; title: string; explanation: string; value: string | number | null; error?: string };

export type ProspectOp = "pause" | "resume" | "run" | "resolve";

export type ImportResult = { added: number; duplicates: number; skipped: string[] };

/** What the console is connected to. `demo` = the built-in sample workspace (no backend set). */
export type AgentMode = { mode: "live" | "demo"; host: string | null; email: string; instructions?: string | null };

/* ------------------------------------------------------------------ audiences */

/**
 * An audience is a named batch of people uploaded from a spreadsheet. Nobody in it is contacted
 * until a strategy is launched on it; launching turns its people into prospects.
 */
export type AudiencePerson = {
  name: string | null;
  company: string | null;
  title: string | null;
  email: string | null;
  linkedin_url: string | null;
  /** Every other column of their row, kept for the agent to personalise with. */
  extra?: Record<string, string>;
};

export type AudienceLaunch = {
  id: string;
  strategy_id: string | null;
  strategy_name: string;
  objective: string;
  at: string;
  /** People from this audience who entered outreach with this launch. */
  enrolled: number;
  /** People from this audience who were already in outreach and were left alone. */
  already: number;
};

export type Audience = {
  id: string;
  name: string;
  filename: string | null;
  created_at: string;
  size: number;
  columns: string[];
  launches: AudienceLaunch[];
  /** Live counts over the prospects that came from this audience. */
  stats: { enrolled: number; contacted: number; replied: number; meetings: number };
  sample?: boolean;
};

export type AudienceMember = AudiencePerson & { prospect_id: string | null; status: ProspectStatus | null };
export type AudienceDetail = Audience & { people: AudienceMember[] };

export type AudienceField = "name" | "first_name" | "last_name" | "company" | "title" | "email" | "linkedin_url";
/** Field → column index in the sheet. Indexes, not header text, so duplicate or blank headers still map. */
export type AudienceMapping = Partial<Record<AudienceField, number>>;

export type AudiencePreview = {
  filename: string;
  headers: string[];
  mapping: AudienceMapping;
  rows: number;
  /** People with an email or a LinkedIn profile: the ones the audience will hold. */
  reachable: number;
  /** Rows with neither: left out. */
  noRoute: number;
  /** Rows that repeat someone earlier in the same file: merged. */
  dupes: number;
  /** Reachable people who are already prospects: they stay where they are when this launches. */
  inOutreach: number;
  sample: AudiencePerson[];
  suggestedName: string;
};

export type NewAudience = { name: string; filename: string | null; columns: string[]; people: AudiencePerson[] };
export type LaunchInput = { strategy_id: string; audience_ids: string[]; objective: string };
export type LaunchResult = { strategy_name: string; enrolled: number; already: number; people: number };
