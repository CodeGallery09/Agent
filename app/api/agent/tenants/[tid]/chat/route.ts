import { fail, ok, readJson, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";
/** A live agent turn researches, writes and plans before it answers: it can take minutes. */
export const maxDuration = 300;

type Ctx = { params: Promise<{ tid: string }> };

export const GET = (_: Request, { params }: Ctx) => withConsole(async (b) => ok(await b.history((await params).tid)));

export const POST = (req: Request, { params }: Ctx) =>
  withConsole(async (b) => {
    const body = await readJson(req);
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return fail(422, "Write a message first.");
    if (message.length > 8000) return fail(422, "That message is too long.");
    return ok(await b.chat((await params).tid, message));
  });
