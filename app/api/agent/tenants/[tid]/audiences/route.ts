import { audienceName, fail, ok, readSheet, withConsole } from "@/lib/agent/guard";
import { toPeople } from "@/lib/agent/audiences";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ tid: string }> };

export const GET = (_: Request, { params }: Ctx) => withConsole(async (b) => ok(await b.audiences((await params).tid)));

/**
 * Saves a named audience from a spreadsheet. The file is sent again (not parked between the
 * preview and the save), so no server keeps half an upload. Saving contacts nobody.
 */
export const POST = (req: Request, { params }: Ctx) =>
  withConsole(async (b) => {
    const fd = await req.formData();
    const name = audienceName(fd.get("name"));
    if (!name) return fail(422, "Give this audience a name.");
    if (name.length > 80) return fail(422, "Keep the name under 80 characters.");
    const sheet = await readSheet(fd);
    if (typeof sheet === "string") return fail(422, sheet);
    if (sheet.mapping.email === undefined && sheet.mapping.linkedin_url === undefined) return fail(422, "Choose the column with email addresses or LinkedIn URLs.");
    const { people } = toPeople(sheet.headers, sheet.rows, sheet.mapping);
    if (!people.length) return fail(422, "No one in that file has an email address or a LinkedIn profile URL.");
    return ok(await b.createAudience((await params).tid, { name, filename: sheet.file.name, columns: sheet.headers, people }));
  });
