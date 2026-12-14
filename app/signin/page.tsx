import type { Metadata } from "next";
import { redirect } from "next/navigation";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "../agent/console.css";
import { consoleUser } from "@/lib/agent/session";
import { SignIn } from "@/components/agent/SignIn";

export const metadata: Metadata = { title: "Sign in · Flightpath" };
export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await consoleUser()) redirect("/agent");
  return <SignIn />;
}
