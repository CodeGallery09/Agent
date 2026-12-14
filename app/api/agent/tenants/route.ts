import { fail, ok, readJson, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

export const GET = () => withConsole(async (b) => ok(await b.tenants()));

export const POST = (req: Request) =>
  withConsole(async (b) => {
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const website = typeof body.website === "string" ? body.website.trim() : "";
    if (!name) return fail(422, "Give the company a name.");
    if (name.length > 80) return fail(422, "Keep the name under 80 characters.");
    return ok(await b.createTenant(name, website || null));
  });
