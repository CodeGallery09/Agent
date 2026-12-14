import { audienceName, fail, ok, readJson, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ tid: string; aid: string }> };

export const GET = (_: Request, { params }: Ctx) =>
  withConsole(async (b) => {
    const { tid, aid } = await params;
    return ok(await b.audience(tid, aid));
  });

export const PATCH = (req: Request, { params }: Ctx) =>
  withConsole(async (b) => {
    const { tid, aid } = await params;
    const name = audienceName((await readJson(req)).name);
    if (!name) return fail(422, "Give this audience a name.");
    if (name.length > 80) return fail(422, "Keep the name under 80 characters.");
    return ok(await b.renameAudience(tid, aid, name));
  });

/** Removes the list only: people already launched stay in outreach. */
export const DELETE = (_: Request, { params }: Ctx) =>
  withConsole(async (b) => {
    const { tid, aid } = await params;
    return ok(await b.deleteAudience(tid, aid));
  });
