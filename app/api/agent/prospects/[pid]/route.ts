import { ok, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

export const GET = (_: Request, { params }: { params: Promise<{ pid: string }> }) =>
  withConsole(async (b) => ok(await b.prospect((await params).pid)));
