import { ok, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

/** Everything the workspace panel shows, in one round trip: the plan, prospects, metrics, rules. */
export const GET = (_: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const { tid } = await params;
    const [data, prospects, cards, instructions] = await Promise.all([b.data(tid), b.prospects(tid), b.cards(tid), b.instructions(tid)]);
    return ok({ data, prospects, cards, instructions });
  });
