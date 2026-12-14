import { NextResponse } from "next/server";
import { CONSOLE_COOKIE, checkCredentials, cookieOptions, sessionValue } from "@/lib/agent/session";
import { fail, readJson } from "@/lib/agent/guard";

/** Sign in to the agent console with the hardcoded account (lib/agent/session.ts). */
export async function POST(req: Request) {
  const b = await readJson(req);
  const email = typeof b.email === "string" ? b.email : "";
  const password = typeof b.password === "string" ? b.password : "";
  if (!email.trim() || !password) return fail(422, "Enter your email and password.");
  if (!checkCredentials(email, password)) {
    await new Promise((r) => setTimeout(r, 450)); // a little friction for guessing
    return fail(401, "That email and password don't match.");
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CONSOLE_COOKIE, sessionValue(), cookieOptions);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CONSOLE_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return res;
}
