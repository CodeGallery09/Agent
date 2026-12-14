import { fail, ok, uploadedFile, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";

/** CSV of prospects + the objective the agent works each of them towards. */
export const POST = (req: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const fd = await req.formData();
    const file = uploadedFile(fd);
    if (typeof file === "string") return fail(422, file);
    if (!/\.csv$/i.test(file.name)) return fail(422, "Prospects come in as a .csv file.");
    const objective = String(fd.get("objective") ?? "").trim();
    if (!objective) return fail(422, "Say what outreach should achieve, for example \"book a 20-minute intro\".");
    return ok(await b.importProspects((await params).tid, file, objective));
  });
