import { ok, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

/** Everything the workspace panel shows, in one round trip: the plan, prospects, metrics, rules, audiences. */
export const GET = (_: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const { tid } = await params;
    const [data, prospects, cards, instructions, audiences] = await Promise.all([
      b.data(tid),
      b.prospects(tid),
      b.cards(tid),
      b.instructions(tid),
      b.audiences(tid),
    ]);
    return ok({ data, prospects, cards, instructions, audiences });
  });
