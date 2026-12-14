import { fail, ok, readJson, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Launches a strategy on audiences: their people become prospects with the objective, except
 * anyone who already is one. `dry_run: true` only counts, for the dialog's summary.
 */
export const POST = (req: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const body = await readJson(req);
    const strategy_id = typeof body.strategy_id === "string" ? body.strategy_id : "";
    const audience_ids = Array.isArray(body.audience_ids) ? body.audience_ids.filter((x): x is string => typeof x === "string").slice(0, 50) : [];
    const objective = typeof body.objective === "string" ? body.objective.trim() : "";
    if (!strategy_id) return fail(422, "Choose a strategy to launch.");
    if (!audience_ids.length) return fail(422, "Choose at least one audience.");
    if (objective.length > 300) return fail(422, "Keep the objective under 300 characters.");
    if (!body.dry_run && !objective) return fail(422, "Say what outreach should achieve.");
    return ok(await b.launch((await params).tid, { strategy_id, audience_ids, objective }, body.dry_run === true));
  });
