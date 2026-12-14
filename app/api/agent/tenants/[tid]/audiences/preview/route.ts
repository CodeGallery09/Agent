import { fail, ok, readSheet, withConsole } from "@/lib/agent/guard";
import { preview } from "@/lib/agent/audiences";

export const dynamic = "force-dynamic";

/** Reads a spreadsheet and reports what saving it would hold. Stores nothing. */
export const POST = (req: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const sheet = await readSheet(await req.formData());
    if (typeof sheet === "string") return fail(422, sheet);
    const prospects = await b.prospects((await params).tid);
    return ok(preview(sheet.file.name, sheet.headers, sheet.rows, sheet.mapping, prospects));
  });
