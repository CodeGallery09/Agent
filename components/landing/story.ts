/**
 * The five agents shown on the landing page. `dev: true` marks one that is not built yet; it is
 * labelled "In development" there, and its step in the agent flow carries ◌.
 */
export const AGENTS = [
  { n: "Research", r: "Reads profiles and signals", dev: false },
  { n: "Strategy", r: "Plans each person's path", dev: true },
  { n: "Writer", r: "Drafts every message 1:1", dev: true },
  { n: "Scheduler", r: "Picks channel and timing", dev: false },
  { n: "Inbox", r: "Catches every reply", dev: false },
] as const;
