/** Section anchors on the landing page (`/`). The nav, the mobile sheet and the footer read this
 *  one list; `lib/site.ts` `NAV_LINKS` points the other marketing pages at the same anchors. */
export const LANDING_LINKS = [
  { label: "Product", href: "#engine" },
  { label: "Intelligence", href: "#intelligence" },
  { label: "Trust", href: "#safety" },
  { label: "Who it's for", href: "#fit" },
  { label: "FAQ", href: "#faq" },
] as const;
