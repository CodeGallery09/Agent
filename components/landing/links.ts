/** Section anchors on the landing page (`/`). The nav, the mobile sheet and the footer read this
 *  one list; `lib/site.ts` `NAV_LINKS` points the other marketing pages at the same anchors. */
export const LANDING_LINKS = [
  { label: "Product", href: "#engine" },
  { label: "Signals", href: "#signals" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Who it's for", href: "#fit" },
  { label: "FAQ", href: "#faq" },
] as const;
