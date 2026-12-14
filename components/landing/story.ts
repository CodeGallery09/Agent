/**
 * The landing page's story data, shared by the canvas (`Loop.tsx`) and the agents section.
 * `dev: true` marks an agent that is not built yet; both places label it "In development".
 * The decisions (`d`) are demo examples of what each agent does, with invented people.
 */

export const CATS = ["LinkedIn", "Email", "Call tasks", "Replies", "Meetings"] as const;

/** `c` indexes the touch-category colour the agent is drawn in. */
export const AGENTS = [
  {
    n: "Research agent",
    r: "Reads profiles and signals",
    c: 0,
    dev: false,
    d: ["Priya is 4 months in the role → in her briefing", "Kestrel is hiring in sales → signal noted", "Omar writes on audits → opener from his profile"],
  },
  {
    n: "Strategy agent",
    r: "Writes each person's plan",
    c: 3,
    dev: true,
    d: ["CFO, scaling → LinkedIn first, email day 4", "No LinkedIn profile → email-only plan", "Founder persona → shorter, two-touch plan"],
  },
  {
    n: "Writer agent",
    r: "Drafts every message 1:1",
    c: 1,
    dev: true,
    d: ["Invite note for Wei Ling, from her headline", "Follow-up for Sofia, in your voice", "Subject line cut to five words"],
  },
  {
    n: "Scheduler",
    r: "Picks channel and timing",
    c: 2,
    dev: false,
    d: ["Accepted → message tomorrow, 09:40", "Daily cap reached → rest waits until Monday", "Outside hours → queued for 09:30"],
  },
  {
    n: "Inbox agent",
    r: "Catches every reply",
    c: 4,
    dev: false,
    d: ["Priya replied → her plan stopped", "Out-of-office → plan continues", "Daniel clicked the link → call task created"],
  },
] as const;
