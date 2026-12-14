import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./console.css";
import { consoleUser } from "@/lib/agent/session";

export const metadata: Metadata = { title: "Agent · Flightpath" };
export const viewport: Viewport = { themeColor: "#FFFFFF" };
export const dynamic = "force-dynamic";

/** The agent console: hardcoded sign-in (lib/agent/session.ts), no workspace database. */
export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  if (!(await consoleUser())) redirect("/signin");
  return children;
}
