import { fail, ok, readJson, withConsole } from "@/lib/agent/guard";
import type { ProspectOp } from "@/lib/agent/types";

export const dynamic = "force-dynamic";

const OPS: ProspectOp[] = ["pause", "resume", "run", "resolve"];

export const POST = (req: Request, { params }: { params: Promise<{ pid: string }> }) =>
  withConsole(async (b) => {
    const op = (await readJson(req)).op;
    if (!OPS.includes(op as ProspectOp)) return fail(422, "Unknown action.");
    return ok(await b.op((await params).pid, op as ProspectOp));
  });
